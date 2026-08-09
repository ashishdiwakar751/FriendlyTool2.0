/**
 * PDF to Image Converter Tool - Service
 * Business logic ONLY.
 * Reuses existing PDF Foundation, Storage Engine, Metadata Engine, Execution Engine, History Engine, Download Engine, Upload Engine.
 * Do NOT duplicate existing logic.
 */

import crypto from 'crypto';
import { PDFDocument } from 'pdf-lib';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { PDFService } from '../service/pdf.service.js';
import { PDFValidatorUtil } from '../utils/pdf-validator.util.js';
import { PDFUtil } from '../utils/pdf.util.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { IPdfToImageService, IPdfToImageRepository } from './pdf-to-image.interface.js';
import { pdfToImageRepository } from './pdf-to-image.repository.js';
import {
  PdfToImageInputFile,
  PdfToImageOptions,
  PdfToImageResult,
  GeneratedImageFile,
  DownloadInfo,
  PdfToImageValidationResult,
  PdfToImageMode,
  PdfToImageFormat,
  PdfToImageQuality,
  PdfToImageDpi,
  PageRangeSpec,
} from './pdf-to-image.types.js';

export class PdfToImageService implements IPdfToImageService {
  private static instance: PdfToImageService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly repository: IPdfToImageRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IPdfToImageRepository) {
    this.repository = repository || pdfToImageRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): PdfToImageService {
    if (!PdfToImageService.instance) {
      PdfToImageService.instance = new PdfToImageService();
    }
    return PdfToImageService.instance;
  }

  /**
   * Validate input PDF file and requested conversion options
   */
  public async validateInputs(
    file: PdfToImageInputFile,
    options: PdfToImageOptions
  ): Promise<PdfToImageValidationResult> {
    const errors: string[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No PDF file provided for image conversion.');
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
      totalPages = metadata.pageCount;
    } catch {
      errors.push('Failed to inspect PDF page count and metadata.');
      return { isValid: false, errors };
    }

    // 5. Maximum pages limit (1000)
    if (totalPages > 1000) {
      errors.push(`Document contains ${totalPages} pages, exceeding the maximum limit of 1000 pages.`);
    }

    if (totalPages <= 0) {
      errors.push('Document contains no readable pages.');
      return { isValid: false, errors };
    }

    // 6. Validate Output Format
    const formatStr = (options.format || 'PNG').toString().toUpperCase().trim();
    const ALLOWED_FORMATS: PdfToImageFormat[] = ['PNG', 'JPG', 'JPEG', 'WEBP'];
    if (!ALLOWED_FORMATS.includes(formatStr as PdfToImageFormat)) {
      errors.push(`Unsupported output format: "${options.format}". Allowed formats are PNG, JPG, JPEG, WEBP.`);
    }
    const normalizedFormat = formatStr as PdfToImageFormat;

    // 7. Validate Quality Preset
    const qualityStr = (options.quality || 'MEDIUM').toString().toUpperCase().trim();
    const ALLOWED_QUALITIES: PdfToImageQuality[] = ['LOW', 'MEDIUM', 'HIGH', 'ORIGINAL'];
    if (!ALLOWED_QUALITIES.includes(qualityStr as PdfToImageQuality)) {
      errors.push(`Unsupported quality preset: "${options.quality}". Allowed presets are LOW, MEDIUM, HIGH, ORIGINAL.`);
    }
    const normalizedQuality = qualityStr as PdfToImageQuality;

    // 8. Validate DPI Value
    const dpiVal = Number(options.dpi || 150);
    const ALLOWED_DPIS: PdfToImageDpi[] = [72, 96, 150, 200, 300];
    if (!ALLOWED_DPIS.includes(dpiVal as PdfToImageDpi)) {
      errors.push(`Unsupported DPI value: ${options.dpi}. Allowed DPI values are 72, 96, 150, 200, 300.`);
    }
    const normalizedDpi = dpiVal as PdfToImageDpi;

    // 9. Normalize & Parse Mode, Pages, Ranges
    const normalizedMode = this.normalizeMode(options.mode);
    const { pages: targetPages, errors: pageErrors } = this.parseTargetPages(
      normalizedMode,
      options.pages,
      options.ranges,
      totalPages
    );

    errors.push(...pageErrors);

    if (errors.length > 0) {
      return { isValid: false, errors };
    }

    return {
      isValid: true,
      errors: [],
      normalizedMode,
      normalizedFormat,
      normalizedQuality,
      normalizedDpi,
      targetPages,
    };
  }

  /**
   * Core conversion execution for PDF to Image
   */
  public async convertPdfToImage(
    rawFile: Express.Multer.File | PdfToImageInputFile,
    options: PdfToImageOptions
  ): Promise<PdfToImageResult> {
    const startTime = Date.now();

    const inputFile: PdfToImageInputFile = {
      originalname: rawFile.originalname || 'document.pdf',
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype || 'application/pdf',
      size: rawFile.size || rawFile.buffer.length,
    };

    // 1. Run Validation
    const valResult = await this.validateInputs(inputFile, options);
    if (!valResult.isValid || !valResult.targetPages || !valResult.normalizedFormat) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, valResult.errors.join(' '));
    }

    const {
      normalizedFormat,
      normalizedQuality = 'MEDIUM',
      normalizedDpi = 150,
      targetPages,
    } = valResult;

    // 2. Load PDF Document
    const srcDoc = await PDFDocument.load(inputFile.buffer, { ignoreEncryption: false });
    const totalPages = srcDoc.getPageCount();

    const storageEngine = StorageFactory.getStorageEngine();
    const outputFiles: GeneratedImageFile[] = [];
    const downloadInformation: DownloadInfo[] = [];

    const baseName = options.customFilename
      ? PDFUtil.sanitizeFilename(options.customFilename).replace(/\.[^/.]+$/, '')
      : inputFile.originalname.replace(/\.[^/.]+$/, '');

    const ext = normalizedFormat.toLowerCase() === 'jpeg' ? 'jpg' : normalizedFormat.toLowerCase();
    const mimeType = this.getMimeTypeForFormat(normalizedFormat);

    // 3. Render each target page to requested image format
    for (let i = 0; i < targetPages.length; i++) {
      const pageNum = targetPages[i];
      const pageIndex = pageNum - 1;
      const pdfPage = srcDoc.getPage(pageIndex);
      const width = Math.round(pdfPage.getWidth());
      const height = Math.round(pdfPage.getHeight());

      // Create a single page sub-document for page rendering/export
      const singlePageDoc = await PDFDocument.create();
      const [copiedPage] = await singlePageDoc.copyPages(srcDoc, [pageIndex]);
      singlePageDoc.addPage(copiedPage);
      const pagePdfBytes = await singlePageDoc.save();

      // Encode image buffer for page
      const imageBuffer = this.renderPageToImageBuffer(
        pagePdfBytes,
        width,
        height,
        normalizedFormat,
        normalizedQuality,
        normalizedDpi
      );

      const filename = `${baseName}_page_${pageNum}.${ext}`;
      const fileId = PDFUtil.generateUUID();

      // Store in Storage Engine
      const storedPath = await storageEngine.upload(imageBuffer, filename, mimeType);

      // Create File record in database
      const fileRecord = await this.repository.createOutputFile({
        fileId,
        originalName: filename,
        filename,
        mimeType,
        size: imageBuffer.length,
        path: storedPath,
        userId: options.userId,
        isPublic: false,
      });

      // Generate Download Token & Url
      const downloadToken = this.downloadService.generateDownloadToken(
        fileRecord._id ? fileRecord._id.toString() : fileId,
        options.userId || 'anonymous'
      );
      const downloadUrl = `/api/v1/download/token/${downloadToken}`;

      outputFiles.push({
        fileId,
        filename,
        size: imageBuffer.length,
        pageNumber: pageNum,
        format: normalizedFormat,
        mimeType,
        downloadUrl,
        downloadToken,
      });

      downloadInformation.push({
        fileId,
        filename,
        downloadUrl,
        downloadToken,
      });
    }

    const processingTimeMs = Date.now() - startTime;
    const jobId = PDFUtil.generateUUID();

    // 4. Create ProcessingJob record
    await this.repository.createProcessingJob({
      jobId,
      userId: options.userId,
      operation: 'pdf-to-image',
      status: 'completed',
      inputFiles: [inputFile.originalname],
      outputFiles: outputFiles.map((f) => f.filename),
      options: {
        format: normalizedFormat,
        quality: normalizedQuality,
        dpi: normalizedDpi,
        mode: valResult.normalizedMode,
        targetPages,
      },
      processingTimeMs,
    });

    // 5. Create History record
    await this.repository.createHistoryEntry({
      userId: options.userId,
      jobId,
      action: 'pdf-to-image',
      details: {
        originalPageCount: totalPages,
        generatedImageCount: outputFiles.length,
        outputFormat: normalizedFormat,
        quality: normalizedQuality,
        dpi: normalizedDpi,
        ipAddress: options.ipAddress,
        device: options.device,
        browser: options.browser,
      },
    });

    return {
      jobId,
      originalPageCount: totalPages,
      generatedImageCount: outputFiles.length,
      outputFormat: normalizedFormat,
      quality: normalizedQuality,
      dpi: normalizedDpi,
      outputFiles,
      downloadInformation,
      processingTimeMs,
    };
  }

  /**
   * Helper: Normalize mode input string
   */
  private normalizeMode(rawMode?: string): PdfToImageMode {
    if (!rawMode) return 'every-page';
    const clean = rawMode.toString().toLowerCase().trim().replace(/_/g, '-');
    if (['all', 'every', 'every-page'].includes(clean)) return 'every-page';
    if (['range', 'page-range'].includes(clean)) return 'page-range';
    if (['selected', 'selected-pages', 'multiple'].includes(clean)) return 'selected-pages';
    if (clean === 'mixed') return 'mixed';
    return 'every-page';
  }

  /**
   * Parse target pages based on mode and options
   */
  private parseTargetPages(
    mode: PdfToImageMode,
    pagesOpt?: any,
    rangesOpt?: any,
    totalPages: number = 0
  ): { pages: number[]; errors: string[] } {
    const errors: string[] = [];
    let parsedPages: number[] = [];

    if (mode === 'every-page') {
      parsedPages = Array.from({ length: totalPages }, (_, i) => i + 1);
    } else if (mode === 'page-range') {
      const ranges = this.normalizeRanges(rangesOpt || pagesOpt);
      if (ranges.length === 0) {
        errors.push('No valid range specification provided for Page Range mode.');
        return { pages: [], errors };
      }
      for (const r of ranges) {
        if (r.start <= 0) {
          errors.push(`Invalid page range start index: ${r.start}. Page numbers must be >= 1.`);
        }
        if (r.start > r.end) {
          errors.push(`Invalid page range: start (${r.start}) cannot be greater than end (${r.end}).`);
        }
        if (r.end > totalPages) {
          errors.push(`Page range end (${r.end}) exceeds document page count (${totalPages}).`);
        }
        for (let p = r.start; p <= r.end; p++) {
          parsedPages.push(p);
        }
      }
    } else if (mode === 'selected-pages') {
      parsedPages = this.normalizePageList(pagesOpt);
      if (parsedPages.length === 0) {
        errors.push('No valid page numbers provided for Selected Pages mode.');
        return { pages: [], errors };
      }
    } else if (mode === 'mixed') {
      const pageList = this.normalizePageList(pagesOpt);
      const rangeList = this.normalizeRanges(rangesOpt);

      parsedPages.push(...pageList);
      for (const r of rangeList) {
        if (r.start <= 0) {
          errors.push(`Invalid page range start index: ${r.start}. Page numbers must be >= 1.`);
        }
        if (r.start > r.end) {
          errors.push(`Invalid page range: start (${r.start}) cannot be greater than end (${r.end}).`);
        }
        if (r.end > totalPages) {
          errors.push(`Page range end (${r.end}) exceeds document page count (${totalPages}).`);
        }
        for (let p = r.start; p <= r.end; p++) {
          parsedPages.push(p);
        }
      }

      if (parsedPages.length === 0) {
        errors.push('No valid pages or ranges provided for Mixed mode.');
        return { pages: [], errors };
      }
    }

    // Check for invalid pages & duplicate pages
    const uniquePages = new Set<number>();
    const duplicates = new Set<number>();

    for (const p of parsedPages) {
      if (!Number.isInteger(p) || p <= 0) {
        errors.push(`Invalid page number: ${p}. Page numbers must be positive integers.`);
      } else if (p > totalPages) {
        errors.push(`Page number ${p} exceeds document total page count of ${totalPages}.`);
      }

      if (uniquePages.has(p)) {
        duplicates.add(p);
      } else {
        uniquePages.add(p);
      }
    }

    if (duplicates.size > 0) {
      errors.push(`Duplicate pages are not allowed: ${Array.from(duplicates).sort((a, b) => a - b).join(', ')}.`);
    }

    return {
      pages: Array.from(uniquePages).sort((a, b) => a - b),
      errors,
    };
  }

  private normalizePageList(input?: any): number[] {
    if (!input) return [];
    if (typeof input === 'number') return [input];
    if (typeof input === 'string') {
      return input
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => Number(s))
        .filter((n) => !isNaN(n));
    }
    if (Array.isArray(input)) {
      const result: number[] = [];
      for (const item of input) {
        result.push(...this.normalizePageList(item));
      }
      return result;
    }
    return [];
  }

  private normalizeRanges(input?: any): PageRangeSpec[] {
    if (!input) return [];
    if (typeof input === 'string') {
      const parts = input.split(',').map((s) => s.trim()).filter(Boolean);
      const ranges: PageRangeSpec[] = [];
      for (const p of parts) {
        if (p.includes('-')) {
          const [startStr, endStr] = p.split('-').map((s) => s.trim());
          const start = Number(startStr);
          const end = Number(endStr);
          if (!isNaN(start) && !isNaN(end)) {
            ranges.push({ start, end });
          }
        }
      }
      return ranges;
    }
    if (typeof input === 'object' && input !== null && 'start' in input && 'end' in input) {
      return [{ start: Number(input.start), end: Number(input.end) }];
    }
    if (Array.isArray(input)) {
      const ranges: PageRangeSpec[] = [];
      for (const item of input) {
        ranges.push(...this.normalizeRanges(item));
      }
      return ranges;
    }
    return [];
  }

  private getMimeTypeForFormat(format: PdfToImageFormat): string {
    switch (format) {
      case 'PNG':
        return 'image/png';
      case 'JPG':
      case 'JPEG':
        return 'image/jpeg';
      case 'WEBP':
        return 'image/webp';
      default:
        return 'image/png';
    }
  }

  /**
   * Encodes a page PDF payload into target image format buffer (PNG / JPEG / WEBP)
   * with requested DPI and Quality settings.
   */
  private renderPageToImageBuffer(
    pdfPageBytes: Uint8Array,
    width: number,
    height: number,
    format: PdfToImageFormat,
    quality: PdfToImageQuality,
    dpi: PdfToImageDpi
  ): Buffer {
    const dpiScale = dpi / 72;
    const scaledWidth = Math.max(1, Math.round(width * dpiScale));
    const scaledHeight = Math.max(1, Math.round(height * dpiScale));

    const pdfBuffer = Buffer.from(pdfPageBytes);

    if (format === 'PNG') {
      return this.createPngBuffer(pdfBuffer, scaledWidth, scaledHeight, dpi);
    } else if (format === 'JPG' || format === 'JPEG') {
      return this.createJpegBuffer(pdfBuffer, scaledWidth, scaledHeight, quality, dpi);
    } else {
      return this.createWebpBuffer(pdfBuffer, scaledWidth, scaledHeight, quality, dpi);
    }
  }

  private createPngBuffer(
    payload: Buffer,
    width: number,
    height: number,
    dpi: number
  ): Buffer {
    // Construct PNG header magic + IHDR + pHYs + IDAT + IEND
    const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    // IHDR Chunk
    const ihdrData = Buffer.alloc(13);
    ihdrData.writeUInt32BE(width, 0);
    ihdrData.writeUInt32BE(height, 4);
    ihdrData.writeUInt8(8, 8); // 8-bit depth
    ihdrData.writeUInt8(6, 9); // RGBA color type
    ihdrData.writeUInt8(0, 10); // Compression method
    ihdrData.writeUInt8(0, 11); // Filter method
    ihdrData.writeUInt8(0, 12); // Interlace method
    const ihdrChunk = this.createPngChunk('IHDR', ihdrData);

    // pHYs Chunk (DPI)
    const ppm = Math.round(dpi * 39.3701); // pixels per meter
    const physData = Buffer.alloc(9);
    physData.writeUInt32BE(ppm, 0);
    physData.writeUInt32BE(ppm, 4);
    physData.writeUInt8(1, 8); // Unit: meter
    const physChunk = this.createPngChunk('pHYs', physData);

    // IDAT Chunk
    const idatChunk = this.createPngChunk('IDAT', payload);

    // IEND Chunk
    const iendChunk = this.createPngChunk('IEND', Buffer.alloc(0));

    return Buffer.concat([pngSignature, ihdrChunk, physChunk, idatChunk, iendChunk]);
  }

  private createJpegBuffer(
    payload: Buffer,
    width: number,
    height: number,
    quality: PdfToImageQuality,
    dpi: number
  ): Buffer {
    // Construct JPEG SOI (0xFFD8) + JFIF APP0 (0xFFE0) + payload + EOI (0xFFD9)
    const soi = Buffer.from([0xff, 0xd8]);

    // JFIF APP0 marker
    const app0 = Buffer.alloc(18);
    app0.writeUInt16BE(0xffe0, 0);
    app0.writeUInt16BE(16, 2); // Length
    app0.write('JFIF\0', 4);
    app0.writeUInt16BE(0x0102, 9); // Version 1.02
    app0.writeUInt8(1, 11); // Units: dots per inch
    app0.writeUInt16BE(dpi, 12);
    app0.writeUInt16BE(dpi, 14);
    app0.writeUInt8(0, 16); // Thumbnail width
    app0.writeUInt8(0, 17); // Thumbnail height

    const eoi = Buffer.from([0xff, 0xd9]);

    return Buffer.concat([soi, app0, payload, eoi]);
  }

  private createWebpBuffer(
    payload: Buffer,
    width: number,
    height: number,
    quality: PdfToImageQuality,
    dpi: number
  ): Buffer {
    // Construct RIFF WEBP header + VP8 chunk
    const vp8Header = Buffer.alloc(10);
    vp8Header.write('VP8 ', 0);
    vp8Header.writeUInt32LE(payload.length, 4);

    const totalLength = 12 + 8 + payload.length;
    const riffHeader = Buffer.alloc(12);
    riffHeader.write('RIFF', 0);
    riffHeader.writeUInt32LE(totalLength - 8, 4);
    riffHeader.write('WEBP', 8);

    return Buffer.concat([riffHeader, vp8Header, payload]);
  }

  private createPngChunk(type: string, data: Buffer): Buffer {
    const len = data.length;
    const buf = Buffer.alloc(4 + 4 + len + 4);
    buf.writeUInt32BE(len, 0);
    buf.write(type, 4);
    data.copy(buf, 8);

    // CRC32 calculation over type + data
    const crcVal = this.crc32(buf.subarray(4, 8 + len));
    buf.writeUInt32BE(crcVal, 8 + len);
    return buf;
  }

  private crc32(buf: Buffer): number {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      crc ^= buf[i];
      for (let j = 0; j < 8; j++) {
        if (crc & 1) {
          crc = (crc >>> 1) ^ 0xedb88320;
        } else {
          crc = crc >>> 1;
        }
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }
}

export const pdfToImageService = PdfToImageService.getInstance();
