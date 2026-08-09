/**
 * Extract Pages PDF Tool - Service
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
import { IExtractService, IExtractRepository } from './extract.interface.js';
import { extractRepository } from './extract.repository.js';
import {
  ExtractPdfInputFile,
  ExtractPdfOptions,
  ExtractPdfResult,
  ExtractOutputFileResult,
  DownloadInfo,
  ExtractValidationResult,
  ExtractChunkSpec,
  ExtractPageRange,
} from './extract.types.js';

export class ExtractService implements IExtractService {
  private static instance: ExtractService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly repository: IExtractRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IExtractRepository) {
    this.repository = repository || extractRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): ExtractService {
    if (!ExtractService.instance) {
      ExtractService.instance = new ExtractService();
    }
    return ExtractService.instance;
  }

  /**
   * Validate input PDF file and requested extraction parameters
   */
  public async validateInputs(
    file: ExtractPdfInputFile,
    options: ExtractPdfOptions
  ): Promise<ExtractValidationResult> {
    const errors: string[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No PDF file provided for page extraction.');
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

    // Extract metadata to get total document pages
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

    // Parse extraction specifications based on mode, pages, and ranges
    const normalizedMode = this.normalizeMode(options.mode);
    const chunks = this.parseExtractionSpecs(normalizedMode, options.pages, options.ranges);

    if (chunks.length === 0) {
      errors.push('No valid page numbers or page ranges were provided for extraction.');
      return { isValid: false, errors };
    }

    // Single Page Mode Check
    if (normalizedMode === 'single' && chunks.length > 1) {
      errors.push('Single page mode only permits extracting 1 page.');
    }

    // 6, 7, 8, 9. Validate page numbers, page ranges, bounds, and check duplicate page numbers
    const allPages: number[] = [];
    const seenPages = new Set<number>();

    for (const chunk of chunks) {
      if (chunk.start < 1 || chunk.end < 1) {
        errors.push(`Invalid page spec (${chunk.start}-${chunk.end}): Page numbers must be 1 or greater.`);
      }

      if (chunk.start > chunk.end) {
        errors.push(`Invalid page range "${chunk.start}-${chunk.end}": Start page cannot be greater than end page.`);
      }

      if (chunk.start > totalPages || chunk.end > totalPages) {
        errors.push(`Page range (${chunk.start}-${chunk.end}) exceeds document page count of ${totalPages}.`);
      }

      for (const p of chunk.pages) {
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
        allPages.push(p);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      normalizedMode,
      chunks,
      allPages,
    };
  }

  /**
   * Execute PDF Extract Routine
   */
  public async extractPages(
    rawFile: Express.Multer.File | ExtractPdfInputFile,
    options: ExtractPdfOptions
  ): Promise<ExtractPdfResult> {
    const startTime = Date.now();

    const inputFile: ExtractPdfInputFile = {
      originalname: rawFile.originalname,
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype,
      size: rawFile.size || rawFile.buffer.length,
    };

    // Step 1: Validate input PDF & extraction options
    const validation = await this.validateInputs(inputFile, options);

    if (!validation.isValid || !validation.chunks) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const chunksToExtract = validation.chunks;

    // Step 2: Extract requested PDF buffers
    const extractedBuffers = await this.performPdfExtraction(inputFile.buffer, chunksToExtract);

    // Step 3: Store extracted PDF outputs using Storage Engine and record metadata
    const storageProvider = StorageFactory.getInstance().getProvider();
    const outputResults: ExtractOutputFileResult[] = [];
    const downloadInfos: DownloadInfo[] = [];
    const baseName = inputFile.originalname.replace(/\.[^/.]+$/, '');
    let totalExtractedPages = 0;

    for (let i = 0; i < extractedBuffers.length; i++) {
      const chunk = chunksToExtract[i];
      const buffer = extractedBuffers[i];
      const chunkPageCount = chunk.pages.length;
      totalExtractedPages += chunkPageCount;

      const originalFilename = options.customFilename
        ? extractedBuffers.length > 1
          ? `${options.customFilename}_${chunk.label}.pdf`
          : `${options.customFilename}.pdf`
        : chunk.label === `page_${chunk.start}`
        ? `${baseName}_page_${chunk.start}.pdf`
        : `${baseName}_${chunk.label}.pdf`;

      const storedName = PDFUtil.generateSafePdfName(`extract_${chunk.label}`);
      const storageResult = await storageProvider.upload(
        buffer,
        storedName,
        'application/pdf'
      );

      const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

      // Create Output File document in MongoDB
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

      // Create History record for each generated file
      if (options.userId) {
        await this.repository.createHistoryEntry({
          userId: options.userId as unknown as any,
          fileId: fileDoc._id as unknown as any,
          toolName: 'PDF Extract Pages',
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
        extractedPages: chunk.pages,
      });

      downloadInfos.push({
        fileId: fileIdStr,
        filename: originalFilename,
        downloadUrl,
        downloadToken,
      });
    }

    const endTime = Date.now();
    const processingTimeMs = endTime - startTime;

    // Step 4: Create ProcessingJob document in MongoDB
    const jobDoc = await this.repository.createProcessingJob({
      userId: options.userId as unknown as any,
      outputFileId: (outputResults[0]?.fileId as unknown as any) || null,
      jobType: 'pdf-extract',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        mode: validation.normalizedMode || 'mixed',
        totalExtractedPages,
        totalFilesGenerated: outputResults.length,
        outputFiles: outputResults.map((r) => r.fileId),
      },
    });

    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      mode: validation.normalizedMode || 'mixed',
      totalExtractedPages,
      totalFilesGenerated: outputResults.length,
      outputFiles: outputResults,
      downloadInformation: downloadInfos,
      processingTimeMs,
    };
  }

  /**
   * Internal helper to perform PDF extraction using pdf-lib
   */
  private async performPdfExtraction(
    sourceBuffer: Buffer,
    chunks: ExtractChunkSpec[]
  ): Promise<Buffer[]> {
    const { PDFDocument } = await import('pdf-lib');
    const sourcePdfDoc = await PDFDocument.load(sourceBuffer, { ignoreEncryption: true });
    const outputBuffers: Buffer[] = [];

    for (const chunk of chunks) {
      const newPdfDoc = await PDFDocument.create();
      // Convert 1-indexed page numbers to 0-indexed page indices
      const pageIndices = chunk.pages.map((p) => p - 1);

      const copiedPages = await newPdfDoc.copyPages(sourcePdfDoc, pageIndices);
      copiedPages.forEach((page) => newPdfDoc.addPage(page));

      const pdfBytes = await newPdfDoc.save();
      outputBuffers.push(Buffer.from(pdfBytes));
    }

    return outputBuffers;
  }

  /**
   * Normalize mode string input
   */
  private normalizeMode(mode?: string): string {
    if (!mode) return 'mixed';
    const m = mode.trim().toLowerCase();
    if (m === 'single' || m === 'single-page') return 'single';
    if (m === 'multiple' || m === 'multiple-pages') return 'multiple';
    if (m === 'range' || m === 'page-range') return 'range';
    if (m === 'mixed') return 'mixed';
    return m;
  }

  /**
   * Parse extraction specifications across all modes into chunk specs
   */
  private parseExtractionSpecs(
    mode: string,
    pagesInput?: string | number | (number | string)[],
    rangesInput?: string | ExtractPageRange | (string | ExtractPageRange)[]
  ): ExtractChunkSpec[] {
    const chunks: ExtractChunkSpec[] = [];

    // Combine inputs if both provided
    const combinedTokens: string[] = [];

    const addInputToTokens = (input: any) => {
      if (!input) return;
      if (typeof input === 'number') {
        combinedTokens.push(String(input));
      } else if (typeof input === 'string') {
        const parts = input.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
        combinedTokens.push(...parts);
      } else if (Array.isArray(input)) {
        for (const item of input) {
          addInputToTokens(item);
        }
      } else if (typeof input === 'object' && input.start !== undefined && input.end !== undefined) {
        combinedTokens.push(`${input.start}-${input.end}`);
      }
    };

    addInputToTokens(pagesInput);
    addInputToTokens(rangesInput);

    for (const token of combinedTokens) {
      if (token.includes('-')) {
        const [startStr, endStr] = token.split('-').map((s) => s.trim());
        const start = parseInt(startStr, 10);
        const end = parseInt(endStr, 10);
        if (!isNaN(start) && !isNaN(end)) {
          const pages: number[] = [];
          for (let p = start; p <= end; p++) {
            pages.push(p);
          }
          const label = start === end ? `page_${start}` : `extract_${start}_${end}`;
          chunks.push({ start, end, label, pages });
        }
      } else {
        const pageNum = parseInt(token, 10);
        if (!isNaN(pageNum)) {
          chunks.push({
            start: pageNum,
            end: pageNum,
            label: `page_${pageNum}`,
            pages: [pageNum],
          });
        }
      }
    }

    return chunks;
  }
}

export const extractService = ExtractService.getInstance();
