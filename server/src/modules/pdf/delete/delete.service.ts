/**
 * Delete Pages PDF Tool - Service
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
import { IDeleteService, IDeleteRepository } from './delete.interface.js';
import { deleteRepository } from './delete.repository.js';
import {
  DeletePdfInputFile,
  DeletePdfOptions,
  DeletePdfResult,
  DownloadInfo,
  DeleteValidationResult,
  DeletePageRange,
} from './delete.types.js';

export class DeleteService implements IDeleteService {
  private static instance: DeleteService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly repository: IDeleteRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IDeleteRepository) {
    this.repository = repository || deleteRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): DeleteService {
    if (!DeleteService.instance) {
      DeleteService.instance = new DeleteService();
    }
    return DeleteService.instance;
  }

  /**
   * Validate input PDF file and requested deletion parameters
   */
  public async validateInputs(
    file: DeletePdfInputFile,
    options: DeletePdfOptions
  ): Promise<DeleteValidationResult> {
    const errors: string[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No PDF file provided for page deletion.');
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

    // Parse deletion specifications based on mode, pages, and ranges
    const normalizedMode = this.normalizeMode(options.mode);
    const { pagesToDelete, parsingErrors } = this.parseDeletionSpecs(
      normalizedMode,
      options.pages,
      options.ranges
    );

    errors.push(...parsingErrors);

    if (pagesToDelete.length === 0 && parsingErrors.length === 0) {
      errors.push('No valid page numbers or page ranges were provided for deletion.');
      return { isValid: false, errors };
    }

    // Single Page Mode Check
    if (normalizedMode === 'single' && pagesToDelete.length > 1) {
      errors.push('Single page mode only permits deleting 1 page.');
    }

    // Validate page numbers: bounds and check duplicate page numbers
    const seenPages = new Set<number>();
    const uniquePagesToDelete: number[] = [];

    for (const p of pagesToDelete) {
      if (p < 1) {
        errors.push(`Invalid page number ${p}: Page numbers must be 1 or greater.`);
      } else if (p > totalPages) {
        errors.push(`Page number ${p} exceeds document page count of ${totalPages}.`);
      }

      if (seenPages.has(p)) {
        errors.push(`Duplicate page number detected: Page ${p} was specified multiple times.`);
      } else {
        seenPages.add(p);
        uniquePagesToDelete.push(p);
      }
    }

    // Reject deleting all pages
    if (uniquePagesToDelete.length >= totalPages) {
      errors.push(
        `Deleting ${uniquePagesToDelete.length} of ${totalPages} pages is not permitted. Resulting PDF must contain at least one page.`
      );
    }

    const remainingPages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
      (p) => !seenPages.has(p)
    );

    return {
      isValid: errors.length === 0,
      errors,
      normalizedMode,
      pagesToDelete: uniquePagesToDelete,
      originalPageCount: totalPages,
      remainingPages,
    };
  }

  /**
   * Execute PDF Delete Routine
   */
  public async deletePages(
    rawFile: Express.Multer.File | DeletePdfInputFile,
    options: DeletePdfOptions
  ): Promise<DeletePdfResult> {
    const startTime = Date.now();

    const inputFile: DeletePdfInputFile = {
      originalname: rawFile.originalname,
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype,
      size: rawFile.size || rawFile.buffer.length,
    };

    // Step 1: Validate input PDF & deletion options
    const validation = await this.validateInputs(inputFile, options);

    if (
      !validation.isValid ||
      !validation.pagesToDelete ||
      !validation.remainingPages ||
      !validation.originalPageCount
    ) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const pagesToDelete = validation.pagesToDelete;
    const remainingPages = validation.remainingPages;
    const originalPageCount = validation.originalPageCount;

    // Step 2: Generate PDF buffer containing only remaining pages
    const outputBuffer = await this.performPdfDeletion(inputFile.buffer, remainingPages);

    // Step 3: Store deleted PDF output using Storage Engine and record metadata
    const storageProvider = StorageFactory.getInstance().getProvider();
    const baseName = inputFile.originalname.replace(/\.[^/.]+$/, '');
    const originalFilename = options.customFilename
      ? `${options.customFilename}.pdf`
      : `${baseName}_deleted.pdf`;

    const storedName = PDFUtil.generateSafePdfName('delete_pages');
    const storageResult = await storageProvider.upload(
      outputBuffer,
      storedName,
      'application/pdf'
    );

    const fileHash = crypto.createHash('sha256').update(outputBuffer).digest('hex');

    // Create Output File document in MongoDB
    const fileDoc = await this.repository.createOutputFile({
      userId: options.userId as unknown as any,
      originalName: originalFilename,
      storedName: storageResult.storedName || storedName,
      mimeType: 'application/pdf',
      size: outputBuffer.length,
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

    const downloadInfo: DownloadInfo = {
      fileId: fileIdStr,
      filename: originalFilename,
      downloadUrl,
      downloadToken,
    };

    // Create History record
    if (options.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'PDF Delete Pages',
        status: 'completed',
        processingTime: Date.now() - startTime,
        ipAddress: options.ipAddress || null,
        device: options.device || null,
        browser: options.browser || null,
        country: options.country || null,
      });
    }

    const endTime = Date.now();
    const processingTimeMs = endTime - startTime;

    // Step 4: Create ProcessingJob document in MongoDB
    const jobDoc = await this.repository.createProcessingJob({
      userId: options.userId as unknown as any,
      outputFileId: (fileDoc._id as unknown as any) || null,
      jobType: 'pdf-delete-pages',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        mode: validation.normalizedMode || 'mixed',
        originalPageCount,
        deletedPageCount: pagesToDelete.length,
        remainingPageCount: remainingPages.length,
        deletedPages: pagesToDelete,
        remainingPages,
      },
    });

    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: fileIdStr,
      filename: originalFilename,
      mode: validation.normalizedMode || 'mixed',
      originalPageCount,
      deletedPageCount: pagesToDelete.length,
      remainingPageCount: remainingPages.length,
      deletedPages: pagesToDelete,
      remainingPages,
      downloadInformation: downloadInfo,
      processingTimeMs,
    };
  }

  /**
   * Internal helper to build PDF with remaining pages using pdf-lib
   */
  private async performPdfDeletion(
    sourceBuffer: Buffer,
    remainingPages: number[]
  ): Promise<Buffer> {
    const { PDFDocument } = await import('pdf-lib');
    const sourcePdfDoc = await PDFDocument.load(sourceBuffer, { ignoreEncryption: true });
    const newPdfDoc = await PDFDocument.create();

    // Convert 1-indexed page numbers to 0-indexed page indices
    const pageIndices = remainingPages.map((p) => p - 1);
    const copiedPages = await newPdfDoc.copyPages(sourcePdfDoc, pageIndices);
    copiedPages.forEach((page) => newPdfDoc.addPage(page));

    const pdfBytes = await newPdfDoc.save();
    return Buffer.from(pdfBytes);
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
   * Parse deletion specifications across all modes into page numbers to delete
   */
  private parseDeletionSpecs(
    mode: string,
    pagesInput?: string | number | (number | string)[],
    rangesInput?: string | DeletePageRange | (string | DeletePageRange)[]
  ): { pagesToDelete: number[]; parsingErrors: string[] } {
    const pagesToDelete: number[] = [];
    const parsingErrors: string[] = [];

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

        if (isNaN(start) || isNaN(end)) {
          parsingErrors.push(`Invalid page range token "${token}".`);
        } else if (start > end) {
          parsingErrors.push(
            `Invalid page range "${start}-${end}": Start page cannot be greater than end page.`
          );
        } else {
          for (let p = start; p <= end; p++) {
            pagesToDelete.push(p);
          }
        }
      } else {
        const pageNum = parseInt(token, 10);
        if (isNaN(pageNum)) {
          parsingErrors.push(`Invalid page number token "${token}".`);
        } else {
          pagesToDelete.push(pageNum);
        }
      }
    }

    return { pagesToDelete, parsingErrors };
  }
}

export const deleteService = DeleteService.getInstance();
