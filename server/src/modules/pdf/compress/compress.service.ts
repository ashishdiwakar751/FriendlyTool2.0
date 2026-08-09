/**
 * Compress PDF Tool - Service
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
import { ICompressService, ICompressRepository } from './compress.interface.js';
import { compressRepository } from './compress.repository.js';
import {
  CompressPdfInputFile,
  CompressPdfOptions,
  CompressPdfResult,
  CompressValidationResult,
  CompressionLevel,
} from './compress.types.js';

export class CompressService implements ICompressService {
  private static instance: CompressService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly repository: ICompressRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: ICompressRepository) {
    this.repository = repository || compressRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): CompressService {
    if (!CompressService.instance) {
      CompressService.instance = new CompressService();
    }
    return CompressService.instance;
  }

  /**
   * Validate input PDF file and requested compression level
   */
  public async validateInputs(
    file: CompressPdfInputFile,
    compressionLevelStr?: string
  ): Promise<CompressValidationResult> {
    const errors: string[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No PDF file provided for compression.');
      return { isValid: false, errors };
    }

    // 1. Maximum file size 100MB
    const MAX_SIZE_BYTES = 100 * 1024 * 1024; // 100MB
    const fileSize = file.size || file.buffer.length;
    if (fileSize > MAX_SIZE_BYTES) {
      errors.push(
        `File size exceeds maximum allowed limit of 100MB (actual: ${(fileSize / (1024 * 1024)).toFixed(2)}MB).`
      );
    }

    // 2. Only application/pdf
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
      errors.push(`"${file.originalname}" is encrypted or password-protected. Encrypted PDFs cannot be compressed.`);
      return { isValid: false, errors };
    }

    // 5. Validate Compression Level
    let resolvedLevel: CompressionLevel = CompressionLevel.MEDIUM;
    if (compressionLevelStr) {
      const normalizedStr = compressionLevelStr.trim().toUpperCase();
      const validLevels = Object.values(CompressionLevel);
      if (validLevels.includes(normalizedStr as CompressionLevel)) {
        resolvedLevel = normalizedStr as CompressionLevel;
      } else {
        errors.push(
          `Invalid compression level "${compressionLevelStr}". Supported levels are: ${validLevels.join(', ')}.`
        );
      }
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

    // 6. Maximum pages 1000
    if (totalPages > 1000) {
      errors.push(`Document contains ${totalPages} pages, exceeding the maximum limit of 1000 pages.`);
    }

    if (totalPages <= 0) {
      errors.push('Document contains no readable pages.');
    }

    return {
      isValid: errors.length === 0,
      errors,
      compressionLevel: resolvedLevel,
    };
  }

  /**
   * Main PDF Compress Execution Routine
   */
  public async compressPdf(
    rawFile: Express.Multer.File | CompressPdfInputFile,
    options?: CompressPdfOptions
  ): Promise<CompressPdfResult> {
    const startTime = Date.now();

    const normalizedFile: CompressPdfInputFile = {
      originalname: rawFile.originalname,
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype,
      size: rawFile.size || rawFile.buffer.length,
    };

    // Step 1: Validate input PDF file and parameters
    const validation = await this.validateInputs(normalizedFile, options?.compressionLevel as string);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const selectedLevel = validation.compressionLevel || CompressionLevel.MEDIUM;

    // Step 2: Compress PDF
    const originalSize = normalizedFile.buffer.length;
    const compressedBuffer = await this.performPdfCompression(normalizedFile.buffer, selectedLevel);
    const compressedSize = compressedBuffer.length;

    const finalBuffer = (compressedSize > 0 && compressedSize < originalSize) ? compressedBuffer : normalizedFile.buffer;
    const finalCompressedSize = finalBuffer.length;
    const savedBytes = Math.max(0, originalSize - finalCompressedSize);
    const ratioNumeric = originalSize > 0 ? (savedBytes / originalSize) * 100 : 0;
    const compressionRatio = `${ratioNumeric.toFixed(2)}%`;

    // Step 4: Extract metadata of compressed PDF
    const metadata = await this.pdfService.extractMetadata(compressedBuffer);

    // Step 5: Store output using existing Storage Engine
    const storageProvider = StorageFactory.getInstance().getProvider();
    const storedName = PDFUtil.generateSafePdfName('compressed');
    const storageResult = await storageProvider.upload(
      compressedBuffer,
      storedName,
      'application/pdf'
    );

    const originalName = options?.customFilename || normalizedFile.originalname || 'compressed.pdf';
    const fileHash = crypto.createHash('sha256').update(compressedBuffer).digest('hex');

    // Step 6: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options?.userId as unknown as any,
      originalName,
      storedName: storageResult.storedName || storedName,
      mimeType: 'application/pdf',
      size: compressedSize,
      storageProvider: (storageProvider.type as any) || 'local',
      cloudinaryUrl: storageResult.publicUrl || null,
      processingStatus: 'completed',
      status: 'processed',
      fileHash,
    });

    const endTime = Date.now();
    const processingTimeMs = endTime - startTime;

    // Step 7: Create ProcessingJob entry via Repository
    const jobDoc = await this.repository.createProcessingJob({
      userId: options?.userId as unknown as any,
      outputFileId: fileDoc._id as unknown as any,
      jobType: 'pdf-compress',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        originalSize,
        compressedSize,
        compressionRatio,
        compressionLevel: selectedLevel,
        pageCount: metadata.pageCount,
      },
    });

    // Step 8: Create History entry via Repository
    if (options?.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'PDF Compress',
        status: 'completed',
        processingTime: processingTimeMs,
        ipAddress: options.ipAddress || null,
        device: options.device || null,
        browser: options.browser || null,
        country: options.country || null,
      });
    }

    // Step 9: Generate Download Information using Download Engine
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

    // Step 10: Return download information
    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: (fileDoc._id as unknown as string).toString(),
      filename: originalName,
      originalSize,
      compressedSize,
      compressionRatio,
      downloadUrl,
      downloadToken,
      pageCount: metadata.pageCount,
      processingTimeMs,
    };
  }

  /**
   * Internal routine to execute PDF compression based on compression level
   */
  private async performPdfCompression(
    buffer: Buffer,
    level: CompressionLevel
  ): Promise<Buffer> {
    try {
      const { PDFDocument } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });

      // Apply level-specific structural optimizations
      if (
        level === CompressionLevel.HIGH ||
        level === CompressionLevel.EXTREME ||
        level === CompressionLevel.SCREEN
      ) {
        // Strip non-essential document titles / Producer info for max reduction
        pdfDoc.setTitle('');
        pdfDoc.setAuthor('');
        pdfDoc.setSubject('');
        pdfDoc.setKeywords([]);
        pdfDoc.setProducer('');
        pdfDoc.setCreator('');
      }

      // Re-encode document with object streams enabled and stream compression
      const compressedBytes = await pdfDoc.save({
        useObjectStreams: true,
        addDefaultPage: false,
      });

      const resultBuffer = Buffer.from(compressedBytes);

      // If object streams alone yield smaller size, return resultBuffer
      if (resultBuffer.length < buffer.length) {
        return resultBuffer;
      }

      // Secondary structural optimization pass: rebuilding page content streams
      const newPdfDoc = await PDFDocument.create();
      const pageIndices = pdfDoc.getPageIndices();
      const copiedPages = await newPdfDoc.copyPages(pdfDoc, pageIndices);
      copiedPages.forEach((page) => newPdfDoc.addPage(page));

      const secondaryBytes = await newPdfDoc.save({
        useObjectStreams: true,
      });

      return Buffer.from(secondaryBytes);
    } catch (err) {
      throw new ApiError(
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        `PDF compression execution error: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
}

export const compressService = CompressService.getInstance();
