/**
 * Lock PDF Tool - Service
 * Business logic ONLY.
 * Reuses existing PDF Foundation, PDF Security Foundation, Storage Engine,
 * Metadata Engine, Execution Engine, History Engine & Download Engine.
 * Do NOT duplicate logic.
 */

import crypto from 'crypto';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { PDFService } from '../../service/pdf.service.js';
import { PDFValidatorUtil } from '../../utils/pdf-validator.util.js';
import { PDFUtil } from '../../utils/pdf.util.js';
import { SecurityValidatorUtil } from '../security-validator.util.js';
import { SecurityUtil } from '../security.util.js';
import { PDFSecurityService } from '../security.service.js';
import { PermissionOptions, EncryptionLevel, SecurityMetadata } from '../security.types.js';
import { StorageFactory } from '../../../file/storage/storage.factory.js';
import { DownloadService } from '../../../execution/download/download.service.js';
import { ILockService, ILockRepository } from './lock.interface.js';
import { lockRepository } from './lock.repository.js';
import {
  LockPdfInputFile,
  LockPdfOptions,
  LockPdfResult,
  LockValidationResult,
  LockPdfPermissions,
} from './lock.types.js';

export class LockService implements ILockService {
  private static instance: LockService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly securityValidator: SecurityValidatorUtil;
  private readonly securityService: PDFSecurityService;
  private readonly repository: ILockRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: ILockRepository) {
    this.repository = repository || lockRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.securityValidator = new SecurityValidatorUtil();
    this.securityService = new PDFSecurityService();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): LockService {
    if (!LockService.instance) {
      LockService.instance = new LockService();
    }
    return LockService.instance;
  }

  /**
   * Validate input file, password strength, encryption, and permission settings
   */
  public async validateInputs(
    file: LockPdfInputFile,
    options: LockPdfOptions
  ): Promise<LockValidationResult> {
    const errors: string[] = [];

    // 1. File existence & basic checks
    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No PDF file provided for password protection.');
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

    // 5. Reject already encrypted PDF (unless overwrite option enabled)
    const isEncrypted = this.pdfValidator.isEncrypted(file.buffer);
    if (isEncrypted && !options.overwrite) {
      errors.push(
        `"${file.originalname}" is already encrypted/password-protected. Enable overwrite option to protect again.`
      );
      return { isValid: false, errors };
    }

    // Inspect page count (max 1000 pages)
    try {
      const metadata = await this.pdfService.extractMetadata(file.buffer);
      if (metadata.pageCount > 1000) {
        errors.push(`Document contains ${metadata.pageCount} pages, exceeding maximum allowed limit of 1000 pages.`);
      }
      if (metadata.pageCount <= 0) {
        errors.push('Document contains no readable pages.');
      }
    } catch {
      errors.push('Failed to inspect PDF page count and metadata.');
    }

    // 6. Validate Password
    const password = options.password;
    if (!password || password.trim() === '') {
      errors.push('Password cannot be empty.');
    } else {
      if (password.length < 8) {
        errors.push('Password must be at least 8 characters long.');
      }
      if (password.length > 128) {
        errors.push('Password cannot exceed 128 characters.');
      }
      if (!/[A-Z]/.test(password)) {
        errors.push('Password must contain at least one uppercase letter (A-Z).');
      }
      if (!/[a-z]/.test(password)) {
        errors.push('Password must contain at least one lowercase letter (a-z).');
      }
      if (!/[0-9]/.test(password)) {
        errors.push('Password must contain at least one number (0-9).');
      }
      if (!/[^A-Za-z0-9]/.test(password)) {
        errors.push('Password must contain at least one special character.');
      }
    }

    // 7. Validate Encryption Type
    let normalizedEncryption: 'AES_128' | 'AES_256' = 'AES_256';
    if (options.encryption) {
      const rawEnc = String(options.encryption).trim().toUpperCase().replace('-', '_');
      if (rawEnc === 'AES_128' || rawEnc === 'AES128') {
        normalizedEncryption = 'AES_128';
      } else if (rawEnc === 'AES_256' || rawEnc === 'AES256') {
        normalizedEncryption = 'AES_256';
      } else {
        errors.push(
          `Unsupported encryption algorithm "${options.encryption}". Supported algorithms are AES-128 and AES-256.`
        );
      }
    }

    // 8. Validate Permission settings
    const normalizedPermissions = this.normalizeLockPermissions(options.permissions);

    return {
      isValid: errors.length === 0,
      errors,
      normalizedEncryption,
      normalizedPermissions,
    };
  }

  /**
   * Lock PDF with Password Protection & Encryption
   */
  public async lockPdf(
    rawFile: Express.Multer.File | LockPdfInputFile,
    options: LockPdfOptions
  ): Promise<LockPdfResult> {
    const startTime = Date.now();

    const file: LockPdfInputFile = {
      originalname: rawFile.originalname,
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype,
      size: rawFile.size || rawFile.buffer.length,
    };

    // Step 1: Validate inputs
    const validation = await this.validateInputs(file, options);
    if (!validation.isValid || !validation.normalizedEncryption || !validation.normalizedPermissions) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const encryptionLevel = validation.normalizedEncryption;
    const permissions = validation.normalizedPermissions;

    // Step 2: Apply encryption using pdf-lib
    const encryptedBuffer = await this.performPdfEncryption(
      file.buffer,
      options.password,
      options.ownerPassword,
      permissions
    );

    // Step 3: Extract metadata of secured PDF
    const securityMetadata: SecurityMetadata = SecurityUtil.createSecurityMetadata(
      true,
      encryptionLevel as EncryptionLevel,
      {
        encryptionAlgorithm: encryptionLevel === 'AES_256' ? 'AES-256' : 'AES-128',
        hasUserPassword: true,
        hasOwnerPassword: Boolean(options.ownerPassword),
        permissions,
      }
    );

    // Step 4: Store output using Storage Engine
    const storageProvider = StorageFactory.getInstance().getProvider();
    const storedName = PDFUtil.generateSafePdfName('locked');
    const storageResult = await storageProvider.upload(
      encryptedBuffer,
      storedName,
      'application/pdf'
    );

    const originalName = options.customFilename || file.originalname || 'locked.pdf';
    const fileHash = crypto.createHash('sha256').update(encryptedBuffer).digest('hex');

    // Step 5: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options.userId as unknown as any,
      originalName,
      storedName: storageResult.storedName || storedName,
      mimeType: 'application/pdf',
      size: encryptedBuffer.length,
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
      jobType: 'pdf-lock',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        encryptionLevel,
        hasOwnerPassword: Boolean(options.ownerPassword),
        permissions,
      },
    });

    // Step 7: Create History entry via Repository
    if (options.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'PDF Lock',
        status: 'completed',
        processingTime: processingTimeMs,
        ipAddress: options.ipAddress || null,
        device: options.device || null,
        browser: options.browser || null,
      });
    }

    // Step 8: Generate Download Token & Download URL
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

    // Step 9: Return result
    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: (fileDoc._id as unknown as string).toString(),
      filename: originalName,
      securityMetadata,
      encryptionType: encryptionLevel === 'AES_256' ? 'AES-256' : 'AES-128',
      permissions,
      downloadUrl,
      downloadToken,
      processingTimeMs,
    };
  }

  /**
   * Perform PDF encryption using pdf-lib
   */
  private async performPdfEncryption(
    buffer: Buffer,
    userPassword: string,
    ownerPassword?: string,
    permissions?: PermissionOptions
  ): Promise<Buffer> {
    try {
      const { PDFDocument } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });

      const perms = SecurityUtil.normalizePermissions(permissions);

      pdfDoc.encrypt({
        userPassword,
        ownerPassword: ownerPassword || userPassword,
        permissions: {
          printing: perms.printing,
          modifying: perms.modifying,
          copying: perms.copying,
          annotating: perms.annotating,
          fillingForms: perms.fillingForms,
          contentAccessibility: perms.contentAccessibility,
          documentAssembly: perms.documentAssembly,
        },
      });

      const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
      return Buffer.from(pdfBytes);
    } catch (err) {
      throw new ApiError(
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        `PDF encryption error: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Helper to normalize Lock permissions from input
   */
  private normalizeLockPermissions(
    input?: LockPdfPermissions | Partial<PermissionOptions>
  ): PermissionOptions {
    if (!input) {
      return SecurityUtil.normalizePermissions({
        printing: 'highResolution',
        modifying: false,
        copying: false,
        annotating: false,
        fillingForms: false,
        contentAccessibility: true,
        documentAssembly: false,
      });
    }

    const printVal = (input as LockPdfPermissions).print;
    let printing: 'none' | 'lowResolution' | 'highResolution' = 'none';

    if (typeof printVal === 'boolean') {
      printing = printVal ? 'highResolution' : 'none';
    } else if (typeof printVal === 'string') {
      const p = printVal.toLowerCase();
      if (p === 'true' || p === 'highresolution' || p === 'high') printing = 'highResolution';
      else if (p === 'lowresolution' || p === 'low') printing = 'lowResolution';
      else printing = 'none';
    } else if ((input as PermissionOptions).printing) {
      printing = (input as PermissionOptions).printing!;
    }

    const copy =
      (input as LockPdfPermissions).copy ??
      (input as LockPdfPermissions).extractContent ??
      (input as PermissionOptions).copying ??
      false;

    const modify =
      (input as LockPdfPermissions).modify ?? (input as PermissionOptions).modifying ?? false;

    const annotate =
      (input as LockPdfPermissions).annotate ?? (input as PermissionOptions).annotating ?? false;

    const fillForms =
      (input as LockPdfPermissions).fillForms ?? (input as PermissionOptions).fillingForms ?? false;

    const accessibility =
      (input as LockPdfPermissions).accessibility ??
      (input as PermissionOptions).contentAccessibility ??
      true;

    return SecurityUtil.normalizePermissions({
      printing,
      modifying: Boolean(modify),
      copying: Boolean(copy),
      annotating: Boolean(annotate),
      fillingForms: Boolean(fillForms),
      contentAccessibility: Boolean(accessibility),
      documentAssembly: Boolean(modify),
    });
  }
}

export const lockService = LockService.getInstance();
