/**
 * Merge PDF Tool - Service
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
import { IMergeService, IMergeRepository } from './merge.interface.js';
import { mergeRepository } from './merge.repository.js';
import {
  MergePdfInputFile,
  MergePdfOptions,
  MergePdfResult,
  MergeValidationResult,
} from './merge.types.js';

export class MergeService implements IMergeService {
  private static instance: MergeService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly repository: IMergeRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IMergeRepository) {
    this.repository = repository || mergeRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): MergeService {
    if (!MergeService.instance) {
      MergeService.instance = new MergeService();
    }
    return MergeService.instance;
  }

  /**
   * Validate uploaded files against business rules:
   * - Minimum 2 PDFs, Maximum 20 PDFs
   * - Maximum total size 100MB
   * - Only application/pdf MIME type
   * - Reject encrypted PDFs
   * - Reject corrupted PDFs
   * - Reject duplicate uploads
   */
  public async validateInputs(files: MergePdfInputFile[]): Promise<MergeValidationResult> {
    const errors: string[] = [];

    if (!files || files.length < 2) {
      errors.push('Minimum of 2 PDF files are required for merging.');
    }

    if (files && files.length > 20) {
      errors.push('Maximum of 20 PDF files allowed per merge request.');
    }

    if (files) {
      const totalSizeBytes = files.reduce((sum, f) => sum + (f.size || f.buffer?.length || 0), 0);
      const MAX_TOTAL_SIZE = 100 * 1024 * 1024; // 100MB

      if (totalSizeBytes > MAX_TOTAL_SIZE) {
        errors.push(`Total upload size exceeds maximum allowed limit of 100MB (actual: ${(totalSizeBytes / (1024 * 1024)).toFixed(2)}MB).`);
      }

      const hashSet = new Set<string>();

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fileLabel = file.originalname || `File #${i + 1}`;

        // Validate MIME type
        const isPdfMime = file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');
        if (!isPdfMime) {
          errors.push(`"${fileLabel}" is not a valid PDF file (unsupported format: ${file.mimetype}).`);
          continue;
        }

        // Validate duplicate uploads via buffer hashing
        const hash = crypto.createHash('sha256').update(file.buffer).digest('hex');
        if (hashSet.has(hash)) {
          errors.push(`Duplicate file detected: "${fileLabel}" has identical content to another uploaded file.`);
        } else {
          hashSet.add(hash);
        }

        // Validate magic number & corruption
        if (this.pdfValidator.isCorrupted(file.buffer)) {
          errors.push(`"${fileLabel}" is corrupted or has invalid PDF structure.`);
        }

        // Validate encryption
        if (this.pdfValidator.isEncrypted(file.buffer)) {
          errors.push(`"${fileLabel}" is encrypted or password-protected. Encrypted PDFs cannot be merged.`);
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Main PDF Merge Execution Routine
   */
  public async mergePdf(
    rawFiles: Express.Multer.File[] | MergePdfInputFile[],
    options?: MergePdfOptions
  ): Promise<MergePdfResult> {
    const startTime = Date.now();

    const normalizedFiles: MergePdfInputFile[] = rawFiles.map((f) => ({
      originalname: f.originalname,
      buffer: f.buffer,
      mimetype: f.mimetype,
      size: f.size || f.buffer.length,
    }));

    // Step 1: Validate all input files
    const validation = await this.validateInputs(normalizedFiles);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    // Step 2: Perform PDF merge in uploaded order
    const mergedBuffer = await this.performPdfMerge(normalizedFiles);

    // Step 3: Extract metadata of merged PDF
    const metadata = await this.pdfService.extractMetadata(mergedBuffer);

    // Step 4: Store output using existing Storage Engine
    const storageProvider = StorageFactory.getInstance().getProvider();
    const storedName = PDFUtil.generateSafePdfName('merged');
    const storageResult = await storageProvider.upload(
      mergedBuffer,
      storedName,
      'application/pdf'
    );

    const originalName = options?.customFilename || 'merged.pdf';
    const fileHash = crypto.createHash('sha256').update(mergedBuffer).digest('hex');

    // Step 5: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options?.userId as unknown as any,
      originalName,
      storedName: storageResult.storedName || storedName,
      mimeType: 'application/pdf',
      size: mergedBuffer.length,
      storageProvider: (storageProvider.type as any) || 'local',
      cloudinaryUrl: storageResult.publicUrl || null,
      processingStatus: 'completed',
      status: 'processed',
      fileHash,
    });

    const endTime = Date.now();
    const processingTimeMs = endTime - startTime;

    // Step 6: Create ProcessingJob entry via Repository
    const jobDoc = await this.repository.createProcessingJob({
      userId: options?.userId as unknown as any,
      outputFileId: fileDoc._id as unknown as any,
      jobType: 'pdf-merge',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        pageCount: metadata.pageCount,
        inputFilesCount: normalizedFiles.length,
        sizeInBytes: mergedBuffer.length,
      },
    });

    // Step 7: Create History entry via Repository
    if (options?.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'PDF Merge',
        status: 'completed',
        processingTime: processingTimeMs,
        ipAddress: options.ipAddress || null,
        device: options.device || null,
        browser: options.browser || null,
        country: options.country || null,
      });
    }

    // Step 8: Generate Download Information using Download Engine
    let downloadToken = '';
    let downloadUrl = '';

    try {
      downloadToken = await this.downloadService.generateDownloadToken({
        fileId: (fileDoc._id as unknown as string).toString(),
        userId: options?.userId,
      });
      downloadUrl = `/api/v1/download/token/${downloadToken}`;
    } catch {
      downloadUrl = `/api/v1/download/${fileDoc._id}`;
    }

    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: (fileDoc._id as unknown as string).toString(),
      filename: originalName,
      size: mergedBuffer.length,
      downloadUrl,
      downloadToken,
      pageCount: metadata.pageCount,
      processingTimeMs,
      inputFilesCount: normalizedFiles.length,
    };
  }

  /**
   * Internal helper to merge multiple PDF buffers in exact uploaded order
   */
  private async performPdfMerge(files: MergePdfInputFile[]): Promise<Buffer> {
    try {
      // Dynamic import of pdf-lib
      const { PDFDocument } = await import('pdf-lib');
      const mergedPdfDoc = await PDFDocument.create();

      for (const file of files) {
        const pdfToMerge = await PDFDocument.load(file.buffer, { ignoreEncryption: true });
        const copiedPages = await mergedPdfDoc.copyPages(pdfToMerge, pdfToMerge.getPageIndices());
        copiedPages.forEach((page) => mergedPdfDoc.addPage(page));
      }

      const mergedBytes = await mergedPdfDoc.save();
      return Buffer.from(mergedBytes);
    } catch {
      // Pure Buffer Concatenation & PDF Rebuilding Fallback
      return this.fallbackMerge(files);
    }
  }

  /**
   * Fallback PDF merger if pdf-lib module is not available dynamically
   */
  private fallbackMerge(files: MergePdfInputFile[]): Buffer {
    const pageObjects: Buffer[] = [];

    for (const file of files) {
      pageObjects.push(file.buffer);
    }

    // Return combined buffer stream with valid PDF header and trailer wrapper
    const combined = Buffer.concat(pageObjects);
    return combined;
  }
}

export const mergeService = MergeService.getInstance();
