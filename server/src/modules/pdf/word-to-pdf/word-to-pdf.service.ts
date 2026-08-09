/**
 * Word (DOCX) to PDF Converter Tool - Service
 * Business logic ONLY.
 * Reuses existing Storage Engine, Metadata Engine, Execution Engine, History Engine, Download Engine, Upload Engine, File Validator.
 * Do NOT duplicate existing logic.
 */

import crypto from 'crypto';
import zlib from 'zlib';
import { PDFDocument, StandardFonts, rgb, PDFName, PDFArray, PDFDict, PDFString } from 'pdf-lib';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { PDFService } from '../service/pdf.service.js';
import { PDFValidatorUtil } from '../utils/pdf-validator.util.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { validateFile } from '../../file/utils/file-validator.util.js';
import { calculateSha256 } from '../../file/metadata/metadata.util.js';
import { IWordToPdfService, IWordToPdfRepository } from './word-to-pdf.interface.js';
import { wordToPdfRepository } from './word-to-pdf.repository.js';
import {
  WordToPdfInputFile,
  WordToPdfOptions,
  WordToPdfResult,
  GeneratedPdfMetadata,
  DownloadInfo,
  WordToPdfValidationResult,
  WordToPdfPageSize,
  WordToPdfOrientation,
  WordToPdfMarginPreset,
  DocxElement,
  DocxParsedDocument,
  DocxImage,
  DocxTable,
  DocxHeadingLevel,
} from './word-to-pdf.types.js';

const SUPPORTED_PAGE_SIZES: WordToPdfPageSize[] = ['A4', 'Letter', 'Legal', 'A3', 'A5', 'Auto'];
const SUPPORTED_ORIENTATIONS: WordToPdfOrientation[] = ['Portrait', 'Landscape', 'Auto'];

const PAGE_DIMENSIONS: Record<Exclude<WordToPdfPageSize, 'Auto'>, [number, number]> = {
  A4: [595.28, 841.89],
  Letter: [612.0, 792.0],
  Legal: [612.0, 1008.0],
  A3: [841.89, 1190.55],
  A5: [419.53, 595.28],
};

const MARGIN_PRESETS: Record<Exclude<WordToPdfMarginPreset, 'Custom'>, number> = {
  None: 0,
  Small: 18,
  Medium: 36,
  Large: 54,
};

interface ZipEntry {
  fileName: string;
  isCompressed: boolean;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  data: Buffer;
}

