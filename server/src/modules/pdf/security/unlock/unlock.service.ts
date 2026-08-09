/**
 * Unlock PDF Tool - Service
 * Business logic ONLY.
 * Reuses existing PDF Foundation, PDF Security Foundation, Storage Engine,
 * Metadata Engine, Execution Engine, History Engine & Download Engine.
 * Do NOT duplicate logic.
 */

import crypto from 'crypto';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { PDFValidatorUtil } from '../../utils/pdf-validator.util.js';
import { PDFUtil } from '../../utils/pdf.util.js';
import { SecurityValidatorUtil } from '../security-validator.util.js';
import { SecurityUtil } from '../security.util.js';
import { SecurityMetadata } from '../security.types.js';
import { StorageFactory } from '../../../file/storage/storage.factory.js';
import { DownloadService } from '../../../execution/download/download.service.js';
import { IUnlockService, IUnlockRepository } from './unlock.interface.js';
import { unlockRepository } from './unlock.repository.js';
import {
  UnlockPdfInputFile,
  UnlockPdfOptions,
  UnlockPdfResult,
  UnlockValidationResult,
} from './unlock.types.js';

export class UnlockService implements IUnlockService {
  private static instance: UnlockService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly securityValidator: SecurityValidatorUtil;
  private readonly repository: IUnlockRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IUnlockRepository) {
    this.repository = repository || unlockRepository;
    this.pdfValidator = new PDFValidatorUtil();
    this.securityValidator = new SecurityValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): UnlockService {
    if (!UnlockService.instance) {
      UnlockService.instance = new UnlockService();
    }
    return UnlockService.instance;
  }

  /**
   * Validate input file, size, format, corruption, encryption status, and password requirement
   */
  public async validateInputs(
    file: UnlockPdfInputFile,
    options: UnlockPdfOptions
  ): Promise<UnlockValidationResult> {
    const errors: string[] = [];

    // 1. File existence check
    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No PDF file provided for password removal.');
      return { isValid: false, errors };
    }

    // 2. Maximum file size 100MB
    const MAX_SIZE_BYTES = 100 * 1024 * 1024;
    const fileSize = file.size || file.buffer.length;
    if (fileSize > MAX_SIZE_BYTES) {
      errors.push(
        `File size exceeds maximum allowed limit of 100MB (actual: ${(fileSize / (1024 * 1024)).toFixed(2)}MB).`
      );
    }

    // 3. File type application/pdf only
    const isPdfMime =
      file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdfMime) {
      errors.push(`"${file.originalname}" is not a valid PDF file (unsupported format: ${file.mimetype}).`);
      return { isValid: false, errors };
    }

    // 4. Reject corrupted PDF
    if (this.pdfValidator.isCorrupted(file.buffer)) {
      errors.push(`"${file.originalname}" is corrupted or has an invalid PDF structure.`);
      return { isValid: false, errors };
    }

    // 5. Verify document is encrypted & reject non-encrypted PDF
    const isEncrypted = this.pdfValidator.isEncrypted(file.buffer);
    if (!isEncrypted) {
      errors.push(`"${file.originalname}" is not encrypted. Only encrypted PDFs can be unlocked.`);
      return { isValid: false, errors };
    }

    // 6. Detect unsupported encryption
    const unsupportedCheck = await this.securityValidator.detectUnsupportedEncryption(file.buffer);
    if (unsupportedCheck.isUnsupported) {
      errors.push(unsupportedCheck.reason || 'Unsupported PDF encryption algorithm.');
    }

    // 7. Require password & reject missing password
    if (!options.password || options.password.trim() === '') {
      errors.push('Password is required to unlock an encrypted PDF document.');
    }

    const { algorithm } = await this.securityValidator.detectEncryptedPdf(file.buffer);

    return {
      isValid: errors.length === 0,
      errors,
      detectedEncryption: algorithm || 'Standard',
    };
  }

  /**
   * Unlock PDF document by verifying password and removing encryption
   */
  public async unlockPdf(
    rawFile: Express.Multer.File | UnlockPdfInputFile,
    options: UnlockPdfOptions
  ): Promise<UnlockPdfResult> {
    const startTime = Date.now();

    const file: UnlockPdfInputFile = {
      originalname: rawFile.originalname,
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype,
      size: rawFile.size || rawFile.buffer.length,
    };

    // Step 1: Validate inputs
    const validation = await this.validateInputs(file, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    // Step 2: Attempt to load and decrypt PDF using pdf-lib with provided password
    let pdfDoc: any;
    try {
      const { PDFDocument } = await import('pdf-lib');
      pdfDoc = await PDFDocument.load(file.buffer, { password: options.password });
    } catch (err: any) {
      const msg = err?.message || String(err);
      if (
        msg.includes('Password') ||
        msg.includes('password') ||
        msg.includes('encrypt') ||
        msg.includes('Encrypt') ||
        msg.includes('authenticate')
      ) {
        throw new ApiError(
          HTTP_STATUS.UNAUTHORIZED,
          'Incorrect password provided for the encrypted PDF document.'
        );
      }
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Failed to decrypt PDF document: ${msg}`
      );
    }

    // Step 3: Validate page count (max 1000 pages)
    const pageCount = pdfDoc.getPageCount();
    if (pageCount > 1000) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Document contains ${pageCount} pages, exceeding maximum allowed limit of 1000 pages.`
      );
    }
    if (pageCount <= 0) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Document contains no readable pages.'
      );
    }

    // Step 4: Save decrypted / unlocked PDF buffer
    const unlockedBytes = await pdfDoc.save({ useObjectStreams: true });
    const unlockedBuffer = Buffer.from(unlockedBytes);

    // Step 5: Construct security metadata for unlocked PDF
    const securityMetadata: SecurityMetadata = SecurityUtil.createSecurityMetadata(
      false,
      'NONE',
      {
        encryptionAlgorithm: undefined,
        hasUserPassword: false,
        hasOwnerPassword: false,
        permissions: SecurityUtil.normalizePermissions({
          printing: 'highResolution',
          modifying: true,
          copying: true,
          annotating: true,
          fillingForms: true,
          contentAccessibility: true,
          documentAssembly: true,
        }),
      }
    );

    // Step 6: Store output using Storage Engine
    const storageProvider = StorageFactory.getInstance().getProvider();
    const storedName = PDFUtil.generateSafePdfName('unlocked');
    const storageResult = await storageProvider.upload(
      unlockedBuffer,
      storedName,
      'application/pdf'
    );

    const originalName = options.customFilename || file.originalname || 'unlocked.pdf';
    const fileHash = crypto.createHash('sha256').update(unlockedBuffer).digest('hex');

    // Step 7: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options.userId as unknown as any,
      originalName,
      storedName: storageResult.storedName || storedName,
      mimeType: 'application/pdf',
      size: unlockedBuffer.length,
      storageProvider: (storageProvider.type as any) || 'local',
      cloudinaryUrl: storageResult.publicUrl || null,
      processingStatus: 'completed',
      status: 'processed',
      fileHash,
    });

    const endTime = Date.now();
    const processingTimeMs = endTime - startTime;

    // Step 8: Create ProcessingJob entry via Repository
    const jobDoc = await this.repository.createProcessingJob({
      userId: options.userId as unknown as any,
      outputFileId: fileDoc._id as unknown as any,
      jobType: 'pdf-unlock',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        detectedEncryption: validation.detectedEncryption,
        encryptionRemoved: true,
        pageCount,
      },
    });

    // Step 9: Create History entry via Repository
    if (options.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'PDF Unlock',
        status: 'completed',
        processingTime: processingTimeMs,
        ipAddress: options.ipAddress || null,
        device: options.device || null,
        browser: options.browser || null,
      });
    }

    // Step 10: Generate Download Token & Download URL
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

    // Step 11: Return result
    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: (fileDoc._id as unknown as string).toString(),
      filename: originalName,
      securityMetadata,
      encryptionRemoved: true,
      encryptionType: validation.detectedEncryption,
      downloadUrl,
      downloadToken,
      processingTimeMs,
    };
  }
}

export const unlockService = UnlockService.getInstance();
