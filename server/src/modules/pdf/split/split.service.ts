/**
 * Split PDF Tool - Service
 * Business logic ONLY.
 * Reuses existing Upload, Storage, Metadata, Execution, History, Download Engines & PDF Foundation.
 * Do NOT duplicate logic.
 */

import crypto from 'crypto';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { PDFService } from '../service/pdf.service.js';
import { PDFValidatorUtil } from '../utils/pdf-validator.util.js';
import { PDFUtil } from '../utils/pdf.util.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { ISplitService, ISplitRepository } from './split.interface.js';
import { splitRepository } from './split.repository.js';
import {
  SplitPdfInputFile,
  SplitPdfOptions,
  SplitPdfResult,
  SplitOutputFileResult,
  SplitValidationResult,
  SplitMode,
  PageRange,
} from './split.types.js';

export class SplitService implements ISplitService {
  private static instance: SplitService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly repository: ISplitRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: ISplitRepository) {
    this.repository = repository || splitRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): SplitService {
    if (!SplitService.instance) {
      SplitService.instance = new SplitService();
    }
    return SplitService.instance;
  }

  /**
   * Validate input PDF file and requested split parameters
   */
  public async validateInputs(
    file: SplitPdfInputFile,
    mode: SplitMode,
    ranges?: string | PageRange[],
    pages?: string | number[]
  ): Promise<SplitValidationResult> {
    const errors: string[] = [];
    const parsedRanges: PageRange[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No PDF file provided for splitting.');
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

    // 2. Validate MIME type & file extension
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
      errors.push(`"${file.originalname}" is encrypted or password-protected. Encrypted PDFs cannot be split.`);
      return { isValid: false, errors };
    }

    // Extract metadata to get page count
    let totalPages = 0;
    try {
      const metadata = await this.pdfService.extractMetadata(file.buffer);
      totalPages = metadata.pageCount;
    } catch {
      errors.push('Failed to inspect PDF page count and metadata.');
      return { isValid: false, errors };
    }

    // 5. Maximum pages 1000
    if (totalPages > 1000) {
      errors.push(`Document contains ${totalPages} pages, exceeding the maximum limit of 1000 pages.`);
    }

    if (totalPages <= 0) {
      errors.push('Document contains no readable pages.');
      return { isValid: false, errors };
    }

    // 6. Validate split mode specific parameters
    if (mode === 'every-page') {
      for (let i = 1; i <= totalPages; i++) {
        parsedRanges.push({ start: i, end: i });
      }
    } else if (mode === 'range') {
      const rangeItems = this.parseRangeInput(ranges);
      if (rangeItems.length === 0) {
        errors.push('Please specify at least one valid page range (e.g. "1-5, 6-10").');
      }

      const coveredPages = new Set<number>();
      for (const r of rangeItems) {
        if (r.start < 1 || r.end < 1) {
          errors.push(`Invalid page range "${r.start}-${r.end}": Page numbers must be 1 or greater.`);
        }
        if (r.start > r.end) {
          errors.push(`Invalid page range "${r.start}-${r.end}": Start page cannot be greater than end page.`);
        }
        if (r.start > totalPages || r.end > totalPages) {
          errors.push(`Page range "${r.start}-${r.end}" exceeds document page count of ${totalPages}.`);
        }

        // Check duplicate pages across ranges
        for (let p = r.start; p <= r.end; p++) {
          if (coveredPages.has(p)) {
            errors.push(`Duplicate page number detected: Page ${p} is included in multiple ranges.`);
            break;
          }
          coveredPages.add(p);
        }

        parsedRanges.push(r);
      }
    } else if (mode === 'custom') {
      const pageNumbers = this.parseCustomPagesInput(pages);
      if (pageNumbers.length === 0) {
        errors.push('Please specify at least one valid page number for custom split (e.g. "1,3,5,8").');
      }

      const seenPages = new Set<number>();
      for (const p of pageNumbers) {
        if (p < 1) {
          errors.push(`Invalid page number ${p}: Page numbers must be 1 or greater.`);
        }
        if (p > totalPages) {
          errors.push(`Page number ${p} exceeds document page count of ${totalPages}.`);
        }
        if (seenPages.has(p)) {
          errors.push(`Duplicate page number detected: Page ${p} was specified multiple times.`);
        }
        seenPages.add(p);

        parsedRanges.push({ start: p, end: p });
      }
    } else {
      errors.push(`Invalid split mode "${mode}". Supported modes are 'every-page', 'range', and 'custom'.`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      parsedRanges,
    };
  }

  /**
   * Execute PDF Split Routine
   */
  public async splitPdf(
    rawFile: Express.Multer.File | SplitPdfInputFile,
    options: SplitPdfOptions
  ): Promise<SplitPdfResult> {
    const startTime = Date.now();

    const inputFile: SplitPdfInputFile = {
      originalname: rawFile.originalname,
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype,
      size: rawFile.size || rawFile.buffer.length,
    };

    // Step 1: Validate input PDF & split parameters
    const validation = await this.validateInputs(
      inputFile,
      options.mode,
      options.ranges,
      options.pages
    );

    if (!validation.isValid || !validation.parsedRanges) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const rangesToExtract = validation.parsedRanges;

    // Step 2: Extract split PDF buffers
    const splitBuffers = await this.performPdfSplit(inputFile.buffer, rangesToExtract);

    // Step 3: Process and store each split PDF output file
    const storageProvider = StorageFactory.getInstance().getProvider();
    const outputResults: SplitOutputFileResult[] = [];
    const baseName = inputFile.originalname.replace(/\.[^/.]+$/, '');

    for (let i = 0; i < splitBuffers.length; i++) {
      const range = rangesToExtract[i];
      const buffer = splitBuffers[i];
      const chunkPageCount = range.end - range.start + 1;

      const suffix =
        options.mode === 'every-page'
          ? `page_${range.start}`
          : options.mode === 'range'
          ? `pages_${range.start}-${range.end}`
          : `page_${range.start}`;

      const originalFilename = options.customFilename
        ? `${options.customFilename}_${i + 1}.pdf`
        : `${baseName}_${suffix}.pdf`;

      const storedName = PDFUtil.generateSafePdfName(`split_${suffix}`);
      const storageResult = await storageProvider.upload(
        buffer,
        storedName,
        'application/pdf'
      );

      const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

      // Create Output File entry in DB
      const fileDoc = await this.repository.createOutputFile({
        userId: options.userId as unknown as any,
        originalName: originalFilename,
        storedName: storageResult.storedName || storedName,
        mimeType: 'application/pdf',
        size: buffer.length,
        storageProvider: (storageProvider.type as any) || 'local',
        cloudinaryUrl: storageResult.publicUrl || null,
        processingStatus: 'completed',
        status: 'processed',
        fileHash,
      });

      const fileIdStr = (fileDoc._id as unknown as string).toString();

      // Generate Download Information via Download Engine
      let downloadToken = '';
      let downloadUrl = '';

      try {
        downloadToken = await this.downloadService.generateDownloadToken({
          fileId: fileIdStr,
          userId: options.userId,
        });
        downloadUrl = `/api/v1/download/token/${downloadToken}`;
      } catch {
        downloadUrl = `/api/v1/download/${fileIdStr}`;
      }

      // Create History entry for each output file
      if (options.userId) {
        await this.repository.createHistoryEntry({
          userId: options.userId as unknown as any,
          fileId: fileDoc._id as unknown as any,
          toolName: 'PDF Split',
          status: 'completed',
          processingTime: Date.now() - startTime,
          ipAddress: options.ipAddress || null,
          device: options.device || null,
          browser: options.browser || null,
          country: options.country || null,
        });
      }

      outputResults.push({
        fileId: fileIdStr,
        filename: originalFilename,
        size: buffer.length,
        downloadUrl,
        downloadToken,
        pageCount: chunkPageCount,
      });
    }

    const endTime = Date.now();
    const processingTimeMs = endTime - startTime;

    // Step 4: Create ProcessingJob entry for the overall split request
    const jobDoc = await this.repository.createProcessingJob({
      userId: options.userId as unknown as any,
      outputFileId: (outputResults[0]?.fileId as unknown as any) || null,
      jobType: 'pdf-split',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        mode: options.mode,
        totalFilesGenerated: outputResults.length,
        outputFiles: outputResults.map((r) => r.fileId),
      },
    });

    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      mode: options.mode,
      totalFilesGenerated: outputResults.length,
      files: outputResults,
      processingTimeMs,
    };
  }

  /**
   * Internal helper to perform PDF split using pdf-lib
   */
  private async performPdfSplit(
    sourceBuffer: Buffer,
    ranges: PageRange[]
  ): Promise<Buffer[]> {
    const { PDFDocument } = await import('pdf-lib');
    const sourcePdfDoc = await PDFDocument.load(sourceBuffer, { ignoreEncryption: true });
    const outputBuffers: Buffer[] = [];

    for (const range of ranges) {
      const newPdfDoc = await PDFDocument.create();

      // Convert 1-indexed page numbers to 0-indexed page indices
      const pageIndices: number[] = [];
      for (let p = range.start; p <= range.end; p++) {
        pageIndices.push(p - 1);
      }

      const copiedPages = await newPdfDoc.copyPages(sourcePdfDoc, pageIndices);
      copiedPages.forEach((page) => newPdfDoc.addPage(page));

      const pdfBytes = await newPdfDoc.save();
      outputBuffers.push(Buffer.from(pdfBytes));
    }

    return outputBuffers;
  }

  /**
   * Parse range input string or array (e.g., "1-5, 6-10, 11-20" or [{start:1, end:5}, ...])
   */
  private parseRangeInput(input?: string | PageRange[]): PageRange[] {
    if (!input) return [];
    if (Array.isArray(input)) return input;

    const results: PageRange[] = [];
    const parts = input.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);

    for (const part of parts) {
      if (part.includes('-')) {
        const [startStr, endStr] = part.split('-').map((s) => s.trim());
        const start = parseInt(startStr, 10);
        const end = parseInt(endStr, 10);
        if (!isNaN(start) && !isNaN(end)) {
          results.push({ start, end });
        }
      } else {
        const pageNum = parseInt(part, 10);
        if (!isNaN(pageNum)) {
          results.push({ start: pageNum, end: pageNum });
        }
      }
    }

    return results;
  }

  /**
   * Parse custom pages input string or array (e.g., "1,3,5,8,12" or [1, 3, 5, 8, 12])
   */
  private parseCustomPagesInput(input?: string | number[]): number[] {
    if (!input) return [];
    if (Array.isArray(input)) return input.map((n) => Number(n)).filter((n) => !isNaN(n));

    const parts = input.split(/[,;\s\n]+/).map((s) => s.trim()).filter(Boolean);
    const pages: number[] = [];

    for (const part of parts) {
      const pageNum = parseInt(part, 10);
      if (!isNaN(pageNum)) {
        pages.push(pageNum);
      }
    }

    return pages;
  }
}

export const splitService = SplitService.getInstance();
