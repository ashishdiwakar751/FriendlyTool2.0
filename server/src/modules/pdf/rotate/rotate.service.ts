/**
 * Rotate PDF Tool - Service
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
import { IRotateService, IRotateRepository } from './rotate.interface.js';
import { rotateRepository } from './rotate.repository.js';
import {
  RotatePdfInputFile,
  RotatePdfOptions,
  RotatePdfResult,
  RotateValidationResult,
} from './rotate.types.js';

export class RotateService implements IRotateService {
  private static instance: RotateService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly repository: IRotateRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IRotateRepository) {
    this.repository = repository || rotateRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): RotateService {
    if (!RotateService.instance) {
      RotateService.instance = new RotateService();
    }
    return RotateService.instance;
  }

  /**
   * Validate input PDF file, rotation angle, and requested page numbers
   */
  public async validateInputs(
    file: RotatePdfInputFile,
    rotationInput: string | number,
    pagesInput?: string | number | number[],
    applyToAllInput?: boolean | string
  ): Promise<RotateValidationResult> {
    const errors: string[] = [];

    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No PDF file provided for rotation.');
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
      errors.push(`"${file.originalname}" is encrypted or password-protected. Encrypted PDFs cannot be rotated.`);
      return { isValid: false, errors };
    }

    // Extract metadata to inspect total page count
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

    // 6. Validate Rotation Angle
    const angleParse = this.parseRotationAngle(rotationInput);
    if (!angleParse.isValid || angleParse.normalizedClockwiseAngle === undefined) {
      errors.push(
        angleParse.error ||
          'Reject invalid rotation angle. Supported rotation angles are 90°, 180°, 270° (Clockwise or Counter-Clockwise).'
      );
    }

    // 7. Validate Page Selection & Numbers
    const isApplyToAll =
      applyToAllInput === true ||
      applyToAllInput === 'true' ||
      applyToAllInput === 1 ||
      applyToAllInput === '1';

    let targetPages: number[] = [];

    if (isApplyToAll) {
      targetPages = Array.from({ length: totalPages }, (_, i) => i + 1);
    } else {
      if (!pagesInput && pagesInput !== 0) {
        errors.push('Please specify target pages to rotate, or set applyToAll to true.');
      } else {
        const pageParseResult = this.parsePagesInput(pagesInput, totalPages);
        if (pageParseResult.errors.length > 0) {
          errors.push(...pageParseResult.errors);
        } else {
          targetPages = pageParseResult.pages;
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      normalizedPages: targetPages,
      normalizedAngleClockwise: angleParse.normalizedClockwiseAngle,
    };
  }

  /**
   * Main PDF Rotate Execution Routine
   */
  public async rotatePdf(
    rawFile: Express.Multer.File | RotatePdfInputFile,
    options: RotatePdfOptions
  ): Promise<RotatePdfResult> {
    const startTime = Date.now();

    const normalizedFile: RotatePdfInputFile = {
      originalname: rawFile.originalname,
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype,
      size: rawFile.size || rawFile.buffer.length,
    };

    // Step 1: Validate input PDF file, page numbers & rotation angle
    const validation = await this.validateInputs(
      normalizedFile,
      options.rotation,
      options.pages,
      options.applyToAll
    );

    if (!validation.isValid || !validation.normalizedPages || validation.normalizedAngleClockwise === undefined) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const pagesToRotate = validation.normalizedPages;
    const rotationAngleClockwise = validation.normalizedAngleClockwise;

    // Step 2: Rotate requested pages using pdf-lib
    const rotatedBuffer = await this.performPdfRotation(
      normalizedFile.buffer,
      pagesToRotate,
      rotationAngleClockwise
    );

    // Step 3: Extract metadata of rotated PDF
    const metadata = await this.pdfService.extractMetadata(rotatedBuffer);

    // Step 4: Store output using existing Storage Engine
    const storageProvider = StorageFactory.getInstance().getProvider();
    const storedName = PDFUtil.generateSafePdfName('rotated');
    const storageResult = await storageProvider.upload(
      rotatedBuffer,
      storedName,
      'application/pdf'
    );

    const originalName = options.customFilename || normalizedFile.originalname || 'rotated.pdf';
    const fileHash = crypto.createHash('sha256').update(rotatedBuffer).digest('hex');

    // Step 5: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options.userId as unknown as any,
      originalName,
      storedName: storageResult.storedName || storedName,
      mimeType: 'application/pdf',
      size: rotatedBuffer.length,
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
      userId: options.userId as unknown as any,
      outputFileId: fileDoc._id as unknown as any,
      jobType: 'pdf-rotate',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        totalPages: metadata.pageCount,
        rotatedPagesCount: pagesToRotate.length,
        rotatedPages: pagesToRotate,
        rotationAngle: rotationAngleClockwise,
      },
    });

    // Step 7: Create History entry via Repository
    if (options.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'PDF Rotate',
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
        userId: options.userId,
      });
      downloadUrl = `/api/v1/download/token/${downloadToken}`;
    } catch {
      downloadUrl = `/api/v1/download/${fileDoc._id}`;
    }

    // Step 9: Return download information and result summary
    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: (fileDoc._id as unknown as string).toString(),
      filename: originalName,
      totalPages: metadata.pageCount,
      rotatedPages: pagesToRotate,
      rotationAngle: rotationAngleClockwise,
      downloadUrl,
      downloadToken,
      processingTimeMs,
    };
  }

  /**
   * Internal routine to execute PDF rotation on target pages using pdf-lib
   */
  private async performPdfRotation(
    buffer: Buffer,
    targetPages: number[],
    angleClockwise: number
  ): Promise<Buffer> {
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      const pages = pdfDoc.getPages();

      const pageIndexSet = new Set(targetPages.map((p) => p - 1));

      for (let i = 0; i < pages.length; i++) {
        if (pageIndexSet.has(i)) {
          const page = pages[i];
          const currentAngle = page.getRotation().angle || 0;
          const nextAngle = (currentAngle + angleClockwise) % 360;
          const finalAngle = nextAngle < 0 ? nextAngle + 360 : nextAngle;
          page.setRotation(degrees(finalAngle));
        }
      }

      const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
      return Buffer.from(pdfBytes);
    } catch (err) {
      throw new ApiError(
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        `PDF rotation execution error: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Parse & Normalize Rotation Angle (90°, 180°, 270°, Clockwise, Counter-Clockwise)
   */
  private parseRotationAngle(input?: string | number): {
    isValid: boolean;
    normalizedClockwiseAngle?: number;
    error?: string;
  } {
    if (input === undefined || input === null || String(input).trim() === '') {
      return { isValid: false, error: 'Rotation angle parameter is required.' };
    }

    const rawStr = String(input).trim().toLowerCase();

    // Check direction indicators
    const isCounterClockwise =
      rawStr.includes('counter') ||
      rawStr.includes('ccw') ||
      rawStr.startsWith('-');

    // Clean numeric text
    const cleanNumberStr = rawStr.replace(/[^0-9]/g, '');

    let baseAngle = 90;
    if (cleanNumberStr.length > 0) {
      baseAngle = parseInt(cleanNumberStr, 10);
    } else if (
      !rawStr.includes('clockwise') &&
      !rawStr.includes('counter') &&
      rawStr !== 'cw' &&
      rawStr !== 'ccw'
    ) {
      return {
        isValid: false,
        error: `Reject invalid rotation angle "${input}". Supported rotation angles are 90°, 180°, 270°.`,
      };
    }

    // Only 90, 180, 270 are valid angles
    if (baseAngle !== 90 && baseAngle !== 180 && baseAngle !== 270) {
      return {
        isValid: false,
        error: `Reject invalid rotation angle "${input}". Supported rotation angles are 90°, 180°, 270°.`,
      };
    }

    // Convert to normalized clockwise angle in [90, 180, 270]
    let normalizedClockwiseAngle = baseAngle;
    if (isCounterClockwise) {
      normalizedClockwiseAngle = (360 - baseAngle) % 360;
    }

    return {
      isValid: true,
      normalizedClockwiseAngle,
    };
  }

  /**
   * Parse & Validate Target Page Numbers
   */
  private parsePagesInput(
    input: string | number | number[],
    totalPages: number
  ): { pages: number[]; errors: string[] } {
    const errors: string[] = [];
    const pages: number[] = [];
    const seenPages = new Set<number>();

    let rawElements: (string | number)[] = [];

    if (Array.isArray(input)) {
      rawElements = input;
    } else if (typeof input === 'number') {
      rawElements = [input];
    } else if (typeof input === 'string') {
      const trimmed = input.trim();

      // Check if JSON array string
      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        try {
          const parsedJson = JSON.parse(trimmed);
          if (Array.isArray(parsedJson)) {
            rawElements = parsedJson;
          } else {
            errors.push('Reject invalid page numbers format: JSON must be an array of page numbers.');
            return { pages: [], errors };
          }
        } catch {
          errors.push('Reject invalid page numbers format: Malformed JSON array.');
          return { pages: [], errors };
        }
      } else {
        // Split by comma, semicolon, space, or newline
        const parts = trimmed.split(/[,;\s\n]+/).filter(Boolean);

        for (const part of parts) {
          if (part.includes('-')) {
            const rangeParts = part.split('-').map((s) => s.trim());
            if (rangeParts.length === 2) {
              const start = parseInt(rangeParts[0], 10);
              const end = parseInt(rangeParts[1], 10);
              if (!isNaN(start) && !isNaN(end) && start <= end) {
                for (let p = start; p <= end; p++) {
                  rawElements.push(p);
                }
                continue;
              }
            }
          }
          rawElements.push(part);
        }
      }
    }

    if (rawElements.length === 0) {
      errors.push('No valid page numbers provided.');
      return { pages: [], errors };
    }

    for (const elem of rawElements) {
      const num = Number(elem);

      // 1. Reject invalid page numbers
      if (isNaN(num) || !Number.isInteger(num)) {
        errors.push(`Reject invalid page number: "${elem}" is not a valid integer.`);
        continue;
      }

      // 2. Reject pages outside document
      if (num < 1 || num > totalPages) {
        errors.push(
          `Reject page outside document: Page ${num} is out of bounds for document with ${totalPages} pages.`
        );
        continue;
      }

      // 3. Reject duplicate page numbers
      if (seenPages.has(num)) {
        errors.push(`Reject duplicate page numbers: Page ${num} is specified more than once.`);
        continue;
      }

      seenPages.add(num);
      pages.push(num);
    }

    return { pages, errors };
  }
}

export const rotateService = RotateService.getInstance();
