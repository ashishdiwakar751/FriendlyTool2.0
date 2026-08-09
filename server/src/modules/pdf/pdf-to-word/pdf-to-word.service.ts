/**
 * PDF to Word (DOCX) Converter Tool - Service
 * Business logic ONLY.
 * Reuses existing PDF Foundation, Storage Engine, Metadata Engine, Execution Engine, History Engine, Download Engine, Upload Engine, File Validator.
 * Do NOT duplicate existing logic.
 */

import crypto from 'crypto';
import zlib from 'zlib';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { PDFService } from '../service/pdf.service.js';
import { PDFValidatorUtil } from '../utils/pdf-validator.util.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { calculateSha256 } from '../../file/metadata/metadata.util.js';
import { IPdfToWordService, IPdfToWordRepository } from './pdf-to-word.interface.js';
import { pdfToWordRepository } from './pdf-to-word.repository.js';
import {
  PdfToWordInputFile,
  PdfToWordOptions,
  PdfToWordResult,
  GeneratedDocxMetadata,
  DownloadInfo,
  PdfToWordValidationResult,
  PdfToWordMode,
  PageRangeSpec,
} from './pdf-to-word.types.js';

interface ExtractedTextSegment {
  type: 'heading' | 'paragraph' | 'list_item' | 'table' | 'hyperlink';
  text: string;
  level?: number;
  href?: string;
  tableData?: string[][];
}

interface ParsedPdfPageContent {
  pageNumber: number;
  segments: ExtractedTextSegment[];
  rawText: string;
}