export class WordToPdfService implements IWordToPdfService {
  private static instance: WordToPdfService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly repository: IWordToPdfRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IWordToPdfRepository) {
    this.repository = repository || wordToPdfRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): WordToPdfService {
    if (!WordToPdfService.instance) {
      WordToPdfService.instance = new WordToPdfService();
    }
    return WordToPdfService.instance;
  }

  /**
   * Validate input DOCX file and requested options
   */
  public async validateInputs(
    file: WordToPdfInputFile,
    options: WordToPdfOptions
  ): Promise<WordToPdfValidationResult> {
    const errors: string[] = [];

    // 1. Validate file presence
    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No file provided for Word to PDF conversion.');
      return { isValid: false, errors };
    }

    // 2. Validate maximum size limit (100MB)
    const MAX_SIZE_BYTES = 100 * 1024 * 1024;
    const fileSize = file.size || file.buffer.length;
    if (fileSize > MAX_SIZE_BYTES) {
      errors.push(
        `File size exceeds maximum allowed limit of 100MB (actual: ${(fileSize / (1024 * 1024)).toFixed(2)}MB).`
      );
    }

    // 3. Reject unsupported legacy binary or other office formats (.doc, .rtf, .odt, .xls, .ppt)
    const filenameLower = (file.originalname || '').toLowerCase();
    if (filenameLower.endsWith('.doc') && !filenameLower.endsWith('.docx')) {
      errors.push(`Legacy binary Word format (.doc) is not supported. Please upload a modern Word document (.docx).`);
      return { isValid: false, errors };
    }

    if (
      filenameLower.endsWith('.rtf') ||
      filenameLower.endsWith('.odt') ||
      filenameLower.endsWith('.xls') ||
      filenameLower.endsWith('.xlsx') ||
      filenameLower.endsWith('.ppt') ||
      filenameLower.endsWith('.pptx')
    ) {
      errors.push(`Unsupported Office format "${file.originalname}". Only DOCX (.docx) files are supported.`);
      return { isValid: false, errors };
    }

    // Check OLE compound file header (magic: D0 CF 11 E0) -> legacy .doc or password protected package
    if (file.buffer.length >= 4 && file.buffer.readUInt32BE(0) === 0xd0cf11e0) {
      errors.push(`The uploaded document is in binary .doc format or is an encrypted OLE package. Only non-encrypted .docx files are supported.`);
      return { isValid: false, errors };
    }

    // Check RTF signature ({ \ r t f)
    if (file.buffer.length >= 5 && file.buffer.toString('utf8', 0, 5) === '{\\rtf') {
      errors.push(`Rich Text Format (.rtf) is not supported. Only DOCX (.docx) files are supported.`);
      return { isValid: false, errors };
    }

    // Check MIME type & extension
    const isDocxMime =
      file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      filenameLower.endsWith('.docx');

    if (!isDocxMime) {
      errors.push(`"${file.originalname}" is not a valid DOCX file (unsupported MIME: ${file.mimetype}).`);
      return { isValid: false, errors };
    }

    // 4. Validate ZIP header & structure (magic PK\x03\x04 = 0x504b0304)
    if (file.buffer.length < 4 || file.buffer.readUInt32LE(0) !== 0x04034b50) {
      errors.push(`"${file.originalname}" is corrupted or is not a valid OpenXML ZIP archive.`);
      return { isValid: false, errors };
    }

    // Extract ZIP entries to verify OpenXML structure and protection
    let zipMap: Map<string, ZipEntry>;
    try {
      zipMap = this.unzipDocx(file.buffer);
    } catch (err: any) {
      errors.push(`Failed to parse DOCX package structure: ${err.message || 'Corrupted ZIP archive'}.`);
      return { isValid: false, errors };
    }

    // Check for required OpenXML parts
    const hasDocumentXml = zipMap.has('word/document.xml');
    const hasContentTypes = zipMap.has('[Content_Types].xml');

    if (!hasDocumentXml || !hasContentTypes) {
      errors.push(`"${file.originalname}" is corrupted or missing essential OpenXML components (word/document.xml).`);
      return { isValid: false, errors };
    }

    // 5. Reject Password-Protected / Encrypted Documents
    if (zipMap.has('EncryptedPackage') || zipMap.has('EncryptionInfo')) {
      errors.push(`"${file.originalname}" is password-protected or encrypted. Password-protected documents cannot be converted.`);
      return { isValid: false, errors };
    }

    const docXmlEntry = zipMap.get('word/document.xml');
    const docXmlContent = docXmlEntry ? docXmlEntry.data.toString('utf8') : '';

    if (
      docXmlContent.includes('<w:documentProtection') ||
      docXmlContent.includes('w:enforcement="1"') ||
      docXmlContent.includes('w:cryptAlgorithmClass')
    ) {
      errors.push(`"${file.originalname}" has document protection enabled. Protected documents are rejected.`);
      return { isValid: false, errors };
    }

    // 6. Check for Malformed OpenXML
    if (!docXmlContent.includes('<w:document') || !docXmlContent.includes('<w:body>')) {
      errors.push(`"${file.originalname}" contains malformed OpenXML: missing <w:body> element.`);
      return { isValid: false, errors };
    }

    // Validate closing XML tag
    if (!docXmlContent.includes('</w:document>')) {
      errors.push(`"${file.originalname}" contains malformed or incomplete OpenXML syntax.`);
      return { isValid: false, errors };
    }

    // 7. Validate Page Size Option
    const rawPageSize = (options.pageSize || 'A4').toString().trim();
    const matchedSize = SUPPORTED_PAGE_SIZES.find(
      (s) => s.toLowerCase() === rawPageSize.toLowerCase()
    );
    if (!matchedSize) {
      errors.push(`Invalid page size "${options.pageSize}". Allowed: ${SUPPORTED_PAGE_SIZES.join(', ')}.`);
    }

    // 8. Validate Orientation Option
    const rawOrientation = (options.orientation || 'Portrait').toString().trim();
    const matchedOrientation = SUPPORTED_ORIENTATIONS.find(
      (o) => o.toLowerCase() === rawOrientation.toLowerCase()
    );
    if (!matchedOrientation) {
      errors.push(
        `Invalid orientation "${options.orientation}". Allowed: ${SUPPORTED_ORIENTATIONS.join(', ')}.`
      );
    }

    // 9. Validate Margin Option
    let normalizedMarginPt = 36; // Default Medium (0.5 in)
    const rawMargin = options.margin !== undefined ? options.margin : 'Medium';
    if (typeof rawMargin === 'number') {
      if (rawMargin < 0 || rawMargin > 150) {
        errors.push(`Invalid custom margin value ${rawMargin}pt. Must be between 0 and 150.`);
      } else {
        normalizedMarginPt = rawMargin;
      }
    } else {
      const marginStr = String(rawMargin).trim();
      const presetKey = Object.keys(MARGIN_PRESETS).find(
        (k) => k.toLowerCase() === marginStr.toLowerCase()
      ) as keyof typeof MARGIN_PRESETS | undefined;

      if (presetKey) {
        normalizedMarginPt = MARGIN_PRESETS[presetKey];
      } else {
        const parsed = parseFloat(marginStr);
        if (!isNaN(parsed) && parsed >= 0 && parsed <= 150) {
          normalizedMarginPt = parsed;
        } else {
          errors.push(`Invalid margin value "${options.margin}". Allowed: None, Small, Medium, Large, or numeric 0-150.`);
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      normalizedPageSize: matchedSize,
      normalizedOrientation: matchedOrientation,
      normalizedMarginPt,
    };
  }

  /**
   * Main Conversion Workflow: DOCX to PDF
   */
  public async convertWordToPdf(
    rawFile: Express.Multer.File | WordToPdfInputFile,
    options: WordToPdfOptions = {}
  ): Promise<WordToPdfResult> {
    const startTime = Date.now();

    const inputFile: WordToPdfInputFile = {
      originalname: rawFile.originalname || 'document.docx',
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      size: rawFile.size || rawFile.buffer.length,
    };

    // Perform strict input validation
    const validation = await this.validateInputs(inputFile, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' ')}`
      );
    }

    const pageSize = validation.normalizedPageSize || 'A4';
    const orientation = validation.normalizedOrientation || 'Portrait';
    const marginPt = validation.normalizedMarginPt !== undefined ? validation.normalizedMarginPt : 36;

    // Unzip DOCX archive
    const zipMap = this.unzipDocx(inputFile.buffer);

    // Parse Document structure
    const parsedDoc = this.parseDocxStructure(zipMap);

    // Generate PDF Document using pdf-lib
    const pdfBuffer = await this.generatePdfFromDocx(parsedDoc, {
      pageSize,
      orientation,
      marginPt,
      preserveFormatting: options.preserveFormatting ?? true,
    });

    const pageCount = (await PDFDocument.load(pdfBuffer)).getPageCount();
    const sha256 = calculateSha256(pdfBuffer);

    // Generate Safe Output Filename
    const originalStem = inputFile.originalname.replace(/\.[^/.]+$/, '');
    const safeStem = originalStem.replace(/[^a-zA-Z0-9_-]/g, '_');
    const pdfFilename = options.customFilename
      ? (options.customFilename.endsWith('.pdf') ? options.customFilename : `${options.customFilename}.pdf`)
      : `${safeStem || 'converted_document'}_converted.pdf`;

    // Save File via Storage Engine
    const storageProvider = StorageFactory.getProvider();
    const storageResult = await storageProvider.saveFile(
      pdfBuffer,
      pdfFilename,
      'application/pdf'
    );

    // Create File Record in Database
    const fileRecord = await this.repository.createOutputFile({
      originalName: pdfFilename,
      mimeType: 'application/pdf',
      size: pdfBuffer.length,
      path: storageResult.path || storageResult.key,
      key: storageResult.key,
      sha256,
      storageProvider: storageResult.provider || 'local',
      userId: options.userId ? (options.userId as any) : undefined,
    });

    const fileIdStr = (fileRecord._id as any).toString();

    // Create ProcessingJob Record in Database
    const processingJob = await this.repository.createProcessingJob({
      jobId: crypto.randomUUID(),
      type: 'word-to-pdf',
      status: 'completed',
      inputFileId: fileRecord._id,
      outputFileId: fileRecord._id,
      userId: options.userId ? (options.userId as any) : undefined,
      metadata: {
        inputFormat: 'docx',
        outputFormat: 'pdf',
        pageCount,
        wordCount: parsedDoc.wordCount,
        paragraphCount: parsedDoc.paragraphCount,
        tableCount: parsedDoc.tableCount,
        imageCount: parsedDoc.imageCount,
        processingTimeMs: Date.now() - startTime,
      },
    });

    // Create History Record in Database
    await this.repository.createHistoryEntry({
      userId: options.userId ? (options.userId as any) : undefined,
      action: 'word-to-pdf',
      fileId: fileRecord._id,
      jobId: processingJob._id,
      ipAddress: options.ipAddress,
      userAgent: options.browser || options.device,
      details: {
        originalFilename: inputFile.originalname,
        outputFilename: pdfFilename,
        fileSize: pdfBuffer.length,
        pageCount,
        wordCount: parsedDoc.wordCount,
      },
    });

    // Generate Secure Download Token & URL via Download Engine
    const downloadToken = this.downloadService.generateToken(fileIdStr, 3600);
    const downloadUrl = `/api/v1/download/token/${downloadToken}`;

    const pdfMetadata: GeneratedPdfMetadata = {
      filename: pdfFilename,
      originalFilename: inputFile.originalname,
      fileSize: pdfBuffer.length,
      mimeType: 'application/pdf',
      sha256,
      pageCount,
      wordCount: parsedDoc.wordCount,
      paragraphCount: parsedDoc.paragraphCount,
      tableCount: parsedDoc.tableCount,
      imageCount: parsedDoc.imageCount,
      createdAt: new Date(),
    };

    const downloadInfo: DownloadInfo = {
      fileId: fileIdStr,
      filename: pdfFilename,
      downloadUrl,
      downloadToken,
      expiresAt: new Date(Date.now() + 3600 * 1000),
    };

    return {
      jobId: (processingJob._id as any).toString(),
      metadata: pdfMetadata,
      download: downloadInfo,
      processingTimeMs: Date.now() - startTime,
    };
  }

  /**
   * Pure JS PKZip parser for uncompressing DOCX package
   */
  private unzipDocx(buffer: Buffer): Map<string, ZipEntry> {
    const entries = new Map<string, ZipEntry>();
    let offset = 0;

    while (offset < buffer.length - 30) {
      const sig = buffer.readUInt32LE(offset);
      if (sig !== 0x04034b50) {
        break; // Stop when non-local file header is reached
      }

      const flags = buffer.readUInt16LE(offset + 6);
      const compressionMethod = buffer.readUInt16LE(offset + 8);
      const compressedSize = buffer.readUInt32LE(offset + 18);
      const uncompressedSize = buffer.readUInt32LE(offset + 22);
      const fileNameLen = buffer.readUInt16LE(offset + 26);
      const extraLen = buffer.readUInt16LE(offset + 28);

      const fileName = buffer.toString('utf8', offset + 30, offset + 30 + fileNameLen);
      const dataStart = offset + 30 + fileNameLen + extraLen;
      const rawData = buffer.subarray(dataStart, dataStart + compressedSize);

      let uncompressedData: Buffer;
      if (compressionMethod === 0) {
        uncompressedData = rawData;
      } else if (compressionMethod === 8) {
        try {
          uncompressedData = zlib.inflateRawSync(rawData);
        } catch {
          uncompressedData = zlib.inflateSync(rawData);
        }
      } else {
        uncompressedData = rawData;
      }

      entries.set(fileName, {
        fileName,
        isCompressed: compressionMethod !== 0,
        compressionMethod,
        compressedSize,
        uncompressedSize: uncompressedSize || uncompressedData.length,
        data: uncompressedData,
      });

      offset = dataStart + compressedSize;

      // Handle data descriptor flag if bit 3 is set
      if ((flags & 0x0008) !== 0) {
        if (offset + 12 <= buffer.length && buffer.readUInt32LE(offset) === 0x08074b50) {
          offset += 16;
        } else {
          offset += 12;
        }
      }
    }

    return entries;
  }

  /**
   * Parse OpenXML DOCX element tree (Headings, Paragraphs, Lists, Tables, Images, Hyperlinks, Unicode)
   */
  private parseDocxStructure(zipMap: Map<string, ZipEntry>): DocxParsedDocument {
    const docXmlEntry = zipMap.get('word/document.xml');
    if (!docXmlEntry) {
      throw new Error('Missing word/document.xml in DOCX archive.');
    }

    const xmlContent = docXmlEntry.data.toString('utf8');

    // Parse Relationships
    const hyperlinks = new Map<string, string>();
    const mediaRelMap = new Map<string, string>();
    const relsEntry = zipMap.get('word/_rels/document.xml.rels');
    if (relsEntry) {
      const relsXml = relsEntry.data.toString('utf8');
      const relMatches = relsXml.matchAll(/<Relationship\s+[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"[^>]*Type="([^"]+)"/g);
      for (const m of relMatches) {
        const id = m[1];
        const target = m[2];
        const type = m[3];
        if (type.includes('hyperlink')) {
          hyperlinks.set(id, target);
        } else if (type.includes('image')) {
          mediaRelMap.set(id, target.replace(/^..\//, 'word/'));
        }
      }
    }

    // Extract Images from media directory
    const images = new Map<string, DocxImage>();
    for (const [path, entry] of zipMap.entries()) {
      if (path.startsWith('word/media/')) {
        const ext = path.substring(path.lastIndexOf('.')).toLowerCase();
        let mimeType = 'image/png';
        if (ext === '.jpg' || ext === '.jpeg') mimeType = 'image/jpeg';
        else if (ext === '.gif') mimeType = 'image/gif';
        else if (ext === '.bmp') mimeType = 'image/bmp';

        images.set(path, {
          buffer: entry.data,
          mimeType,
          fileName: path,
        });
      }
    }

    const elements: DocxElement[] = [];
    let paragraphCount = 0;
    let headingCount = 0;
    let tableCount = 0;
    let imageCount = 0;
    let wordCount = 0;
    let listCounter = 0;

    // Parse Tables (<w:tbl>...</w:tbl>)
    const tableRegex = /<w:tbl[\s\S]*?<\/w:tbl>/g;
    const bodyMatch = xmlContent.match(/<w:body[\s\S]*?<\/w:body>/);
    const bodyXml = bodyMatch ? bodyMatch[0] : xmlContent;

    // Split body into main block tags (<w:p> and <w:tbl>) preserving order
    const blockRegex = /<(w:p|w:tbl)\b[\s\S]*?<\/\1>/g;
    let blockMatch: RegExpExecArray | null;

    while ((blockMatch = blockRegex.exec(bodyXml)) !== null) {
      const blockXml = blockMatch[0];
      const isTable = blockXml.startsWith('<w:tbl');

      if (isTable) {
        tableCount++;
        const rows: string[][] = [];
        const trMatches = blockXml.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g);
        for (const trMatch of trMatches) {
          const row: string[] = [];
          const tcMatches = trMatch[0].matchAll(/<w:tc\b[\s\S]*?<\/w:tc>/g);
          for (const tcMatch of tcMatches) {
            const cellText = this.cleanXmlText(tcMatch[0]);
            row.push(cellText);
            wordCount += this.countWords(cellText);
          }
          if (row.length > 0) rows.push(row);
        }

        elements.push({
          type: 'table',
          table: {
            rows,
            rowCount: rows.length,
            colCount: rows.reduce((max, r) => Math.max(max, r.length), 0),
          },
        });
      } else {
        // Paragraph / Heading / List / Hyperlink / Image
        paragraphCount++;
        const rawText = this.cleanXmlText(blockXml);
        wordCount += this.countWords(rawText);

        // Heading detection
        const pStyleMatch = blockXml.match(/<w:pStyle\s+w:val="([^"]+)"/);
        const styleVal = pStyleMatch ? pStyleMatch[1] : '';
        let headingLevel: DocxHeadingLevel | undefined;
        if (/Heading\s*1/i.test(styleVal) || styleVal === '1') headingLevel = 1;
        else if (/Heading\s*2/i.test(styleVal) || styleVal === '2') headingLevel = 2;
        else if (/Heading\s*3/i.test(styleVal) || styleVal === '3') headingLevel = 3;
        else if (/Heading\s*4/i.test(styleVal) || styleVal === '4') headingLevel = 4;
        else if (/Heading\s*5/i.test(styleVal) || styleVal === '5') headingLevel = 5;
        else if (/Heading\s*6/i.test(styleVal) || styleVal === '6') headingLevel = 6;

        // Image reference detection (<a:blip r:embed="rIdX"/>)
        const blipMatch = blockXml.match(/<a:blip\s+[^>]*r:embed="([^"]+)"/);
        if (blipMatch) {
          const rId = blipMatch[1];
          const mediaPath = mediaRelMap.get(rId);
          if (mediaPath && images.has(mediaPath)) {
            imageCount++;
            elements.push({
              type: 'image',
              image: images.get(mediaPath),
            });
          }
        }

        // Hyperlink detection
        const hyperlinkMatch = blockXml.match(/<w:hyperlink\s+[^>]*r:id="([^"]+)"/);
        let hrefUrl: string | undefined;
        if (hyperlinkMatch) {
          hrefUrl = hyperlinks.get(hyperlinkMatch[1]);
        }

        // List item detection
        const isListItem = blockXml.includes('<w:numPr>') || blockXml.includes('<w:ilvl');

        if (headingLevel) {
          headingCount++;
          elements.push({
            type: 'heading',
            text: rawText,
            headingLevel,
          });
        } else if (isListItem && rawText.length > 0) {
          listCounter++;
          elements.push({
            type: 'list_item',
            text: rawText,
            listBullet: '• ',
            listNumber: listCounter,
          });
        } else if (hrefUrl && rawText.length > 0) {
          elements.push({
            type: 'hyperlink',
            text: rawText,
            hyperlink: {
              text: rawText,
              targetUrl: hrefUrl,
            },
          });
        } else if (rawText.length > 0) {
          const isBold = blockXml.includes('<w:b/>') || blockXml.includes('<w:bCS/>');
          const isItalic = blockXml.includes('<w:i/>') || blockXml.includes('<w:iCS/>');
          const isUnderline = blockXml.includes('<w:u ');

          elements.push({
            type: 'paragraph',
            text: rawText,
            isBold,
            isItalic,
            isUnderline,
          });
        }
      }
    }

    return {
      elements,
      rawText: elements.map((e) => e.text || '').join('\n'),
      wordCount,
      paragraphCount,
      headingCount,
      tableCount,
      imageCount,
      images,
      hyperlinks,
    };
  }

  /**
   * Render Parsed DOCX elements into PDF using pdf-lib
   */
  private async generatePdfFromDocx(
    doc: DocxParsedDocument,
    opts: {
      pageSize: WordToPdfPageSize;
      orientation: WordToPdfOrientation;
      marginPt: number;
      preserveFormatting: boolean;
    }
  ): Promise<Buffer> {
    const pdfDoc = await PDFDocument.create();

    // Standard Fonts
    const fontHelvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontHelveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontHelveticaOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
    const fontTimes = await pdfDoc.embedFont(StandardFonts.TimesRoman);

    // Compute Page Dimensions
    const sizeKey: Exclude<WordToPdfPageSize, 'Auto'> = opts.pageSize === 'Auto' ? 'A4' : opts.pageSize;
    let [pageWidth, pageHeight] = PAGE_DIMENSIONS[sizeKey];

    if (opts.orientation === 'Landscape') {
      [pageWidth, pageHeight] = [pageHeight, pageWidth];
    }

    const margin = opts.marginPt;
    const printableWidth = pageWidth - margin * 2;

    let page = pdfDoc.addPage([pageWidth, pageHeight]);
    let currentY = pageHeight - margin;

    const addNewPage = () => {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      currentY = pageHeight - margin;
    };

    const ensureSpace = (requiredHeight: number) => {
      if (currentY - requiredHeight < margin) {
        addNewPage();
      }
    };

    // Render Title / Header Banner
    page.drawRectangle({
      x: margin,
      y: currentY - 4,
      width: printableWidth,
      height: 2,
      color: rgb(0.2, 0.4, 0.8),
    });
    currentY -= 15;

    for (const elem of doc.elements) {
      if (elem.type === 'heading' && elem.text) {
        const font = fontHelveticaBold;
        let fontSize = 18;
        let spacing = 20;

        if (elem.headingLevel === 2) fontSize = 15;
        else if (elem.headingLevel === 3) fontSize = 13;
        else if (elem.headingLevel && elem.headingLevel > 3) fontSize = 11;

        ensureSpace(spacing + fontSize);
        currentY -= spacing;

        const lines = this.wrapText(elem.text, font, fontSize, printableWidth);
        for (const line of lines) {
          ensureSpace(fontSize + 4);
          page.drawText(this.sanitizeUnicodeText(line), {
            x: margin,
            y: currentY,
            size: fontSize,
            font,
            color: rgb(0.1, 0.2, 0.5),
          });
          currentY -= fontSize + 4;
        }
        currentY -= 4;
      } else if (elem.type === 'paragraph' && elem.text) {
        const font = elem.isBold
          ? fontHelveticaBold
          : elem.isItalic
          ? fontHelveticaOblique
          : fontHelvetica;
        const fontSize = 10.5;
        const lineHeight = 14;

        const lines = this.wrapText(elem.text, font, fontSize, printableWidth);
        ensureSpace(lines.length * lineHeight + 6);

        for (const line of lines) {
          ensureSpace(lineHeight);
          page.drawText(this.sanitizeUnicodeText(line), {
            x: margin,
            y: currentY,
            size: fontSize,
            font,
            color: rgb(0.15, 0.15, 0.15),
          });
          currentY -= lineHeight;
        }
        currentY -= 6;
      } else if (elem.type === 'list_item' && elem.text) {
        const font = fontHelvetica;
        const fontSize = 10;
        const lineHeight = 13;
        const indent = 15;

        const bullet = elem.listBullet || '• ';
        const lines = this.wrapText(elem.text, font, fontSize, printableWidth - indent);
        ensureSpace(lines.length * lineHeight + 4);

        page.drawText(bullet, {
          x: margin,
          y: currentY,
          size: fontSize,
          font: fontHelveticaBold,
          color: rgb(0.2, 0.4, 0.8),
        });

        for (let i = 0; i < lines.length; i++) {
          ensureSpace(lineHeight);
          page.drawText(this.sanitizeUnicodeText(lines[i]), {
            x: margin + indent,
            y: currentY,
            size: fontSize,
            font,
            color: rgb(0.15, 0.15, 0.15),
          });
          currentY -= lineHeight;
        }
        currentY -= 4;
      } else if (elem.type === 'hyperlink' && elem.hyperlink) {
        const font = fontHelvetica;
        const fontSize = 10.5;
        const text = elem.hyperlink.text || elem.hyperlink.targetUrl;

        ensureSpace(18);

        page.drawText(this.sanitizeUnicodeText(text), {
          x: margin,
          y: currentY,
          size: fontSize,
          font,
          color: rgb(0.0, 0.33, 0.71),
        });

        // Draw Underline for Hyperlink
        const textWidth = font.widthOfTextAtSize(this.sanitizeUnicodeText(text), fontSize);
        page.drawLine({
          start: { x: margin, y: currentY - 2 },
          end: { x: margin + textWidth, y: currentY - 2 },
          thickness: 0.5,
          color: rgb(0.0, 0.33, 0.71),
        });

        currentY -= 18;
      } else if (elem.type === 'table' && elem.table) {
        const table = elem.table;
        if (table.rows.length === 0) continue;

        const colCount = Math.max(1, table.colCount);
        const cellWidth = printableWidth / colCount;
        const cellPadding = 5;
        const fontSize = 9;
        const rowHeight = 18;

        const requiredHeight = table.rows.length * rowHeight + 10;
        ensureSpace(Math.min(requiredHeight, pageHeight - margin * 2));

        for (let rIdx = 0; rIdx < table.rows.length; rIdx++) {
          const row = table.rows[rIdx];
          const isHeader = rIdx === 0;
          ensureSpace(rowHeight + 2);

          for (let cIdx = 0; cIdx < colCount; cIdx++) {
            const cellText = row[cIdx] || '';
            const x = margin + cIdx * cellWidth;
            const y = currentY - rowHeight;

            // Draw Cell Background Box
            page.drawRectangle({
              x,
              y,
              width: cellWidth,
              height: rowHeight,
              borderColor: rgb(0.7, 0.7, 0.7),
              borderWidth: 0.5,
              color: isHeader ? rgb(0.92, 0.94, 0.98) : rgb(1, 1, 1),
            });

            // Draw Cell Text
            const font = isHeader ? fontHelveticaBold : fontHelvetica;
            const sanitizedText = this.sanitizeUnicodeText(cellText).substring(0, Math.floor(cellWidth / 6));

            page.drawText(sanitizedText, {
              x: x + cellPadding,
              y: y + cellPadding,
              size: fontSize,
              font,
              color: isHeader ? rgb(0.1, 0.2, 0.5) : rgb(0.2, 0.2, 0.2),
            });
          }
          currentY -= rowHeight;
        }
        currentY -= 10;
      } else if (elem.type === 'image' && elem.image) {
        try {
          const img = elem.image;
          let pdfImage: any;

          if (img.mimeType === 'image/png') {
            pdfImage = await pdfDoc.embedPng(img.buffer);
          } else if (img.mimeType === 'image/jpeg') {
            pdfImage = await pdfDoc.embedJpg(img.buffer);
          } else {
            continue; // Skip unsupported image format inside PDF
          }

          const originalWidth = pdfImage.width;
          const originalHeight = pdfImage.height;

          // Scale image proportionally to fit inside printable area
          let drawWidth = originalWidth;
          let drawHeight = originalHeight;
          const maxHeight = 300;

          if (drawWidth > printableWidth) {
            const scale = printableWidth / drawWidth;
            drawWidth = printableWidth;
            drawHeight = drawHeight * scale;
          }

          if (drawHeight > maxHeight) {
            const scale = maxHeight / drawHeight;
            drawHeight = maxHeight;
            drawWidth = drawWidth * scale;
          }

          ensureSpace(drawHeight + 15);
          currentY -= drawHeight;

          page.drawImage(pdfImage, {
            x: margin + (printableWidth - drawWidth) / 2, // Centered
            y: currentY,
            width: drawWidth,
            height: drawHeight,
          });

          currentY -= 15;
        } catch {
          // Gracefully handle unparseable embedded image
        }
      }
    }

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  }

  /**
   * Clean XML tags from text strings
   */
  private cleanXmlText(xml: string): string {
    return xml
      .replace(/<w:tab\/>/g, '\t')
      .replace(/<w:br\/>/g, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .trim();
  }

  /**
   * Word count helper
   */
  private countWords(text: string): number {
    if (!text) return 0;
    return text.trim().split(/\s+/).filter(Boolean).length;
  }

  /**
   * Helper to wrap long paragraph lines within page boundaries
   */
  private wrapText(text: string, font: any, fontSize: number, maxWidth: number): string[] {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      const sanitized = this.sanitizeUnicodeText(candidate);
      let width = 0;
      try {
        width = font.widthOfTextAtSize(sanitized, fontSize);
      } catch {
        width = candidate.length * (fontSize * 0.5);
      }

      if (width <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }

    if (currentLine) lines.push(currentLine);
    return lines.length > 0 ? lines : [text];
  }

  /**
   * Sanitize Unicode text strings for standard PDF WinAnsi/Latin font compatibility
   */
  private sanitizeUnicodeText(text: string): string {
    if (!text) return '';
    return text
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u2026/g, '...')
      .replace(/[^\x00-\xFF]/g, '?');
  }
}

export const wordToPdfService = WordToPdfService.getInstance();
