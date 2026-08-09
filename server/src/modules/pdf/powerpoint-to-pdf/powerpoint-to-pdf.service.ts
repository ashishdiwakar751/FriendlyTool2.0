/**
 * PowerPoint (PPTX) to PDF Converter Tool - Service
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
import { IPowerPointToPdfService, IPowerPointToPdfRepository } from './powerpoint-to-pdf.interface.js';
import { powerpointToPdfRepository } from './powerpoint-to-pdf.repository.js';
import {
  PowerPointToPdfInputFile,
  PowerPointToPdfOptions,
  PowerPointToPdfResult,
  GeneratedPdfMetadata,
  DownloadInfo,
  PowerPointToPdfValidationResult,
  PowerPointToPdfPageSize,
  PowerPointToPdfOrientation,
  PptxParsedPresentation,
  PptxSlide,
  PptxSlideDimensions,
  PptxTextShape,
  PptxParagraph,
  PptxTextRun,
  PptxShape,
  PptxImage,
  PptxTable,
  PptxTableCell,
  PptxChart,
  PptxSmartArt,
  PptxHyperlink,
} from './powerpoint-to-pdf.types.js';

interface ZipEntry {
  fileName: string;
  isCompressed: boolean;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  data: Buffer;
}

export class PowerPointToPdfService implements IPowerPointToPdfService {
  private static instance: PowerPointToPdfService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly repository: IPowerPointToPdfRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IPowerPointToPdfRepository) {
    this.repository = repository || powerpointToPdfRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): PowerPointToPdfService {
    if (!PowerPointToPdfService.instance) {
      PowerPointToPdfService.instance = new PowerPointToPdfService();
    }
    return PowerPointToPdfService.instance;
  }

  /**
   * Validate input PPTX file and requested options
   */
  public async validateInputs(
    file: PowerPointToPdfInputFile,
    options: PowerPointToPdfOptions
  ): Promise<PowerPointToPdfValidationResult> {
    const errors: string[] = [];

    // 1. Validate file presence
    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No PowerPoint file provided for PDF conversion.');
      return { isValid: false, errors };
    }

    // 2. Validate maximum file size limit (100MB)
    const MAX_SIZE_BYTES = 100 * 1024 * 1024;
    const fileSize = file.size || file.buffer.length;
    if (fileSize > MAX_SIZE_BYTES) {
      errors.push(
        `File size exceeds maximum allowed limit of 100MB (actual: ${(fileSize / (1024 * 1024)).toFixed(2)}MB).`
      );
    }

    // 3. Reject unsupported legacy binary or other office formats (.ppt, .odp, .doc, .docx, .xls, .xlsx, .rtf)
    const filenameLower = (file.originalname || '').toLowerCase();
    if (filenameLower.endsWith('.ppt') && !filenameLower.endsWith('.pptx')) {
      errors.push(
        `Legacy binary PowerPoint format (.ppt) is not supported. Please convert your file to modern PowerPoint format (.pptx).`
      );
      return { isValid: false, errors };
    }

    if (
      filenameLower.endsWith('.odp') ||
      filenameLower.endsWith('.doc') ||
      filenameLower.endsWith('.docx') ||
      filenameLower.endsWith('.xls') ||
      filenameLower.endsWith('.xlsx') ||
      filenameLower.endsWith('.rtf')
    ) {
      errors.push(
        `Unsupported format "${file.originalname}". Only PowerPoint PPTX (.pptx) files are supported.`
      );
      return { isValid: false, errors };
    }

    // Check OLE compound file header (magic: D0 CF 11 E0) -> legacy .ppt or password protected package
    if (file.buffer.length >= 4 && file.buffer.readUInt32BE(0) === 0xd0cf11e0) {
      errors.push(
        `The presentation is in legacy binary .ppt format or is an encrypted OLE package. Only non-encrypted .pptx files are supported.`
      );
      return { isValid: false, errors };
    }

    // Check MIME type & extension
    const isPptxMime =
      file.mimetype ===
        'application/vnd.openxmlformats-officedocument.presentationml.presentation' ||
      filenameLower.endsWith('.pptx');

    if (!isPptxMime) {
      errors.push(
        `"${file.originalname}" is not a valid PPTX file (unsupported MIME: ${file.mimetype}).`
      );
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
      zipMap = this.unzipPptx(file.buffer);
    } catch (err: any) {
      errors.push(
        `Failed to parse PPTX package structure: ${err.message || 'Corrupted ZIP archive'}.`
      );
      return { isValid: false, errors };
    }

    // Check for required OpenXML parts
    const hasPresentationXml = zipMap.has('ppt/presentation.xml');
    const hasContentTypes = zipMap.has('[Content_Types].xml');

    if (!hasPresentationXml || !hasContentTypes) {
      errors.push(
        `"${file.originalname}" is corrupted or missing essential OpenXML components (ppt/presentation.xml).`
      );
      return { isValid: false, errors };
    }

    // 5. Reject Password-Protected / Encrypted Presentations
    if (
      zipMap.has('EncryptedPackage') ||
      zipMap.has('EncryptionInfo') ||
      zipMap.has('EncryptedData')
    ) {
      errors.push(
        `The presentation is password-protected or encrypted. Password-protected presentations cannot be converted.`
      );
      return { isValid: false, errors };
    }

    const presXmlEntry = zipMap.get('ppt/presentation.xml');
    const presXmlContent = presXmlEntry ? presXmlEntry.data.toString('utf8') : '';

    if (
      presXmlContent.includes('<p:modifyVerifier') ||
      presXmlContent.includes('<p:writeProtection') ||
      presXmlContent.includes('cryptAlgorithmClass') ||
      presXmlContent.includes('encryptedKey')
    ) {
      errors.push(
        `The presentation is password-protected or has write protection enabled. Protected presentations cannot be converted.`
      );
      return { isValid: false, errors };
    }

    // 6. Check for Malformed OpenXML & Slide Count Limit (max 1000 slides)
    if (!presXmlContent.includes('<p:presentation')) {
      errors.push(`"${file.originalname}" contains malformed OpenXML: missing <p:presentation> element.`);
      return { isValid: false, errors };
    }

    // Quick count of slide references in presentation.xml
    const slideIdMatches = presXmlContent.match(/<p:sldId\s+/g) || [];
    if (slideIdMatches.length > 1000) {
      errors.push(
        `Presentation exceeds maximum allowed slide count of 1000 (actual: ${slideIdMatches.length} slides).`
      );
      return { isValid: false, errors };
    }

    return {
      isValid: errors.length === 0,
      errors,
      normalizedPageSize: options.pageSize || 'Slide',
      normalizedOrientation: options.orientation || 'Landscape',
    };
  }

  /**
   * Main PowerPoint to PDF conversion method
   */
  public async convertPowerPointToPdf(
    file: Express.Multer.File | PowerPointToPdfInputFile,
    options: PowerPointToPdfOptions = {}
  ): Promise<PowerPointToPdfResult> {
    const startTime = Date.now();

    const inputFile: PowerPointToPdfInputFile = {
      originalname: file.originalname || 'presentation.pptx',
      buffer: file.buffer,
      mimetype:
        file.mimetype ||
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      size: file.size || file.buffer.length,
    };

    // 1. Run Input Validations
    const validation = await this.validateInputs(inputFile, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `PowerPoint validation failed: ${validation.errors.join(' ')}`
      );
    }

    // 2. Unzip PPTX Package
    const zipMap = this.unzipPptx(inputFile.buffer);

    // 3. Parse Presentation structure and slides
    const parsedPresentation = this.parsePptxPackage(zipMap);

    if (parsedPresentation.slideCount > 1000) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Presentation exceeds maximum allowed slide count of 1000 (actual: ${parsedPresentation.slideCount} slides).`
      );
    }

    // 4. Render Slides to PDF pages
    const pdfBuffer = await this.renderPresentationToPdf(parsedPresentation, options);

    const pageCount = (await PDFDocument.load(pdfBuffer)).getPageCount();
    const sha256 = calculateSha256(pdfBuffer);

    // Generate Safe Output Filename
    const originalStem = inputFile.originalname.replace(/\.[^/.]+$/, '');
    const safeStem = originalStem.replace(/[^a-zA-Z0-9_-]/g, '_');
    const pdfFilename = options.customFilename
      ? options.customFilename.endsWith('.pdf')
        ? options.customFilename
        : `${options.customFilename}.pdf`
      : `${safeStem || 'presentation'}_converted.pdf`;

    // 5. Save Output via Storage Engine
    const storageProvider = StorageFactory.getProvider();
    const storageResult = await storageProvider.saveFile(
      pdfBuffer,
      pdfFilename,
      'application/pdf'
    );

    // 6. Create Output File Record in Database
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

    // 7. Create ProcessingJob Record in Database
    const processingJob = await this.repository.createProcessingJob({
      jobId: crypto.randomUUID(),
      type: 'powerpoint-to-pdf',
      status: 'completed',
      inputFileId: fileRecord._id,
      outputFileId: fileRecord._id,
      userId: options.userId ? (options.userId as any) : undefined,
      metadata: {
        inputFormat: 'pptx',
        outputFormat: 'pdf',
        pageCount,
        slideCount: parsedPresentation.slideCount,
        shapeCount: parsedPresentation.totalShapes,
        textCount: parsedPresentation.totalTextShapes,
        imageCount: parsedPresentation.totalImages,
        tableCount: parsedPresentation.totalTables,
        chartCount: parsedPresentation.totalCharts,
        smartArtCount: parsedPresentation.totalSmartArts,
        processingTimeMs: Date.now() - startTime,
      },
    });

    // 8. Create History Record in Database
    await this.repository.createHistoryEntry({
      userId: options.userId ? (options.userId as any) : undefined,
      action: 'powerpoint-to-pdf',
      fileId: fileRecord._id,
      jobId: processingJob._id,
      ipAddress: options.ipAddress,
      userAgent: options.browser || options.device,
      details: {
        originalFilename: inputFile.originalname,
        outputFilename: pdfFilename,
        fileSize: pdfBuffer.length,
        pageCount,
        slideCount: parsedPresentation.slideCount,
      },
    });

    // 9. Generate Secure Download Token & URL via Download Engine
    const downloadToken = this.downloadService.generateToken(fileIdStr, 3600);
    const downloadUrl = `/api/v1/download/token/${downloadToken}`;

    const pdfMetadata: GeneratedPdfMetadata = {
      filename: pdfFilename,
      originalFilename: inputFile.originalname,
      fileSize: pdfBuffer.length,
      mimeType: 'application/pdf',
      sha256,
      pageCount,
      slideCount: parsedPresentation.slideCount,
      shapeCount: parsedPresentation.totalShapes,
      textCount: parsedPresentation.totalTextShapes,
      imageCount: parsedPresentation.totalImages,
      tableCount: parsedPresentation.totalTables,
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
   * Pure JS PKZip parser for uncompressing PPTX package
   */
  private unzipPptx(buffer: Buffer): Map<string, ZipEntry> {
    const entries = new Map<string, ZipEntry>();
    let offset = 0;

    while (offset < buffer.length - 30) {
      const sig = buffer.readUInt32LE(offset);
      if (sig !== 0x04034b50) {
        break; // End of local headers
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
      // Handle data descriptor if bit 3 of flags is set and size was 0
      if ((flags & 0x0008) !== 0 && compressedSize === 0) {
        const descIdx = buffer.indexOf(Buffer.from([0x50, 0x4b, 0x07, 0x08]), dataStart);
        if (descIdx !== -1) {
          offset = descIdx + 16;
        } else {
          offset += 16;
        }
      }
    }

    return entries;
  }

  /**
   * Parse PPTX presentation XML structure, slides, layout dimensions, elements
   */
  private parsePptxPackage(zipMap: Map<string, ZipEntry>): PptxParsedPresentation {
    const presXml = zipMap.get('ppt/presentation.xml')?.data.toString('utf8') || '';
    const presRelsXml = zipMap.get('ppt/_rels/presentation.xml.rels')?.data.toString('utf8') || '';

    // 1. Parse Presentation Slide Dimensions (EMU to Pt)
    // 1 Pt = 12700 EMUs
    let slideWidthPt = 960; // Default 16:9 widescreen: 12192000 EMU -> 960 pt
    let slideHeightPt = 540; // 6858000 EMU -> 540 pt
    let widthEmu = 12192000;
    let heightEmu = 6858000;

    const sldSzMatch = presXml.match(/<p:sldSz\s+[^>]*cx="(\d+)"\s+cy="(\d+)"/i) ||
      presXml.match(/<p:sldSz\s+[^>]*cy="(\d+)"\s+cx="(\d+)"/i);

    if (sldSzMatch) {
      widthEmu = parseInt(sldSzMatch[1], 10);
      heightEmu = parseInt(sldSzMatch[2], 10);
      if (widthEmu > 0 && heightEmu > 0) {
        slideWidthPt = widthEmu / 12700;
        slideHeightPt = heightEmu / 12700;
      }
    }

    const slideDimensions: PptxSlideDimensions = {
      widthPt: slideWidthPt,
      heightPt: slideHeightPt,
      widthEmu,
      heightEmu,
    };

    // 2. Parse Presentation Relationships (rId -> slide filename)
    const relsMap = new Map<string, string>();
    const relMatches = presRelsXml.matchAll(/<Relationship\s+[^>]*Id="([^"]+)"\s+[^>]*Target="([^"]+)"/gi);
    for (const match of relMatches) {
      const id = match[1];
      let target = match[2];
      if (!target.startsWith('ppt/') && !target.startsWith('/')) {
        target = `ppt/${target}`;
      }
      relsMap.set(id, target);
    }

    // 3. Parse Slide Order from presentation.xml (<p:sldIdLst>)
    const slideIdMatches = presXml.matchAll(/<p:sldId\s+[^>]*r:id="([^"]+)"/gi);
    const slidePaths: string[] = [];

    for (const match of slideIdMatches) {
      const rId = match[1];
      const path = relsMap.get(rId);
      if (path && zipMap.has(path)) {
        slidePaths.push(path);
      }
    }

    // Fallback if sldIdLst was not found or failed: scan zip keys for ppt/slides/slide*.xml
    if (slidePaths.length === 0) {
      const keys = Array.from(zipMap.keys()).filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k));
      keys.sort((a, b) => {
        const numA = parseInt((a.match(/\d+/) || ['0'])[0], 10);
        const numB = parseInt((b.match(/\d+/) || ['0'])[0], 10);
        return numA - numB;
      });
      slidePaths.push(...keys);
    }

    const slides: PptxSlide[] = [];
    let totalTextShapes = 0;
    let totalShapes = 0;
    let totalImages = 0;
    let totalTables = 0;
    let totalCharts = 0;
    let totalSmartArts = 0;
    const rawTextParts: string[] = [];

    // 4. Parse Each Slide
    slidePaths.forEach((slidePath, index) => {
      const slideEntry = zipMap.get(slidePath);
      if (!slideEntry) return;

      const slideXml = slideEntry.data.toString('utf8');

      // Slide relationships path (e.g. ppt/slides/_rels/slide1.xml.rels)
      const pathParts = slidePath.split('/');
      const slideFileName = pathParts[pathParts.length - 1];
      const slideRelsPath = `ppt/slides/_rels/${slideFileName}.rels`;
      const slideRelsEntry = zipMap.get(slideRelsPath);
      const slideRelsXml = slideRelsEntry ? slideRelsEntry.data.toString('utf8') : '';

      const slideRels = new Map<string, string>();
      if (slideRelsXml) {
        const matches = slideRelsXml.matchAll(
          /<Relationship\s+[^>]*Id="([^"]+)"\s+[^>]*Target="([^"]+)"/gi
        );
        for (const m of matches) {
          let target = m[2];
          if (target.startsWith('../')) {
            target = `ppt/${target.substring(3)}`;
          } else if (!target.startsWith('ppt/')) {
            target = `ppt/slides/${target}`;
          }
          slideRels.set(m[1], target);
        }
      }

      const slideObj: PptxSlide = {
        slideIndex: index + 1,
        slideName: `Slide ${index + 1}`,
        dimensions: slideDimensions,
        textShapes: [],
        shapes: [],
        images: [],
        tables: [],
        charts: [],
        smartArts: [],
        hyperlinks: [],
      };

      // Extract Shapes and Text Shapes
      const shapeMatches = slideXml.matchAll(/<p:sp>([\s\S]*?)<\/p:sp>/gi);
      for (const spMatch of shapeMatches) {
        const spXml = spMatch[1];
        totalShapes++;

        const transform = this.parseXfrm(spXml);
        const textShape = this.parseTextShape(spXml, transform, slideDimensions);

        if (textShape && textShape.paragraphs.length > 0) {
          slideObj.textShapes.push(textShape);
          totalTextShapes++;

          // Collect raw text
          for (const p of textShape.paragraphs) {
            const pText = p.runs.map((r) => r.text).join('');
            if (pText) rawTextParts.push(pText);
            for (const r of p.runs) {
              if (r.hyperlink) {
                slideObj.hyperlinks.push(r.hyperlink);
              }
            }
          }

          if (!slideObj.title && textShape.paragraphs.length > 0) {
            const candidateTitle = textShape.paragraphs[0].runs.map((r) => r.text).join('').trim();
            if (candidateTitle.length > 0 && candidateTitle.length < 100) {
              slideObj.title = candidateTitle;
            }
          }
        } else {
          slideObj.shapes.push({
            type: 'rectangle',
            xPt: transform.xPt,
            yPt: transform.yPt,
            widthPt: transform.widthPt,
            heightPt: transform.heightPt,
            fillColorHex: this.parseFillColor(spXml),
          });
        }
      }

      // Extract Images (<p:pic>)
      const picMatches = slideXml.matchAll(/<p:pic>([\s\S]*?)<\/p:pic>/gi);
      for (const picMatch of picMatches) {
        const picXml = picMatch[1];
        const blipMatch = picXml.match(/<a:blip\s+[^>]*r:embed="([^"]+)"/i);
        if (blipMatch) {
          const rId = blipMatch[1];
          const imgPath = slideRels.get(rId);
          if (imgPath && zipMap.has(imgPath)) {
            const imgEntry = zipMap.get(imgPath)!;
            const transform = this.parseXfrm(picXml);
            const mimeType = this.getMimeFromFilename(imgPath);

            slideObj.images.push({
              buffer: imgEntry.data,
              mimeType,
              fileName: imgPath.split('/').pop() || 'image.png',
              xPt: transform.xPt,
              yPt: transform.yPt,
              widthPt: transform.widthPt,
              heightPt: transform.heightPt,
            });
            totalImages++;
          }
        }
      }

      // Extract Tables (<a:tbl>)
      const tblMatches = slideXml.matchAll(/<a:tbl>([\s\S]*?)<\/a:tbl>/gi);
      for (const tblMatch of tblMatches) {
        const tblXml = tblMatch[1];
        const table = this.parseTable(tblXml, slideDimensions);
        if (table && table.rows.length > 0) {
          slideObj.tables.push(table);
          totalTables++;
        }
      }

      // Extract Graphic Frames (Charts / SmartArt)
      const graphicFrameMatches = slideXml.matchAll(/<p:graphicFrame>([\s\S]*?)<\/p:graphicFrame>/gi);
      for (const gfMatch of graphicFrameMatches) {
        const gfXml = gfMatch[1];
        const transform = this.parseXfrm(gfXml);

        // Chart reference
        const chartMatch = gfXml.match(/<c:chart\s+[^>]*r:id="([^"]+)"/i);
        if (chartMatch) {
          const rId = chartMatch[1];
          const chartPath = slideRels.get(rId);
          let chartTitle = 'Chart';
          if (chartPath && zipMap.has(chartPath)) {
            const chartXml = zipMap.get(chartPath)!.data.toString('utf8');
            const titleMatch = chartXml.match(/<c:title>[\s\S]*?<a:t>([^<]+)<\/a:t>/i);
            if (titleMatch) chartTitle = titleMatch[1];
          }

          slideObj.charts.push({
            title: chartTitle,
            xPt: transform.xPt,
            yPt: transform.yPt,
            widthPt: transform.widthPt || 300,
            heightPt: transform.heightPt || 200,
            dataSummary: `Chart: ${chartTitle}`,
          });
          totalCharts++;
        }

        // SmartArt / Diagram reference
        const dgmMatch = gfXml.match(/<dgm:relIds\s+[^>]*r:dm="([^"]+)"/i) ||
          gfXml.match(/relIds\s+[^>]*r:dm="([^"]+)"/i);

        if (dgmMatch) {
          const rId = dgmMatch[1];
          const dgmPath = slideRels.get(rId);
          const nodes: string[] = [];

          if (dgmPath && zipMap.has(dgmPath)) {
            const dgmXml = zipMap.get(dgmPath)!.data.toString('utf8');
            const tMatches = dgmXml.matchAll(/<a:t>([^<]+)<\/a:t>/gi);
            for (const tm of tMatches) {
              if (tm[1].trim()) nodes.push(tm[1].trim());
            }
          }

          slideObj.smartArts.push({
            title: nodes[0] || 'SmartArt Diagram',
            nodes,
            xPt: transform.xPt,
            yPt: transform.yPt,
            widthPt: transform.widthPt || 300,
            heightPt: transform.heightPt || 200,
          });
          totalSmartArts++;
        }
      }

      slides.push(slideObj);
    });

    return {
      slides,
      slideCount: slides.length,
      slideDimensions,
      rawText: rawTextParts.join('\n'),
      totalTextShapes,
      totalShapes,
      totalImages,
      totalTables,
      totalCharts,
      totalSmartArts,
    };
  }

  /**
   * Helper to parse OpenXML position transformation (<a:xfrm>)
   */
  private parseXfrm(xml: string): { xPt: number; yPt: number; widthPt: number; heightPt: number } {
    let xEmu = 0;
    let yEmu = 0;
    let cxEmu = 200 * 12700; // Default 200 pt
    let cyEmu = 100 * 12700; // Default 100 pt

    const offMatch = xml.match(/<a:off\s+[^>]*x="(\d+)"\s+y="(\d+)"/i) ||
      xml.match(/<a:off\s+[^>]*y="(\d+)"\s+x="(\d+)"/i);
    if (offMatch) {
      xEmu = parseInt(offMatch[1], 10);
      yEmu = parseInt(offMatch[2], 10);
    }

    const extMatch = xml.match(/<a:ext\s+[^>]*cx="(\d+)"\s+cy="(\d+)"/i) ||
      xml.match(/<a:ext\s+[^>]*cy="(\d+)"\s+cx="(\d+)"/i);
    if (extMatch) {
      cxEmu = parseInt(extMatch[1], 10);
      cyEmu = parseInt(extMatch[2], 10);
    }

    return {
      xPt: xEmu / 12700,
      yPt: yEmu / 12700,
      widthPt: cxEmu / 12700,
      heightPt: cyEmu / 12700,
    };
  }

  /**
   * Helper to parse Text Shape XML (<p:txBody> or <a:txBody>)
   */
  private parseTextShape(
    spXml: string,
    transform: { xPt: number; yPt: number; widthPt: number; heightPt: number },
    slideDim: PptxSlideDimensions
  ): PptxTextShape | null {
    const txBodyMatch = spXml.match(/<p:txBody>([\s\S]*?)<\/p:txBody>/i) ||
      spXml.match(/<a:txBody>([\s\S]*?)<\/a:txBody>/i);

    if (!txBodyMatch) return null;

    const txXml = txBodyMatch[1];
    const pMatches = txXml.matchAll(/<a:p>([\s\S]*?)<\/a:p>/gi);
    const paragraphs: PptxParagraph[] = [];

    for (const pMatch of pMatches) {
      const pXml = pMatch[1];

      let align: 'left' | 'center' | 'right' | 'justify' = 'left';
      const algnMatch = pXml.match(/algn="([^"]+)"/i);
      if (algnMatch) {
        const val = algnMatch[1].toLowerCase();
        if (val === 'ctr' || val === 'center') align = 'center';
        else if (val === 'r' || val === 'right') align = 'right';
        else if (val === 'just' || val === 'justify') align = 'justify';
      }

      const bullet = pXml.includes('<a:buChar') || pXml.includes('<a:buAutoNum');

      const runs: PptxTextRun[] = [];
      const rMatches = pXml.matchAll(/<a:r>([\s\S]*?)<\/a:r>/gi);

      for (const rMatch of rMatches) {
        const rXml = rMatch[1];
        const tMatch = rXml.match(/<a:t>([^<]*)<\/a:t>/i);
        if (tMatch) {
          const text = tMatch[1];

          let isBold = rXml.includes('b="1"') || rXml.includes('b="true"');
          let isItalic = rXml.includes('i="1"') || rXml.includes('i="true"');
          let isUnderline = rXml.includes('u="sng"') || rXml.includes('u="1"');

          let fontSizePt = 14;
          const szMatch = rXml.match(/sz="(\d+)"/i);
          if (szMatch) {
            fontSizePt = parseInt(szMatch[1], 10) / 100;
          }

          let colorHex: string | undefined;
          const colorMatch = rXml.match(/<a:srgbClr\s+val="([A-Fa-f0-9]{6})"/i);
          if (colorMatch) {
            colorHex = `#${colorMatch[1]}`;
          }

          runs.push({
            text,
            isBold,
            isItalic,
            isUnderline,
            fontSizePt,
            colorHex,
          });
        }
      }

      if (runs.length > 0) {
        paragraphs.push({
          runs,
          align,
          bullet,
        });
      }
    }

    if (paragraphs.length === 0) return null;

    return {
      paragraphs,
      xPt: transform.xPt,
      yPt: transform.yPt,
      widthPt: transform.widthPt,
      heightPt: transform.heightPt,
      backgroundColorHex: this.parseFillColor(spXml),
    };
  }

  /**
   * Helper to parse Table XML (<a:tbl>)
   */
  private parseTable(tblXml: string, slideDim: PptxSlideDimensions): PptxTable | null {
    const trMatches = tblXml.matchAll(/<a:tr[^>]*>([\s\S]*?)<\/a:tr>/gi);
    const rows: PptxTableCell[][] = [];
    let maxCols = 0;

    for (const trMatch of trMatches) {
      const trXml = trMatch[1];
      const tcMatches = trXml.matchAll(/<a:tc[^>]*>([\s\S]*?)<\/a:tc>/gi);
      const rowCells: PptxTableCell[] = [];

      for (const tcMatch of tcMatches) {
        const tcXml = tcMatch[1];
        const tMatches = tcXml.matchAll(/<a:t>([^<]*)<\/a:t>/gi);
        const cellTextParts: string[] = [];
        for (const tm of tMatches) {
          if (tm[1]) cellTextParts.push(tm[1]);
        }

        rowCells.push({
          text: cellTextParts.join(' ').trim(),
          isBold: tcXml.includes('b="1"'),
          fontSizePt: 12,
        });
      }

      if (rowCells.length > maxCols) maxCols = rowCells.length;
      if (rowCells.length > 0) rows.push(rowCells);
    }

    if (rows.length === 0) return null;

    return {
      rows,
      xPt: 50,
      yPt: 150,
      widthPt: slideDim.widthPt - 100,
      heightPt: 200,
      colCount: maxCols,
      rowCount: rows.length,
    };
  }

  /**
   * Parse shape fill color
   */
  private parseFillColor(xml: string): string | undefined {
    const match = xml.match(/<a:solidFill>[\s\S]*?<a:srgbClr\s+val="([A-Fa-f0-9]{6})"/i);
    return match ? `#${match[1]}` : undefined;
  }

  /**
   * Map image path to MIME type
   */
  private getMimeFromFilename(filename: string): string {
    const ext = filename.split('.').pop()?.toLowerCase() || '';
    if (ext === 'png') return 'image/png';
    if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
    if (ext === 'gif') return 'image/gif';
    if (ext === 'webp') return 'image/webp';
    return 'image/png';
  }

  /**
   * Convert RGB hex string to pdf-lib rgb color
   */
  private hexToRgb(hex?: string) {
    if (!hex || !/^#[0-9A-Fa-f]{6}$/.test(hex)) {
      return rgb(0.1, 0.1, 0.1);
    }
    const r = parseInt(hex.substring(1, 3), 16) / 255;
    const g = parseInt(hex.substring(3, 5), 16) / 255;
    const b = parseInt(hex.substring(5, 7), 16) / 255;
    return rgb(r, g, b);
  }

  /**
   * Render Parsed Presentation to PDF document
   * Each slide becomes exactly 1 PDF page.
   */
  private async renderPresentationToPdf(
    presentation: PptxParsedPresentation,
    options: PowerPointToPdfOptions
  ): Promise<Buffer> {
    const pdfDoc = await PDFDocument.create();

    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
    const fontBoldItalic = await pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique);

    const slideDim = presentation.slideDimensions;
    const defaultPageWidth = slideDim.widthPt || 960;
    const defaultPageHeight = slideDim.heightPt || 540;

    for (const slide of presentation.slides) {
      const page = pdfDoc.addPage([defaultPageWidth, defaultPageHeight]);
      const { width: pageW, height: pageH } = page.getSize();

      // 1. Draw Clean Slide Background
      page.drawRectangle({
        x: 0,
        y: 0,
        width: pageW,
        height: pageH,
        color: rgb(0.98, 0.98, 0.99),
      });

      // Draw subtle slide border
      page.drawRectangle({
        x: 2,
        y: 2,
        width: pageW - 4,
        height: pageH - 4,
        borderColor: rgb(0.85, 0.87, 0.9),
        borderWidth: 1,
      });

      // 2. Render Background Shapes & Rectangles
      for (const shape of slide.shapes) {
        const yPdf = pageH - shape.yPt - shape.heightPt;
        if (shape.fillColorHex) {
          page.drawRectangle({
            x: shape.xPt,
            y: Math.max(0, yPdf),
            width: shape.widthPt,
            height: shape.heightPt,
            color: this.hexToRgb(shape.fillColorHex),
          });
        }
      }

      // 3. Render Images
      for (const img of slide.images) {
        try {
          let embeddedImg;
          if (img.mimeType === 'image/png') {
            embeddedImg = await pdfDoc.embedPng(img.buffer);
          } else if (img.mimeType === 'image/jpeg') {
            embeddedImg = await pdfDoc.embedJpg(img.buffer);
          } else {
            // Fallback try PNG then JPG
            try {
              embeddedImg = await pdfDoc.embedPng(img.buffer);
            } catch {
              embeddedImg = await pdfDoc.embedJpg(img.buffer);
            }
          }

          if (embeddedImg) {
            const yPdf = pageH - img.yPt - img.heightPt;
            page.drawImage(embeddedImg, {
              x: img.xPt,
              y: Math.max(0, yPdf),
              width: img.widthPt,
              height: img.heightPt,
            });
          }
        } catch {
          // Gracefully handle image embedding failures
        }
      }

      // 4. Render Text Shapes & Paragraphs
      for (const tShape of slide.textShapes) {
        let currentY = pageH - tShape.yPt - 16;

        if (tShape.backgroundColorHex) {
          const shapeYPdf = pageH - tShape.yPt - tShape.heightPt;
          page.drawRectangle({
            x: tShape.xPt,
            y: Math.max(0, shapeYPdf),
            width: tShape.widthPt,
            height: tShape.heightPt,
            color: this.hexToRgb(tShape.backgroundColorHex),
          });
        }

        for (const para of tShape.paragraphs) {
          if (currentY < 20) break;

          let currentX = tShape.xPt;

          if (para.bullet) {
            page.drawText('• ', {
              x: currentX,
              y: currentY,
              size: 14,
              font: fontBold,
              color: rgb(0.2, 0.2, 0.2),
            });
            currentX += 14;
          }

          for (const run of para.runs) {
            if (!run.text) continue;

            const font = run.isBold && run.isItalic
              ? fontBoldItalic
              : run.isBold
              ? fontBold
              : run.isItalic
              ? fontItalic
              : fontRegular;

            const fontSize = Math.min(Math.max(run.fontSizePt || 14, 8), 48);
            const color = this.hexToRgb(run.colorHex);

            // Clean unicode / non-latin characters safe for standard WinAnsi font
            const safeText = run.text.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, ' ');

            try {
              page.drawText(safeText, {
                x: currentX,
                y: currentY,
                size: fontSize,
                font,
                color,
              });

              const textWidth = font.widthOfTextAtSize(safeText, fontSize);
              currentX += textWidth;

              if (run.isUnderline) {
                page.drawLine({
                  start: { x: currentX - textWidth, y: currentY - 2 },
                  end: { x: currentX, y: currentY - 2 },
                  thickness: 1,
                  color,
                });
              }
            } catch {
              // Ignore glyph rendering errors for unsupported glyphs
            }
          }

          currentY -= (para.runs[0]?.fontSizePt || 14) * 1.35;
        }
      }

      // 5. Render Tables
      for (const table of slide.tables) {
        const startX = table.xPt;
        let tableY = pageH - table.yPt - 30;
        const colWidth = table.widthPt / Math.max(table.colCount, 1);

        for (let rIdx = 0; rIdx < table.rows.length; rIdx++) {
          const row = table.rows[rIdx];
          const isHeader = rIdx === 0;

          for (let cIdx = 0; cIdx < row.length; cIdx++) {
            const cell = row[cIdx];
            const cellX = startX + cIdx * colWidth;

            page.drawRectangle({
              x: cellX,
              y: tableY - 18,
              width: colWidth,
              height: 24,
              color: isHeader ? rgb(0.9, 0.93, 0.98) : rgb(1, 1, 1),
              borderColor: rgb(0.75, 0.78, 0.82),
              borderWidth: 1,
            });

            const safeCellText = (cell.text || '').replace(/[^\x20-\x7E]/g, ' ').substring(0, 40);
            page.drawText(safeCellText, {
              x: cellX + 6,
              y: tableY - 10,
              size: 10,
              font: isHeader ? fontBold : fontRegular,
              color: rgb(0.1, 0.1, 0.1),
            });
          }
          tableY -= 26;
        }
      }

      // 6. Render Charts & SmartArt Diagrams Summary
      for (const chart of slide.charts) {
        const chartY = pageH - chart.yPt - chart.heightPt;
        page.drawRectangle({
          x: chart.xPt,
          y: Math.max(10, chartY),
          width: chart.widthPt,
          height: chart.heightPt,
          color: rgb(0.95, 0.97, 1.0),
          borderColor: rgb(0.3, 0.5, 0.8),
          borderWidth: 1.5,
        });

        page.drawText(`📊 ${chart.title || 'Chart'}`, {
          x: chart.xPt + 12,
          y: Math.max(10, chartY) + chart.heightPt - 24,
          size: 12,
          font: fontBold,
          color: rgb(0.1, 0.25, 0.5),
        });
      }

      for (const sa of slide.smartArts) {
        const saY = pageH - sa.yPt - sa.heightPt;
        page.drawRectangle({
          x: sa.xPt,
          y: Math.max(10, saY),
          width: sa.widthPt,
          height: sa.heightPt,
          color: rgb(0.97, 0.95, 1.0),
          borderColor: rgb(0.6, 0.3, 0.8),
          borderWidth: 1.5,
        });

        page.drawText(`💡 SmartArt: ${sa.title}`, {
          x: sa.xPt + 12,
          y: Math.max(10, saY) + sa.heightPt - 24,
          size: 12,
          font: fontBold,
          color: rgb(0.4, 0.1, 0.5),
        });
      }

      // 7. Footer - Slide Number
      page.drawText(`${slide.slideIndex} / ${presentation.slideCount}`, {
        x: pageW - 60,
        y: 12,
        size: 10,
        font: fontRegular,
        color: rgb(0.5, 0.5, 0.5),
      });
    }

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  }
}

export const powerpointToPdfService = PowerPointToPdfService.getInstance();