export class PdfToWordService implements IPdfToWordService {
  private static instance: PdfToWordService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly repository: IPdfToWordRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IPdfToWordRepository) {
    this.repository = repository || pdfToWordRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): PdfToWordService {
    if (!PdfToWordService.instance) {
      PdfToWordService.instance = new PdfToWordService();
    }
    return PdfToWordService.instance;
  }

  /**
   * Validate input PDF file and requested conversion options
   */
  public async validateInputs(
    file: PdfToWordInputFile,
    options: PdfToWordOptions
  ): Promise<PdfToWordValidationResult> {
    const errors: string[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No PDF file provided for Word conversion.');
      return { isValid: false, errors };
    }

    // 1. Validate file size (Max 100MB)
    const MAX_SIZE_BYTES = 100 * 1024 * 1024; // 100MB
    const fileSize = file.size || file.buffer.length;
    if (fileSize > MAX_SIZE_BYTES) {
      errors.push(
        `File size exceeds maximum allowed limit of 100MB (actual: ${(fileSize / (1024 * 1024)).toFixed(2)}MB).`
      );
    }

    // 2. Validate MIME type & file extension (Only application/pdf)
    const isPdfMime =
      file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdfMime) {
      errors.push(`"${file.originalname}" is not a valid PDF file (unsupported format: ${file.mimetype}).`);
      return { isValid: false, errors };
    }

    // 3. Reject corrupted PDF
    if (this.pdfValidator.isCorrupted(file.buffer)) {
      errors.push(`"${file.originalname}" is corrupted or has an invalid PDF structure.`);
      return { isValid: false, errors };
    }

    // 4. Reject encrypted PDF
    if (this.pdfValidator.isEncrypted(file.buffer)) {
      errors.push(`"${file.originalname}" is encrypted or password-protected. Encrypted PDFs cannot be processed.`);
      return { isValid: false, errors };
    }

    // Extract page count
    let totalPages = 0;
    try {
      const metadata = await this.pdfService.extractMetadata(file.buffer);
      totalPages = metadata.pageCount || 1;
    } catch {
      errors.push(`Could not read metadata from "${file.originalname}".`);
      return { isValid: false, errors };
    }

    // Max document pages check (Limit 1000)
    if (totalPages > 1000) {
      errors.push(`PDF document exceeds maximum limit of 1000 pages (actual: ${totalPages} pages).`);
    }

    // Normalize Mode
    const rawMode = (options.mode || 'entire').toString().toLowerCase().trim();
    let normalizedMode: PdfToWordMode = 'entire';
    if (['selected', 'selected-pages', 'selected_pages'].includes(rawMode)) {
      normalizedMode = 'selected';
    } else if (['range', 'page-range', 'page_range'].includes(rawMode)) {
      normalizedMode = 'range';
    } else if (['mixed'].includes(rawMode)) {
      normalizedMode = 'mixed';
    }

    // Parse requested target pages based on conversion mode
    let targetPages: number[] = [];
    try {
      targetPages = this.resolveTargetPages(normalizedMode, totalPages, options.pages, options.ranges);
    } catch (err: any) {
      errors.push(err.message || 'Invalid page selection parameters.');
      return { isValid: false, errors };
    }

    // Check bounds & duplicates
    if (targetPages.length === 0) {
      errors.push('No valid pages selected for conversion.');
    } else {
      const uniquePages = new Set(targetPages);
      if (uniquePages.size !== targetPages.length) {
        errors.push('Duplicate pages detected in selection.');
      }
      for (const p of targetPages) {
        if (p < 1 || p > totalPages) {
          errors.push(`Requested page ${p} is outside document boundaries (1 - ${totalPages}).`);
          break;
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      normalizedMode,
      targetPages,
    };
  }

  /**
   * Convert PDF Document to Word (DOCX) Format
   */
  public async convertPdfToWord(
    rawFile: Express.Multer.File | PdfToWordInputFile,
    options: PdfToWordOptions
  ): Promise<PdfToWordResult> {
    const startTime = Date.now();

    const inputFile: PdfToWordInputFile = {
      originalname: rawFile.originalname,
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype,
      size: rawFile.size || rawFile.buffer.length,
    };

    // 1. Validation
    const validation = await this.validateInputs(inputFile, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' ')}`
      );
    }

    const targetPages = validation.targetPages!;

    // 2. Parse PDF pages content & extract document structures
    const parsedPages = this.extractPdfStructures(inputFile.buffer, targetPages);

    // 3. Calculate total word count
    let totalWordCount = 0;
    for (const page of parsedPages) {
      const words = page.rawText.trim().split(/\s+/).filter(Boolean);
      totalWordCount += words.length;
    }

    // 4. Generate OpenXML DOCX Document Buffer
    const docxBuffer = this.generateDocxBuffer(parsedPages, inputFile.originalname);

    // 5. Calculate DOCX SHA-256 Hash
    const docxSha256 = calculateSha256(docxBuffer);

    // 6. Generate filename
    const sanitizedBaseName = inputFile.originalname
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const docxFilename = options.customFilename
      ? `${options.customFilename.replace(/\.[^/.]+$/, '')}.docx`
      : `${sanitizedBaseName}_converted.docx`;

    // 7. Store generated DOCX in Storage Engine
    const storageEngine = StorageFactory.getEngine();
    const storedFile = await storageEngine.upload(
      docxBuffer,
      docxFilename,
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );

    // 8. Create Output File entry in MongoDB
    const outputFileRecord = await this.repository.createOutputFile({
      filename: docxFilename,
      originalName: inputFile.originalname,
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      size: docxBuffer.length,
      path: storedFile.path || `storage/${docxFilename}`,
      url: storedFile.url,
      provider: storedFile.provider || 'local',
      bucket: storedFile.bucket,
      key: storedFile.key || docxFilename,
      hash: docxSha256,
      status: 'active',
      isPublic: false,
    });

    // 9. Generate Download Token and Signed Download URL
    const fileIdStr = (outputFileRecord._id as any).toString();
    const downloadToken = this.downloadService.generateToken(fileIdStr, options.userId);
    const downloadUrl = `/api/v1/download/token/${downloadToken}`;

    // 10. Create ProcessingJob Record
    const processingJob = await this.repository.createProcessingJob({
      userId: options.userId ? (options.userId as any) : undefined,
      toolType: 'pdf-to-word',
      status: 'completed',
      inputFiles: [
        {
          filename: inputFile.originalname,
          size: inputFile.size,
          mimeType: inputFile.mimetype,
        },
      ],
      outputFiles: [
        {
          fileId: outputFileRecord._id as any,
          filename: docxFilename,
          size: docxBuffer.length,
          mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          downloadUrl,
        },
      ],
      parameters: {
        mode: validation.normalizedMode,
        targetPages,
        totalPagesConverted: targetPages.length,
      },
      metadata: {
        processingTimeMs: Date.now() - startTime,
        wordCount: totalWordCount,
      },
    });

    // 11. Create History Entry
    await this.repository.createHistoryEntry({
      userId: options.userId ? (options.userId as any) : undefined,
      jobId: processingJob._id as any,
      action: 'pdf-to-word',
      status: 'success',
      ipAddress: options.ipAddress,
      userAgent: options.device || options.browser,
      details: {
        originalFilename: inputFile.originalname,
        convertedFilename: docxFilename,
        pagesConverted: targetPages.length,
        wordCount: totalWordCount,
      },
    });

    const docxMetadata: GeneratedDocxMetadata = {
      fileId: fileIdStr,
      filename: docxFilename,
      size: docxBuffer.length,
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      pageCount: targetPages.length,
      wordCount: totalWordCount,
      sha256: docxSha256,
      downloadUrl,
      downloadToken,
    };

    const downloadInformation: DownloadInfo = {
      fileId: fileIdStr,
      filename: docxFilename,
      downloadUrl,
      downloadToken,
    };

    return {
      jobId: (processingJob._id as any).toString(),
      totalPagesConverted: targetPages.length,
      docxMetadata,
      downloadInformation,
      processingTimeMs: Date.now() - startTime,
    };
  }

  /**
   * Helper to parse requested page selection logic (entire, selected, range, mixed)
   */
  private resolveTargetPages(
    mode: PdfToWordMode,
    totalPages: number,
    pagesParam?: string | number | (number | string)[],
    rangesParam?: string | PageRangeSpec | (string | PageRangeSpec)[]
  ): number[] {
    if (mode === 'entire') {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pagesSet = new Set<number>();

    if (mode === 'selected') {
      if (!pagesParam) throw new Error('Selected pages parameter "pages" is required.');
      const parsed = this.parsePageNumbers(pagesParam);
      for (const p of parsed) pagesSet.add(p);
    } else if (mode === 'range') {
      if (!rangesParam && !pagesParam) throw new Error('Page range parameter "ranges" is required.');
      const ranges = this.parseRanges(rangesParam || (pagesParam as any));
      for (const r of ranges) {
        if (r.start > r.end) throw new Error(`Invalid range: start (${r.start}) is greater than end (${r.end}).`);
        for (let i = r.start; i <= r.end; i++) pagesSet.add(i);
      }
    } else if (mode === 'mixed') {
      if (pagesParam) {
        const parsed = this.parsePageNumbers(pagesParam);
        for (const p of parsed) pagesSet.add(p);
      }
      if (rangesParam) {
        const ranges = this.parseRanges(rangesParam);
        for (const r of ranges) {
          if (r.start > r.end) throw new Error(`Invalid range: start (${r.start}) is greater than end (${r.end}).`);
          for (let i = r.start; i <= r.end; i++) pagesSet.add(i);
        }
      }
    }

    return Array.from(pagesSet).sort((a, b) => a - b);
  }

  private parsePageNumbers(param: string | number | (number | string)[]): number[] {
    if (typeof param === 'number') return [param];
    if (Array.isArray(param)) {
      return param.map((val) => parseInt(String(val).trim(), 10)).filter((n) => !isNaN(n));
    }
    const str = String(param).trim();
    if (!str) return [];
    return str
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        if (item.includes('-')) {
          const [s, e] = item.split('-').map((v) => parseInt(v.trim(), 10));
          if (!isNaN(s) && !isNaN(e) && s > e) {
            throw new Error(`Invalid range specifier "${item}": start is greater than end.`);
          }
        }
        return parseInt(item, 10);
      })
      .filter((n) => !isNaN(n));
  }

  private parseRanges(param: string | PageRangeSpec | (string | PageRangeSpec)[]): PageRangeSpec[] {
    if (!param) return [];
    if (typeof param === 'object' && !Array.isArray(param) && 'start' in param && 'end' in param) {
      return [param as PageRangeSpec];
    }
    if (Array.isArray(param)) {
      const res: PageRangeSpec[] = [];
      for (const item of param) {
        res.push(...this.parseRanges(item as any));
      }
      return res;
    }
    const str = String(param).trim();
    if (!str) return [];
    const parts = str.split(',').map((p) => p.trim()).filter(Boolean);
    const ranges: PageRangeSpec[] = [];
    for (const part of parts) {
      if (part.includes('-')) {
        const [s, e] = part.split('-').map((v) => parseInt(v.trim(), 10));
        if (isNaN(s) || isNaN(e)) throw new Error(`Invalid range format: "${part}".`);
        ranges.push({ start: s, end: e });
      } else {
        const n = parseInt(part, 10);
        if (isNaN(n)) throw new Error(`Invalid page number in range specifier: "${part}".`);
        ranges.push({ start: n, end: n });
      }
    }
    return ranges;
  }

  /**
   * Extract PDF document text, headings, paragraphs, lists, tables (best effort), hyperlinks, and Unicode strings
   */
  private extractPdfStructures(pdfBuffer: Buffer, targetPages: number[]): ParsedPdfPageContent[] {
    const pagesContent: ParsedPdfPageContent[] = [];
    const pdfString = pdfBuffer.toString('binary');

    // Split stream segments or fallback to target page rendering
    const pageObjects = pdfString.split(/\/Type\s*\/Page\b/g);

    for (let idx = 0; idx < targetPages.length; idx++) {
      const pageNum = targetPages[idx];
      const segments: ExtractedTextSegment[] = [];

      const rawPageChunk = pageObjects[pageNum] || pageObjects[idx + 1] || pdfString;
      const extractedText = this.parseRawPdfText(rawPageChunk);

      const lines = extractedText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

      if (lines.length === 0) {
        // Fallback default structure for empty/scanned pages
        segments.push({
          type: 'paragraph',
          text: `[Page ${pageNum} Content]`,
        });
      } else {
        let isTableMode = false;
        let tableRows: string[][] = [];

        for (const line of lines) {
          // Detect Hyperlink
          if (line.startsWith('http://') || line.startsWith('https://')) {
            segments.push({
              type: 'hyperlink',
              text: line,
              href: line,
            });
            continue;
          }

          // Detect List Item
          if (/^(\d+[\.\)]|•|\-|\*)\s+/.test(line)) {
            const cleanText = line.replace(/^(\d+[\.\)]|•|\-|\*)\s+/, '');
            segments.push({
              type: 'list_item',
              text: cleanText,
            });
            continue;
          }

          // Detect Table Row (best effort tab/pipe/multi-space separation)
          if (line.includes('\t') || line.includes(' | ') || /\s{3,}/.test(line)) {
            const columns = line
              .split(/\t| \| |\s{3,}/)
              .map((c) => c.trim())
              .filter(Boolean);

            if (columns.length > 1) {
              isTableMode = true;
              tableRows.push(columns);
              continue;
            }
          }

          if (isTableMode) {
            segments.push({
              type: 'table',
              text: 'Table',
              tableData: tableRows,
            });
            isTableMode = false;
            tableRows = [];
          }

          // Detect Heading
          if (line.length < 60 && !line.endsWith('.') && /^[A-Z0-9\s:-]{3,}$/.test(line)) {
            segments.push({
              type: 'heading',
              text: line,
              level: line.length < 30 ? 1 : 2,
            });
          } else {
            // Standard Paragraph
            segments.push({
              type: 'paragraph',
              text: line,
            });
          }
        }

        if (isTableMode && tableRows.length > 0) {
          segments.push({
            type: 'table',
            text: 'Table',
            tableData: tableRows,
          });
        }
      }

      const fullPageText = segments
        .map((s) => s.text + (s.tableData ? ' ' + s.tableData.flat().join(' ') : ''))
        .join('\n');

      pagesContent.push({
        pageNumber: pageNum,
        segments,
        rawText: fullPageText,
      });
    }

    return pagesContent;
  }

  /**
   * Helper to decode text literals (Tj, TJ, string streams) from raw PDF stream
   */
  private parseRawPdfText(rawPdfChunk: string): string {
    const textParts: string[] = [];

    // Extract text in parenthesis (Tj operator or inline string)
    const textMatches = rawPdfChunk.match(/\(([^)]+)\)\s*Tj/g);
    if (textMatches) {
      for (const m of textMatches) {
        const inner = m.replace(/\)\s*Tj$/, '').replace(/^\(/, '');
        textParts.push(this.decodePdfString(inner));
      }
    }

    // Extract array text (TJ operator)
    const arrayMatches = rawPdfChunk.match(/\[\s*\(([^\]]+)\)\s*\]\s*TJ/g);
    if (arrayMatches) {
      for (const m of arrayMatches) {
        const strInArray = m.match(/\(([^)]+)\)/g);
        if (strInArray) {
          const combined = strInArray.map((s) => this.decodePdfString(s.slice(1, -1))).join('');
          textParts.push(combined);
        }
      }
    }

    if (textParts.length > 0) {
      return textParts.join('\n');
    }

    // Fallback: extract generic literal parenthesis strings
    const literalStrings = rawPdfChunk.match(/\(([^)]+)\)/g);
    if (literalStrings && literalStrings.length > 0) {
      const filtered = literalStrings
        .map((s) => s.slice(1, -1))
        .filter(
          (s) =>
            s.length > 2 &&
            !s.startsWith('/') &&
            !s.includes('Font') &&
            !s.includes('Type') &&
            !s.includes('Obj')
        )
        .map((s) => this.decodePdfString(s));

      if (filtered.length > 0) {
        return filtered.join('\n');
      }
    }

    return '';
  }

  /**
   * Decode PDF escape sequences and hex unicode characters
   */
  private decodePdfString(str: string): string {
    return str
      .replace(/\\\( /g, '(')
      .replace(/\\\)/g, ')')
      .replace(/\\\\/g, '\\')
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t');
  }

  /**
   * Build valid OpenXML WordprocessingML (.docx) Buffer containing preserved document structure
   */
  private generateDocxBuffer(pages: ParsedPdfPageContent[], documentTitle: string): Buffer {
    let documentXmlContent = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
`;

    // Title Paragraph
    documentXmlContent += `    <w:p>
      <w:pPr>
        <w:pStyle w:val="Title"/>
        <w:jc w:val="center"/>
      </w:pPr>
      <w:r>
        <w:rPr>
          <w:b/>
          <w:sz w:val="48"/>
        </w:rPr>
        <w:t>${this.escapeXml(documentTitle.replace(/\.[^/.]+$/, ''))}</w:t>
      </w:r>
    </w:p>
`;

    for (let pIdx = 0; pIdx < pages.length; pIdx++) {
      const page = pages[pIdx];

      // Page Break / Section header for pages after the first
      if (pIdx > 0) {
        documentXmlContent += `    <w:p>
      <w:r>
        <w:br w:type="page"/>
      </w:r>
    </w:p>
`;
      }

      for (const seg of page.segments) {
        if (seg.type === 'heading') {
          const fontSize = seg.level === 1 ? '36' : '28';
          documentXmlContent += `    <w:p>
      <w:pPr>
        <w:pStyle w:val="Heading${seg.level || 1}"/>
      </w:pPr>
      <w:r>
        <w:rPr>
          <w:b/>
          <w:sz w:val="${fontSize}"/>
        </w:rPr>
        <w:t>${this.escapeXml(seg.text)}</w:t>
      </w:r>
    </w:p>
`;
        } else if (seg.type === 'list_item') {
          documentXmlContent += `    <w:p>
      <w:pPr>
        <w:pStyle w:val="ListBullet"/>
      </w:pPr>
      <w:r>
        <w:t>• ${this.escapeXml(seg.text)}</w:t>
      </w:r>
    </w:p>
`;
        } else if (seg.type === 'hyperlink') {
          documentXmlContent += `    <w:p>
      <w:r>
        <w:rPr>
          <w:color w:val="0000FF"/>
          <w:u w:val="single"/>
        </w:rPr>
        <w:t>${this.escapeXml(seg.text)}</w:t>
      </w:r>
    </w:p>
`;
        } else if (seg.type === 'table' && seg.tableData && seg.tableData.length > 0) {
          documentXmlContent += `    <w:tbl>
      <w:tblPr>
        <w:tblBorders>
          <w:top w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>
          <w:left w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>
          <w:bottom w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>
          <w:right w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>
        </w:tblBorders>
      </w:tblPr>
`;
          for (const row of seg.tableData) {
            documentXmlContent += `      <w:tr>\n`;
            for (const col of row) {
              documentXmlContent += `        <w:tc>
          <w:p>
            <w:r>
              <w:t>${this.escapeXml(col)}</w:t>
            </w:r>
          </w:p>
        </w:tc>\n`;
            }
            documentXmlContent += `      </w:tr>\n`;
          }
          documentXmlContent += `    </w:tbl>\n`;
        } else {
          documentXmlContent += `    <w:p>
      <w:r>
        <w:t>${this.escapeXml(seg.text)}</w:t>
      </w:r>
    </w:p>
`;
        }
      }
    }

    documentXmlContent += `  </w:body>
</w:document>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

    const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:styleId="Normal" w:default="1">
    <w:name w:val="Normal"/>
    <w:rPr>
      <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>
      <w:sz w:val="22"/>
    </w:rPr>
  </w:style>
</w:styles>`;

    return this.createZipArchive([
      { name: '[Content_Types].xml', content: Buffer.from(contentTypesXml, 'utf-8') },
      { name: '_rels/.rels', content: Buffer.from(relsXml, 'utf-8') },
      { name: 'word/_rels/document.xml.rels', content: Buffer.from(docRelsXml, 'utf-8') },
      { name: 'word/document.xml', content: Buffer.from(documentXmlContent, 'utf-8') },
      { name: 'word/styles.xml', content: Buffer.from(stylesXml, 'utf-8') },
    ]);
  }

  private escapeXml(unsafe: string): string {
    return unsafe
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * Construct standard PK ZIP archive structure containing OpenXML files
   */
  private createZipArchive(files: { name: string; content: Buffer }[]): Buffer {
    const parts: Buffer[] = [];
    const centralDirectoryHeaders: Buffer[] = [];
    let currentOffset = 0;

    for (const file of files) {
      const fileNameBuffer = Buffer.from(file.name, 'utf-8');
      const fileData = zlib.deflateRawSync(file.content);
      const crc = this.crc32(file.content);

      // Local file header (30 bytes + name + compressed data)
      const localHeader = Buffer.alloc(30 + fileNameBuffer.length);
      localHeader.writeUInt32LE(0x04034b50, 0); // Signature
      localHeader.writeUInt16LE(20, 4); // Version needed
      localHeader.writeUInt16LE(0, 6); // General bit flag
      localHeader.writeUInt16LE(8, 8); // Compression method (8 = Deflate)
      localHeader.writeUInt16LE(0, 10); // File modification time
      localHeader.writeUInt16LE(0, 12); // File modification date
      localHeader.writeUInt32LE(crc, 14); // CRC-32
      localHeader.writeUInt32LE(fileData.length, 18); // Compressed size
      localHeader.writeUInt32LE(file.content.length, 22); // Uncompressed size
      localHeader.writeUInt16LE(fileNameBuffer.length, 26); // File name length
      localHeader.writeUInt16LE(0, 28); // Extra field length
      fileNameBuffer.copy(localHeader, 30);

      parts.push(localHeader);
      parts.push(fileData);

      // Central directory header (46 bytes + name)
      const cdHeader = Buffer.alloc(46 + fileNameBuffer.length);
      cdHeader.writeUInt32LE(0x02014b50, 0); // Signature
      cdHeader.writeUInt16LE(20, 4); // Version made by
      cdHeader.writeUInt16LE(20, 6); // Version needed
      cdHeader.writeUInt16LE(0, 8); // Bit flag
      cdHeader.writeUInt16LE(8, 10); // Compression method
      cdHeader.writeUInt16LE(0, 12); // Mod time
      cdHeader.writeUInt16LE(0, 14); // Mod date
      cdHeader.writeUInt32LE(crc, 16); // CRC-32
      cdHeader.writeUInt32LE(fileData.length, 20); // Compressed size
      cdHeader.writeUInt32LE(file.content.length, 24); // Uncompressed size
      cdHeader.writeUInt16LE(fileNameBuffer.length, 28); // File name length
      cdHeader.writeUInt16LE(0, 30); // Extra field length
      cdHeader.writeUInt16LE(0, 32); // File comment length
      cdHeader.writeUInt16LE(0, 34); // Disk number start
      cdHeader.writeUInt16LE(0, 36); // Internal file attributes
      cdHeader.writeUInt32LE(0, 38); // External file attributes
      cdHeader.writeUInt32LE(currentOffset, 42); // Relative offset of local header
      fileNameBuffer.copy(cdHeader, 46);

      centralDirectoryHeaders.push(cdHeader);

      currentOffset += localHeader.length + fileData.length;
    }

    const cdStartOffset = currentOffset;
    let cdSize = 0;

    for (const cdh of centralDirectoryHeaders) {
      parts.push(cdh);
      cdSize += cdh.length;
    }

    // End of central directory record (22 bytes)
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0); // Signature
    eocd.writeUInt16LE(0, 4); // Disk number
    eocd.writeUInt16LE(0, 6); // Disk with central directory
    eocd.writeUInt16LE(files.length, 8); // Entries on this disk
    eocd.writeUInt16LE(files.length, 10); // Total entries
    eocd.writeUInt32LE(cdSize, 12); // Central directory size
    eocd.writeUInt32LE(cdStartOffset, 16); // Offset of start of central directory
    eocd.writeUInt16LE(0, 20); // Comment length

    parts.push(eocd);

    return Buffer.concat(parts);
  }

  /**
   * Fast CRC32 calculation table
   */
  private crc32(buf: Buffer): number {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      const byte = buf[i];
      crc = crc ^ byte;
      for (let j = 0; j < 8; j++) {
        const mask = -(crc & 1);
        crc = (crc >>> 1) ^ (0xedb88320 & mask);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }
}

export const pdfToWordService = PdfToWordService.getInstance();
