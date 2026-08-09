/**
 * PDF to PowerPoint (PPTX) Converter Tool - Service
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
import { IPdfToPowerPointService, IPdfToPowerPointRepository } from './pdf-to-powerpoint.interface.js';
import { pdfToPowerPointRepository } from './pdf-to-powerpoint.repository.js';
import {
  PdfToPowerPointInputFile,
  PdfToPowerPointOptions,
  PdfToPowerPointResult,
  GeneratedPptxMetadata,
  DownloadInfo,
  PdfToPowerPointValidationResult,
  PdfToPowerPointMode,
  PageRangeSpec,
  ExtractedSlideContent,
  SlideElement,
} from './pdf-to-powerpoint.types.js';

interface ZipFileEntry {
  path: string;
  content: Buffer;
}

export class PdfToPowerPointService implements IPdfToPowerPointService {
  private static instance: PdfToPowerPointService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly repository: IPdfToPowerPointRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IPdfToPowerPointRepository) {
    this.repository = repository || pdfToPowerPointRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): PdfToPowerPointService {
    if (!PdfToPowerPointService.instance) {
      PdfToPowerPointService.instance = new PdfToPowerPointService();
    }
    return PdfToPowerPointService.instance;
  }

  /**
   * Validate PDF input file, limits, page selection, corruption, and encryption checks
   */
  public async validateInputs(
    file: PdfToPowerPointInputFile,
    options: PdfToPowerPointOptions
  ): Promise<PdfToPowerPointValidationResult> {
    const errors: string[] = [];

    // 1. Validate file presence
    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No PDF file provided for PowerPoint conversion.');
      return { isValid: false, errors };
    }

    // 2. Validate max file size (100MB limit)
    const MAX_SIZE_BYTES = 100 * 1024 * 1024;
    const fileSize = file.size || file.buffer.length;
    if (fileSize > MAX_SIZE_BYTES) {
      errors.push(
        `File size exceeds maximum allowed limit of 100MB (actual: ${(fileSize / (1024 * 1024)).toFixed(2)}MB).`
      );
    }

    // 3. Validate MIME type & file extension (Only application/pdf)
    const isPdfMime =
      file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdfMime) {
      errors.push(`"${file.originalname}" is not a valid PDF file (unsupported format: ${file.mimetype}).`);
      return { isValid: false, errors };
    }

    // 4. Reject Corrupted PDF
    if (this.pdfValidator.isCorrupted(file.buffer)) {
      errors.push(`"${file.originalname}" is corrupted or has an invalid PDF structure.`);
      return { isValid: false, errors };
    }

    // 5. Reject Encrypted / Password-Protected PDF
    if (this.pdfValidator.isEncrypted(file.buffer)) {
      errors.push(`"${file.originalname}" is encrypted or password protected. Encrypted PDFs are not supported.`);
      return { isValid: false, errors };
    }

    // 6. Inspect PDF metadata & total page count using PDF Foundation
    let totalPages = 1;
    try {
      const doc = await this.pdfService.loadDocument(file.buffer);
      totalPages = doc.metadata.pageCount || doc.pages.length || 1;
    } catch {
      totalPages = this.pdfValidator.extractPageCount(file.buffer) || 1;
    }

    if (totalPages > 1000) {
      errors.push(`Document page count (${totalPages}) exceeds maximum allowed limit of 1000 pages.`);
      return { isValid: false, errors, totalPdfPages: totalPages };
    }

    // 7. Parse and validate page ranges / selection mode
    const normalizedMode: PdfToPowerPointMode = options.mode || 'entire';
    let targetPages: number[] = [];

    try {
      targetPages = this.resolveTargetPages(
        normalizedMode,
        totalPages,
        options.pages,
        options.ranges
      );
    } catch (err: any) {
      errors.push(err.message || 'Invalid page range specification.');
      return { isValid: false, errors, totalPdfPages: totalPages };
    }

    if (targetPages.length === 0) {
      errors.push('No valid pages selected for PowerPoint conversion.');
    } else {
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
      totalPdfPages: totalPages,
      targetPages,
      normalizedMode,
    };
  }

  /**
   * Convert PDF Document to PowerPoint (.pptx) Presentation
   */
  public async convertPdfToPowerPoint(
    rawFile: Express.Multer.File | PdfToPowerPointInputFile,
    options: PdfToPowerPointOptions = {}
  ): Promise<PdfToPowerPointResult> {
    const startTime = Date.now();

    const inputFile: PdfToPowerPointInputFile = {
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

    // 2. Parse PDF pages into slide contents
    const slideContents = this.extractPdfSlideContents(inputFile.buffer, targetPages);

    // 3. Calculate presentation stats
    let totalTextElements = 0;
    let totalImagesCount = 0;
    let totalTablesCount = 0;
    let totalShapesCount = 0;

    for (const slide of slideContents) {
      if (slide.hasImages) totalImagesCount++;
      if (slide.hasTables) totalTablesCount++;
      if (slide.hasShapes) totalShapesCount++;
      totalTextElements += slide.elements.length;
    }

    // 4. Generate OpenXML PPTX Presentation Buffer
    const pptxBuffer = this.generatePptxBuffer(slideContents, inputFile.originalname);

    // 5. Calculate SHA-256 Hash
    const pptxSha256 = calculateSha256(pptxBuffer);

    // 6. Generate filename
    const sanitizedBaseName = inputFile.originalname
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const pptxFilename = options.customFilename
      ? `${options.customFilename.replace(/\.[^/.]+$/, '')}.pptx`
      : `${sanitizedBaseName}_presentation.pptx`;

    // 7. Store generated PPTX in Storage Engine
    const storageEngine = StorageFactory.getEngine();
    const storedFile = await storageEngine.upload(
      pptxBuffer,
      pptxFilename,
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    );

    // 8. Create Output File entry in MongoDB via Repository
    const outputFileRecord = await this.repository.createOutputFile({
      filename: pptxFilename,
      originalName: inputFile.originalname,
      mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      size: pptxBuffer.length,
      path: storedFile.path || `storage/${pptxFilename}`,
      url: storedFile.url,
      provider: storedFile.provider || 'local',
      bucket: storedFile.bucket,
      key: storedFile.key || pptxFilename,
      hash: pptxSha256,
      status: 'active',
      isPublic: false,
    });

    // 9. Generate Download Token and Signed Download URL
    const fileIdStr = (outputFileRecord._id as any).toString();
    const downloadToken = this.downloadService.generateToken(fileIdStr, options.userId);
    const downloadUrl = `/api/v1/download/token/${downloadToken}`;

    // 10. Create ProcessingJob Record via Repository
    const processingJob = await this.repository.createProcessingJob({
      userId: options.userId ? (options.userId as any) : undefined,
      toolType: 'pdf-to-powerpoint',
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
          filename: pptxFilename,
          size: pptxBuffer.length,
          mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          downloadUrl,
        },
      ],
      parameters: {
        mode: validation.normalizedMode,
        targetPages,
        slidesGenerated: slideContents.length,
      },
      metadata: {
        processingTimeMs: Date.now() - startTime,
        slidesCount: slideContents.length,
      },
    });

    // 11. Create History Entry via Repository
    await this.repository.createHistoryEntry({
      userId: options.userId ? (options.userId as any) : undefined,
      jobId: processingJob._id as any,
      action: 'pdf-to-powerpoint',
      status: 'success',
      ipAddress: options.ipAddress,
      userAgent: options.device || options.browser,
      details: {
        originalFilename: inputFile.originalname,
        convertedFilename: pptxFilename,
        slidesGenerated: slideContents.length,
        totalTextElements,
      },
    });

    const presentationMetadata: GeneratedPptxMetadata = {
      fileId: fileIdStr,
      filename: pptxFilename,
      size: pptxBuffer.length,
      mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      slidesCount: slideContents.length,
      totalTextElements,
      totalImagesCount,
      totalTablesCount,
      totalShapesCount,
      sha256: pptxSha256,
      downloadUrl,
      downloadToken,
      createdAt: new Date(),
    };

    const downloadInformation: DownloadInfo = {
      fileId: fileIdStr,
      filename: pptxFilename,
      downloadUrl,
      downloadToken,
    };

    return {
      jobId: (processingJob._id as any).toString(),
      totalPagesProcessed: targetPages.length,
      slidesGenerated: slideContents.length,
      presentationMetadata,
      downloadInformation,
      processingTimeMs: Date.now() - startTime,
    };
  }

  /**
   * Helper to parse requested page selection logic (entire, selected, range, mixed)
   */
  private resolveTargetPages(
    mode: PdfToPowerPointMode,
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
   * Extract PDF content for each requested page to build slide elements
   */
  private extractPdfSlideContents(pdfBuffer: Buffer, targetPages: number[]): ExtractedSlideContent[] {
    const slides: ExtractedSlideContent[] = [];
    const pdfString = pdfBuffer.toString('binary');

    const pageObjects = pdfString.split(/\/Type\s*\/Page\b/g);

    for (let idx = 0; idx < targetPages.length; idx++) {
      const pageNum = targetPages[idx];
      const elements: SlideElement[] = [];

      const rawPageChunk = pageObjects[pageNum] || pageObjects[idx + 1] || pdfString;
      const extractedText = this.parseRawPdfText(rawPageChunk);
      const lines = extractedText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

      const hasImages = /\/XObject|\/Image\b/i.test(rawPageChunk);
      const hasTables = lines.some((line) => line.includes('\t') || line.includes('   '));
      const hasShapes = /\/Path|\/Draw|\/Rect\b/i.test(rawPageChunk);

      let slideTitle = `Slide ${idx + 1}: Page ${pageNum}`;

      if (lines.length === 0) {
        elements.push({
          type: 'heading',
          text: slideTitle,
        });
        elements.push({
          type: 'paragraph',
          text: `[Page ${pageNum} Graphical Content]`,
        });
      } else {
        slideTitle = lines[0].length <= 80 ? lines[0] : slideTitle;

        elements.push({
          type: 'heading',
          text: slideTitle,
        });

        const startIdx = lines[0] === slideTitle ? 1 : 0;
        let inTable = false;
        let tableRows: string[][] = [];

        for (let i = startIdx; i < lines.length; i++) {
          const line = lines[i];

          // Hyperlink check
          if (line.startsWith('http://') || line.startsWith('https://')) {
            elements.push({
              type: 'hyperlink',
              text: line,
              href: line,
            });
            continue;
          }

          // Bullet point check
          if (line.startsWith('•') || line.startsWith('-') || line.startsWith('*')) {
            elements.push({
              type: 'bullet',
              text: line.replace(/^[•\-\*]\s*/, ''),
            });
            continue;
          }

          // Table row detection
          const cells = line.split(/\t+|\s{3,}/).map((c) => c.trim()).filter(Boolean);
          if (cells.length >= 2) {
            inTable = true;
            tableRows.push(cells);
            continue;
          }

          if (inTable) {
            if (tableRows.length > 0) {
              elements.push({
                type: 'table',
                text: 'Extracted Table Data',
                tableData: tableRows,
              });
            }
            inTable = false;
            tableRows = [];
          }

          // Heading / Subheading or regular paragraph
          if (line.length < 50 && line.endsWith(':')) {
            elements.push({
              type: 'subheading',
              text: line,
            });
          } else {
            elements.push({
              type: 'paragraph',
              text: line,
            });
          }
        }

        if (inTable && tableRows.length > 0) {
          elements.push({
            type: 'table',
            text: 'Extracted Table Data',
            tableData: tableRows,
          });
        }
      }

      if (hasImages) {
        elements.push({
          type: 'image',
          text: `[Embedded PDF Image - Page ${pageNum}]`,
        });
      }

      if (hasShapes) {
        elements.push({
          type: 'shape',
          text: `[Diagram / Vector Shape - Page ${pageNum}]`,
          shapeType: 'rectangle',
        });
      }

      slides.push({
        pageNumber: pageNum,
        title: slideTitle,
        elements,
        rawText: extractedText,
        hasImages,
        hasTables,
        hasShapes,
      });
    }

    return slides;
  }

  /**
   * Parse raw text tokens from PDF stream chunk
   */
  private parseRawPdfText(chunk: string): string {
    const textSegments: string[] = [];

    // Extract text in TJ or Tj operators
    const tjRegex = /\(([^)]+)\)\s*T[jJ]/g;
    let match: RegExpExecArray | null;
    while ((match = tjRegex.exec(chunk)) !== null) {
      if (match[1]) {
        textSegments.push(this.unescapePdfText(match[1]));
      }
    }

    // Extract text inside array TJ operators [ (text1) 12 (text2) ] TJ
    const arrayTjRegex = /\[\s*((?:\((?:[^)]+)\)\s*-?\d*\s*)+)\]\s*TJ/g;
    while ((match = arrayTjRegex.exec(chunk)) !== null) {
      const inner = match[1];
      const innerMatchRegex = /\(([^)]+)\)/g;
      let innerMatch: RegExpExecArray | null;
      while ((innerMatch = innerMatchRegex.exec(inner)) !== null) {
        if (innerMatch[1]) {
          textSegments.push(this.unescapePdfText(innerMatch[1]));
        }
      }
    }

    if (textSegments.length === 0) {
      // Fallback text extraction using printable ASCII & Unicode strings
      const printable = chunk.replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
      const cleanWords = printable.split(/\s+/).filter((w) => w.length > 2 && !w.startsWith('/'));
      return cleanWords.join(' ').substring(0, 1000);
    }

    return textSegments.join(' ');
  }

  private unescapePdfText(text: string): string {
    return text
      .replace(/\\\( /g, '(')
      .replace(/\\\)/g, ')')
      .replace(/\\\\/g, '\\')
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t');
  }

  /**
   * Generate OpenXML PowerPoint (.pptx) Zip Package Buffer
   */
  private generatePptxBuffer(slides: ExtractedSlideContent[], originalFilename: string): Buffer {
    const zipFiles: ZipFileEntry[] = [];

    // 1. [Content_Types].xml
    let contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
    contentTypesXml += `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n`;
    contentTypesXml += `  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n`;
    contentTypesXml += `  <Default Extension="xml" ContentType="application/xml"/>\n`;
    contentTypesXml += `  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>\n`;
    contentTypesXml += `  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>\n`;
    contentTypesXml += `  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>\n`;
    contentTypesXml += `  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>\n`;

    for (let i = 1; i <= slides.length; i++) {
      contentTypesXml += `  <Override PartName="/ppt/slides/slide${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>\n`;
    }
    contentTypesXml += `</Types>`;
    zipFiles.push({ path: '[Content_Types].xml', content: Buffer.from(contentTypesXml, 'utf8') });

    // 2. _rels/.rels
    let rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
    rootRelsXml += `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n`;
    rootRelsXml += `  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>\n`;
    rootRelsXml += `</Relationships>`;
    zipFiles.push({ path: '_rels/.rels', content: Buffer.from(rootRelsXml, 'utf8') });

    // 3. ppt/_rels/presentation.xml.rels
    let presRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
    presRelsXml += `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n`;
    presRelsXml += `  <Relationship Id="rIdMaster1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>\n`;
    presRelsXml += `  <Relationship Id="rIdTheme1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>\n`;

    for (let i = 1; i <= slides.length; i++) {
      presRelsXml += `  <Relationship Id="rIdSlide${i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i}.xml"/>\n`;
    }
    presRelsXml += `</Relationships>`;
    zipFiles.push({ path: 'ppt/_rels/presentation.xml.rels', content: Buffer.from(presRelsXml, 'utf8') });

    // 4. ppt/presentation.xml
    let presXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
    presXml += `<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">\n`;
    presXml += `  <p:sldMasterIdLst>\n`;
    presXml += `    <p:sldMasterId id="2147483648" r:id="rIdMaster1"/>\n`;
    presXml += `  </p:sldMasterIdLst>\n`;
    presXml += `  <p:sldIdLst>\n`;
    for (let i = 1; i <= slides.length; i++) {
      presXml += `    <p:sldId id="${255 + i}" r:id="rIdSlide${i}"/>\n`;
    }
    presXml += `  </p:sldIdLst>\n`;
    // Widescreen 16:9 layout
    presXml += `  <p:sldSz cx="12192000" cy="6858000" type="screen16x9"/>\n`;
    presXml += `  <p:notesSz cx="6858000" cy="9144000"/>\n`;
    presXml += `</p:presentation>`;
    zipFiles.push({ path: 'ppt/presentation.xml', content: Buffer.from(presXml, 'utf8') });

    // 5. ppt/slideMasters/slideMaster1.xml
    let masterXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
    masterXml += `<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">\n`;
    masterXml += `  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>\n`;
    masterXml += `  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>\n`;
    masterXml += `  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rIdLayout1"/></p:sldLayoutIdLst>\n`;
    masterXml += `</p:sldMaster>`;
    zipFiles.push({ path: 'ppt/slideMasters/slideMaster1.xml', content: Buffer.from(masterXml, 'utf8') });

    // 6. ppt/slideMasters/_rels/slideMaster1.xml.rels
    let masterRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
    masterRelsXml += `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n`;
    masterRelsXml += `  <Relationship Id="rIdLayout1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>\n`;
    masterRelsXml += `  <Relationship Id="rIdTheme1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>\n`;
    masterRelsXml += `</Relationships>`;
    zipFiles.push({ path: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', content: Buffer.from(masterRelsXml, 'utf8') });

    // 7. ppt/slideLayouts/slideLayout1.xml
    let layoutXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
    layoutXml += `<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">\n`;
    layoutXml += `  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>\n`;
    layoutXml += `</p:sldLayout>`;
    zipFiles.push({ path: 'ppt/slideLayouts/slideLayout1.xml', content: Buffer.from(layoutXml, 'utf8') });

    // 8. ppt/slideLayouts/_rels/slideLayout1.xml.rels
    let layoutRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
    layoutRelsXml += `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n`;
    layoutRelsXml += `  <Relationship Id="rIdMaster1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>\n`;
    layoutRelsXml += `</Relationships>`;
    zipFiles.push({ path: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', content: Buffer.from(layoutRelsXml, 'utf8') });

    // 9. ppt/theme/theme1.xml
    let themeXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
    themeXml += `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Office Theme">\n`;
    themeXml += `  <a:themeElements>\n`;
    themeXml += `    <a:clrScheme name="Office">\n`;
    themeXml += `      <a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>\n`;
    themeXml += `      <a:dk2><a:srgbClr val="1F497D"/></a:dk2><a:lt2><a:srgbClr val="EEECE1"/></a:lt2>\n`;
    themeXml += `      <a:accent1><a:srgbClr val="4F81BD"/></a:accent1><a:accent2><a:srgbClr val="C0504D"/></a:accent2>\n`;
    themeXml += `      <a:accent3><a:srgbClr val="9BBB59"/></a:accent3><a:accent4><a:srgbClr val="8064A2"/></a:accent4>\n`;
    themeXml += `      <a:accent5><a:srgbClr val="4BACC6"/></a:accent5><a:accent6><a:srgbClr val="F79646"/></a:accent6>\n`;
    themeXml += `      <a:hlink><a:srgbClr val="0000FF"/></a:hlink><a:folHlink><a:srgbClr val="800080"/></a:folHlink>\n`;
    themeXml += `    </a:clrScheme>\n`;
    themeXml += `    <a:fontScheme name="Office"><a:majorFont><a:latin typeface="Calibri"/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/></a:minorFont></a:fontScheme>\n`;
    themeXml += `    <a:fmtScheme name="Office"><a:fillStyleLst/><a:lnStyleLst/><a:effectStyleLst/><a:bgFillStyleLst/></a:fmtScheme>\n`;
    themeXml += `  </a:themeElements>\n`;
    themeXml += `</a:theme>`;
    zipFiles.push({ path: 'ppt/theme/theme1.xml', content: Buffer.from(themeXml, 'utf8') });

    // 10. Generate slide XML for each slide
    for (let i = 0; i < slides.length; i++) {
      const slideIndex = i + 1;
      const slide = slides[i];

      let slideXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
      slideXml += `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">\n`;
      slideXml += `  <p:cSld>\n`;
      slideXml += `    <p:spTree>\n`;
      slideXml += `      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>\n`;
      slideXml += `      <p:grpSpPr/>\n`;

      let shapeId = 2;
      let yOffset = 500000; // EMU top start offset

      for (const elem of slide.elements) {
        const safeText = this.escapeXml(elem.text);

        if (elem.type === 'heading') {
          // Slide Title Header Box
          slideXml += `      <p:sp>\n`;
          slideXml += `        <p:nvSpPr><p:cNvPr id="${shapeId}" name="Title ${shapeId}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>\n`;
          slideXml += `        <p:spPr><a:xfrm><a:off x="685800" y="457200"/><a:ext cx="10820400" cy="1143000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>\n`;
          slideXml += `        <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="3200" b="1"><a:solidFill><a:srgbClr val="1F497D"/></a:solidFill></a:rPr><a:t>${safeText}</a:t></a:r></a:p></p:txBody>\n`;
          slideXml += `      </p:sp>\n`;
          yOffset += 1200000;
        } else if (elem.type === 'subheading') {
          slideXml += `      <p:sp>\n`;
          slideXml += `        <p:nvSpPr><p:cNvPr id="${shapeId}" name="Subheading ${shapeId}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>\n`;
          slideXml += `        <p:spPr><a:xfrm><a:off x="685800" y="${yOffset}"/><a:ext cx="10820400" cy="600000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>\n`;
          slideXml += `        <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="2000" b="1"><a:solidFill><a:srgbClr val="4F81BD"/></a:solidFill></a:rPr><a:t>${safeText}</a:t></a:r></a:p></p:txBody>\n`;
          slideXml += `      </p:sp>\n`;
          yOffset += 700000;
        } else if (elem.type === 'bullet') {
          slideXml += `      <p:sp>\n`;
          slideXml += `        <p:nvSpPr><p:cNvPr id="${shapeId}" name="Bullet ${shapeId}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>\n`;
          slideXml += `        <p:spPr><a:xfrm><a:off x="900000" y="${yOffset}"/><a:ext cx="10600000" cy="500000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>\n`;
          slideXml += `        <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:pPr lvl="0"><a:buChar char="•"/></a:pPr><a:r><a:rPr lang="en-US" sz="1600"/><a:t>${safeText}</a:t></a:r></a:p></p:txBody>\n`;
          slideXml += `      </p:sp>\n`;
          yOffset += 550000;
        } else if (elem.type === 'hyperlink') {
          const hrefText = this.escapeXml(elem.href || elem.text);
          slideXml += `      <p:sp>\n`;
          slideXml += `        <p:nvSpPr><p:cNvPr id="${shapeId}" name="Link ${shapeId}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>\n`;
          slideXml += `        <p:spPr><a:xfrm><a:off x="685800" y="${yOffset}"/><a:ext cx="10820400" cy="500000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>\n`;
          slideXml += `        <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="1600" u="sng"><a:solidFill><a:srgbClr val="0000FF"/></a:solidFill><a:hlinkClick action="ppaction://hlinks?url=${hrefText}"/></a:rPr><a:t>${safeText}</a:t></a:r></a:p></p:txBody>\n`;
          slideXml += `      </p:sp>\n`;
          yOffset += 550000;
        } else if (elem.type === 'table' && elem.tableData && elem.tableData.length > 0) {
          // Table graphic frame
          const rows = elem.tableData;
          const numRows = rows.length;
          const numCols = Math.max(...rows.map((r) => r.length));
          const colWidth = Math.floor(10820400 / Math.max(numCols, 1));
          const rowHeight = 350000;

          slideXml += `      <p:graphicFrame>\n`;
          slideXml += `        <p:nvGraphicFramePr><p:cNvPr id="${shapeId}" name="Table ${shapeId}"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>\n`;
          slideXml += `        <p:xfrm><a:off x="685800" y="${yOffset}"/><a:ext cx="10820400" cy="${numRows * rowHeight}"/></p:xfrm>\n`;
          slideXml += `        <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table">\n`;
          slideXml += `          <a:tbl>\n`;
          slideXml += `            <a:tblPr firstRow="1" bandRow="1"/>\n`;
          slideXml += `            <a:tblGrid>\n`;
          for (let c = 0; c < numCols; c++) {
            slideXml += `              <a:gridCol w="${colWidth}"/>\n`;
          }
          slideXml += `            </a:tblGrid>\n`;

          for (const row of rows) {
            slideXml += `            <a:tr h="${rowHeight}">\n`;
            for (let c = 0; c < numCols; c++) {
              const cellText = this.escapeXml(row[c] || '');
              slideXml += `              <a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="1400"/><a:t>${cellText}</a:t></a:r></a:p></a:txBody></a:tc>\n`;
            }
            slideXml += `            </a:tr>\n`;
          }

          slideXml += `          </a:tbl>\n`;
          slideXml += `        </a:graphicData></a:graphic>\n`;
          slideXml += `      </p:graphicFrame>\n`;

          yOffset += numRows * rowHeight + 300000;
        } else if (elem.type === 'shape') {
          // Shape rect
          slideXml += `      <p:sp>\n`;
          slideXml += `        <p:nvSpPr><p:cNvPr id="${shapeId}" name="Shape ${shapeId}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>\n`;
          slideXml += `        <p:spPr><a:xfrm><a:off x="685800" y="${yOffset}"/><a:ext cx="10820400" cy="600000"/></a:xfrm><a:prstGeom prst="roundRect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="EEECE1"/></a:solidFill><a:ln w="12700"><a:solidFill><a:srgbClr val="4F81BD"/></a:solidFill></a:ln></p:spPr>\n`;
          slideXml += `        <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="1400" i="1"/><a:t>${safeText}</a:t></a:r></a:p></p:txBody>\n`;
          slideXml += `      </p:sp>\n`;
          yOffset += 700000;
        } else {
          // Standard Paragraph
          slideXml += `      <p:sp>\n`;
          slideXml += `        <p:nvSpPr><p:cNvPr id="${shapeId}" name="TextBox ${shapeId}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>\n`;
          slideXml += `        <p:spPr><a:xfrm><a:off x="685800" y="${yOffset}"/><a:ext cx="10820400" cy="500000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>\n`;
          slideXml += `        <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="1600"/><a:t>${safeText}</a:t></a:r></a:p></p:txBody>\n`;
          slideXml += `      </p:sp>\n`;
          yOffset += 550000;
        }

        shapeId++;
      }

      slideXml += `    </p:spTree>\n`;
      slideXml += `  </p:cSld>\n`;
      slideXml += `</p:sld>`;

      zipFiles.push({ path: `ppt/slides/slide${slideIndex}.xml`, content: Buffer.from(slideXml, 'utf8') });

      // Slide relationships
      let slideRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
      slideRelsXml += `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n`;
      slideRelsXml += `  <Relationship Id="rIdLayout1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>\n`;
      slideRelsXml += `</Relationships>`;

      zipFiles.push({ path: `ppt/slides/_rels/slide${slideIndex}.xml.rels`, content: Buffer.from(slideRelsXml, 'utf8') });
    }

    return this.createZipPackage(zipFiles);
  }

  /**
   * Create ZIP package buffer from entries using PKZip format
   */
  private createZipPackage(entries: ZipFileEntry[]): Buffer {
    const localHeaders: Buffer[] = [];
    const centralDirectory: Buffer[] = [];
    let offset = 0;

    for (const entry of entries) {
      const fileNameBuffer = Buffer.from(entry.path, 'utf8');
      const compressedData = zlib.deflateRawSync(entry.content);
      const crc32Val = this.calculateCrc32(entry.content);

      // Local Header (30 bytes + filename + compressed data)
      const lh = Buffer.alloc(30 + fileNameBuffer.length);
      lh.writeUInt32LE(0x04034b50, 0); // Local header signature
      lh.writeUInt16LE(20, 4); // Version needed
      lh.writeUInt16LE(0, 6); // General purpose bit flag
      lh.writeUInt16LE(8, 8); // Compression method (8 = Deflate)
      lh.writeUInt16LE(0, 10); // Last mod time
      lh.writeUInt16LE(0, 12); // Last mod date
      lh.writeUInt32LE(crc32Val, 14); // CRC-32
      lh.writeUInt32LE(compressedData.length, 18); // Compressed size
      lh.writeUInt32LE(entry.content.length, 22); // Uncompressed size
      lh.writeUInt16LE(fileNameBuffer.length, 26); // Filename length
      lh.writeUInt16LE(0, 28); // Extra field length
      fileNameBuffer.copy(lh, 30);

      localHeaders.push(lh);
      localHeaders.push(compressedData);

      // Central Directory Header (46 bytes + filename)
      const cd = Buffer.alloc(46 + fileNameBuffer.length);
      cd.writeUInt32LE(0x02014b50, 0); // Central directory signature
      cd.writeUInt16LE(20, 4); // Version made by
      cd.writeUInt16LE(20, 6); // Version needed
      cd.writeUInt16LE(0, 8); // General purpose flag
      cd.writeUInt16LE(8, 10); // Compression method
      cd.writeUInt16LE(0, 12); // Last mod time
      cd.writeUInt16LE(0, 14); // Last mod date
      cd.writeUInt32LE(crc32Val, 16); // CRC-32
      cd.writeUInt32LE(compressedData.length, 20); // Compressed size
      cd.writeUInt32LE(entry.content.length, 24); // Uncompressed size
      cd.writeUInt16LE(fileNameBuffer.length, 28); // Filename length
      cd.writeUInt16LE(0, 30); // Extra field length
      cd.writeUInt16LE(0, 32); // File comment length
      cd.writeUInt16LE(0, 34); // Disk number start
      cd.writeUInt16LE(0, 36); // Internal file attributes
      cd.writeUInt32LE(0, 38); // External file attributes
      cd.writeUInt32LE(offset, 42); // Relative offset of local header
      fileNameBuffer.copy(cd, 46);

      centralDirectory.push(cd);
      offset += lh.length + compressedData.length;
    }

    const cdBuffer = Buffer.concat(centralDirectory);
    const cdOffset = offset;
    const cdSize = cdBuffer.length;

    // End of Central Directory Record (22 bytes)
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0); // EOCD signature
    eocd.writeUInt16LE(0, 4); // Number of disk
    eocd.writeUInt16LE(0, 6); // Disk where CD starts
    eocd.writeUInt16LE(entries.length, 8); // Number of CD records on disk
    eocd.writeUInt16LE(entries.length, 10); // Total number of CD records
    eocd.writeUInt32LE(cdSize, 12); // Size of central directory
    eocd.writeUInt32LE(cdOffset, 16); // Offset of start of CD
    eocd.writeUInt16LE(0, 20); // Comment length

    return Buffer.concat([...localHeaders, cdBuffer, eocd]);
  }

  /**
   * Fast CRC32 calculation for ZIP entry integrity
   */
  private calculateCrc32(buf: Buffer): number {
    let crc = -1;
    for (let i = 0; i < buf.length; i++) {
      const byte = buf[i];
      crc = (crc >>> 8) ^ CRC32_TABLE[(crc ^ byte) & 0xff];
    }
    return (crc ^ -1) >>> 0;
  }

  private escapeXml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}

// Pre-computed CRC-32 Lookup Table
const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_TABLE[i] = c;
}

export const pdfToPowerPointService = PdfToPowerPointService.getInstance();
