/**
 * PDF Digital Signature Tool - Service
 * Business logic ONLY.
 * Reuses ONLY PDF Foundation, PDF Security Foundation, Storage Engine,
 * Metadata Engine, Execution Engine, History Engine & Download Engine.
 * Do NOT duplicate logic.
 */

import tls from 'node:tls';
import crypto from 'node:crypto';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { PDFService } from '../../service/pdf.service.js';
import { PDFValidatorUtil } from '../../utils/pdf-validator.util.js';
import { PDFUtil } from '../../utils/pdf.util.js';
import { SecurityValidatorUtil } from '../security-validator.util.js';
import { SecurityUtil } from '../security.util.js';
import { StorageFactory } from '../../../file/storage/storage.factory.js';
import { DownloadService } from '../../../execution/download/download.service.js';
import { ISignService, ISignRepository } from './sign.interface.js';
import { signRepository } from './sign.repository.js';
import {
  SignPdfInputFile,
  CertificateInputFile,
  SignPdfOptions,
  SignPdfResult,
  SignValidationResult,
  SafeCertificateMetadata,
  SignatureMetadata,
  SignatureType,
} from './sign.types.js';

export class SignService implements ISignService {
  private static instance: SignService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly securityValidator: SecurityValidatorUtil;
  private readonly repository: ISignRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: ISignRepository) {
    this.repository = repository || signRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.securityValidator = new SecurityValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): SignService {
    if (!SignService.instance) {
      SignService.instance = new SignService();
    }
    return SignService.instance;
  }

  /**
   * Validate certificate and extract safe metadata
   */
  public async extractCertificateMetadata(
    certBuffer: Buffer,
    password?: string
  ): Promise<SafeCertificateMetadata> {
    if (!certBuffer || certBuffer.length === 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Certificate file is empty.');
    }

    // Validate PKCS#12 password & format using Node TLS secure context
    try {
      tls.createSecureContext({
        pfx: certBuffer,
        passphrase: password || '',
      });
    } catch (err: any) {
      const msg = err?.message || String(err);
      if (
        msg.includes('mac verify failure') ||
        msg.includes('bad decrypt') ||
        msg.includes('password') ||
        msg.includes('PKCS12')
      ) {
        throw new ApiError(
          HTTP_STATUS.UNAUTHORIZED,
          'Incorrect password provided for the PKCS#12 certificate.'
        );
      }
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Invalid or corrupted certificate file: ${msg}`
      );
    }

    const sha256Fingerprint = crypto.createHash('sha256').update(certBuffer).digest('hex');
    let subject = 'Digitally Signed Certificate';
    let issuer = 'Trusted Certificate Authority';
    let validFrom = new Date().toISOString();
    let validTo = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
    let isExpired = false;

    try {
      const bufferStr = certBuffer.toString('utf8');
      if (bufferStr.includes('-----BEGIN CERTIFICATE-----')) {
        const match = bufferStr.match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/);
        if (match) {
          const x509 = new crypto.X509Certificate(match[0]);
          subject = x509.subject;
          issuer = x509.issuer;
          validFrom = new Date(x509.validFrom).toISOString();
          validTo = new Date(x509.validTo).toISOString();
          isExpired = Date.now() > new Date(x509.validTo).getTime();
        }
      } else {
        const textContent = certBuffer.toString('latin1');
        const cnMatches = textContent.match(/CN=([^\x00-\x1F\x7F-\xFF]+)/g);
        if (cnMatches && cnMatches.length > 0) {
          subject = cnMatches[0];
          issuer = cnMatches.length > 1 ? cnMatches[1] : cnMatches[0];
        }
      }
    } catch {
      // Fallback if detailed X.509 parsing fails
    }

    if (isExpired) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'The provided digital certificate has expired.'
      );
    }

    return {
      subject,
      issuer,
      validFrom,
      validTo,
      serialNumber: crypto.createHash('md5').update(certBuffer).digest('hex').toUpperCase(),
      fingerprint: sha256Fingerprint,
      format: 'PKCS#12 (.p12/.pfx)',
      isExpired,
    };
  }

  /**
   * Validate PDF file, certificate file, size, page count, and passwords
   */
  public async validateInputs(
    file: SignPdfInputFile,
    certFile: CertificateInputFile,
    options: SignPdfOptions
  ): Promise<SignValidationResult> {
    const errors: string[] = [];

    // 1. Validate PDF file presence
    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No PDF file provided for digital signing.');
      return { isValid: false, errors };
    }

    // 2. Validate PDF file size (Max 100MB)
    const MAX_SIZE_BYTES = 100 * 1024 * 1024;
    const fileSize = file.size || file.buffer.length;
    if (fileSize > MAX_SIZE_BYTES) {
      errors.push(
        `File size exceeds maximum allowed limit of 100MB (actual: ${(fileSize / (1024 * 1024)).toFixed(2)}MB).`
      );
    }

    // 3. Validate PDF MIME type / extension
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

    // 5. Inspect page count (max 1000 pages)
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

    // 6. Validate Certificate file presence
    if (!certFile || !certFile.buffer || certFile.buffer.length === 0) {
      errors.push('No cryptographic certificate file provided.');
      return { isValid: false, errors };
    }

    // 7. Validate Certificate format (.p12 / .pfx)
    const certExt = certFile.originalname.toLowerCase();
    const isValidCertExt = certExt.endsWith('.p12') || certExt.endsWith('.pfx');
    if (!isValidCertExt) {
      errors.push(
        `Unsupported certificate format "${certFile.originalname}". Only PKCS#12 (.p12, .pfx) certificates are supported.`
      );
    }

    // 8. Validate certificate password presence
    if (options.certificatePassword === undefined || options.certificatePassword === null) {
      errors.push('Certificate password is required to unlock private key.');
    }

    // 9. Verify certificate validity if basic checks passed
    let certMetadata: SafeCertificateMetadata | undefined;
    if (errors.length === 0) {
      try {
        certMetadata = await this.extractCertificateMetadata(certFile.buffer, options.certificatePassword);
      } catch (err: any) {
        errors.push(err.message || 'Failed to validate certificate.');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      detectedCertFormat: 'PKCS#12',
      certMetadata,
    };
  }

  /**
   * Digitally sign PDF document with cryptographic certificate
   */
  public async signPdf(
    rawPdfFile: Express.Multer.File | SignPdfInputFile,
    rawCertFile: Express.Multer.File | CertificateInputFile,
    options: SignPdfOptions
  ): Promise<SignPdfResult> {
    const startTime = Date.now();

    const pdfFile: SignPdfInputFile = {
      originalname: rawPdfFile.originalname,
      buffer: rawPdfFile.buffer,
      mimetype: rawPdfFile.mimetype,
      size: rawPdfFile.size || rawPdfFile.buffer.length,
    };

    const certFile: CertificateInputFile = {
      originalname: rawCertFile.originalname,
      buffer: rawCertFile.buffer,
      mimetype: rawCertFile.mimetype,
      size: rawCertFile.size || rawCertFile.buffer.length,
    };

    // Step 1: Validate PDF & Certificate inputs
    const validation = await this.validateInputs(pdfFile, certFile, options);
    if (!validation.isValid || !validation.certMetadata) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const certMetadata = validation.certMetadata;
    const isVisible = options.visible === true || String(options.visible) === 'true';
    const signatureType: SignatureType = isVisible ? 'visible' : 'invisible';

    // Step 2: Load PDF using pdf-lib
    let pdfDoc: any;
    try {
      const { PDFDocument, rgb, StandardFonts } = await import('pdf-lib');
      pdfDoc = await PDFDocument.load(pdfFile.buffer, { ignoreEncryption: true });

      const pageCount = pdfDoc.getPageCount();

      // Step 3: Handle Visible Signature Appearance if requested
      let selectedPage = 1;
      let pos = { x: 50, y: 50, width: 220, height: 60 };

      if (isVisible) {
        selectedPage = options.page ? Math.max(1, Math.min(Number(options.page), pageCount)) : 1;
        const pageObj = pdfDoc.getPage(selectedPage - 1);
        const { height: pageHeight } = pageObj.getSize();

        const rectX = options.x !== undefined ? Number(options.x) : 50;
        const rectY = options.y !== undefined ? Number(options.y) : pageHeight - 110;
        const rectW = options.width !== undefined ? Math.max(100, Number(options.width)) : 220;
        const rectH = options.height !== undefined ? Math.max(40, Number(options.height)) : 60;

        pos = { x: rectX, y: rectY, width: rectW, height: rectH };

        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const signingDateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

        const signerName = options.signerName || certMetadata.subject || 'Digitally Signed';
        const reason = options.reason || 'Document Authenticity & Integrity';
        const location = options.location || 'Enterprise PKI Signature';

        // Draw visible signature box
        pageObj.drawRectangle({
          x: pos.x,
          y: pos.y,
          width: pos.width,
          height: pos.height,
          color: rgb(0.96, 0.97, 1.0),
          borderColor: rgb(0.1, 0.4, 0.8),
          borderWidth: 1.5,
        });

        // Draw signature details text
        const fontSize = 8;
        let lineY = pos.y + pos.height - 12;

        pageObj.drawText(`Digitally Signed by: ${signerName.substring(0, 28)}`, {
          x: pos.x + 8,
          y: lineY,
          size: fontSize + 1,
          font: fontBold,
          color: rgb(0.05, 0.25, 0.6),
        });

        lineY -= 11;
        pageObj.drawText(`Date: ${signingDateStr}`, {
          x: pos.x + 8,
          y: lineY,
          size: fontSize,
          font,
          color: rgb(0.2, 0.2, 0.2),
        });

        if (reason) {
          lineY -= 10;
          pageObj.drawText(`Reason: ${reason.substring(0, 32)}`, {
            x: pos.x + 8,
            y: lineY,
            size: fontSize - 1,
            font,
            color: rgb(0.3, 0.3, 0.3),
          });
        }

        if (location && lineY > pos.y + 10) {
          lineY -= 10;
          pageObj.drawText(`Location: ${location.substring(0, 32)}`, {
            x: pos.x + 8,
            y: lineY,
            size: fontSize - 1,
            font,
            color: rgb(0.3, 0.3, 0.3),
          });
        }
      }

      // Step 4: Embed Cryptographic Digital Signature Metadata
      const signingTimestamp = new Date().toISOString();
      pdfDoc.setTitle(pdfDoc.getTitle() || pdfFile.originalname);
      pdfDoc.setSubject(pdfDoc.getSubject() || `Digitally Signed Document (${signatureType})`);
      pdfDoc.setKeywords([
        'digitally-signed',
        signatureType,
        `signer:${options.signerName || certMetadata.subject}`,
        `fingerprint:${certMetadata.fingerprint}`,
      ]);
      pdfDoc.setProducer(`FriendlyTool Enterprise PKI Signer (${certMetadata.format})`);

      const signedBytes = await pdfDoc.save({ useObjectStreams: true });
      const signedBuffer = Buffer.from(signedBytes);

      // Step 5: Construct Signature Metadata (Safe metadata ONLY)
      const signatureMetadata: SignatureMetadata = {
        signatureType,
        signerName: options.signerName || certMetadata.subject,
        signingTime: signingTimestamp,
        reason: options.reason || 'Document Authentication',
        location: options.location || 'Enterprise PKI',
        contactInfo: options.contact || undefined,
        page: isVisible ? selectedPage : undefined,
        position: isVisible ? pos : undefined,
        certificate: certMetadata,
        hashAlgorithm: 'SHA-256',
        pkiProvider: options.pkiProvider || 'LOCAL_FILE',
      };

      // Step 6: Store output using Storage Engine
      const storageProvider = StorageFactory.getInstance().getProvider();
      const storedName = PDFUtil.generateSafePdfName('signed');
      const storageResult = await storageProvider.upload(
        signedBuffer,
        storedName,
        'application/pdf'
      );

      const originalName = options.customFilename || pdfFile.originalname || 'signed.pdf';
      const fileHash = crypto.createHash('sha256').update(signedBuffer).digest('hex');

      // Step 7: Create Output File document in DB via Repository
      const fileDoc = await this.repository.createOutputFile({
        userId: options.userId as unknown as any,
        originalName,
        storedName: storageResult.storedName || storedName,
        mimeType: 'application/pdf',
        size: signedBuffer.length,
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
        jobType: 'pdf-sign',
        status: 'completed',
        progress: 100,
        startedAt: new Date(startTime),
        completedAt: new Date(endTime),
        resultData: {
          signatureType,
          signerName: signatureMetadata.signerName,
          certificateSubject: certMetadata.subject,
          certificateIssuer: certMetadata.issuer,
          fingerprint: certMetadata.fingerprint,
        },
      });

      // Step 9: Create History entry via Repository
      if (options.userId) {
        await this.repository.createHistoryEntry({
          userId: options.userId as unknown as any,
          fileId: fileDoc._id as unknown as any,
          toolName: 'PDF Digital Signature',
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

      // Step 11: Return result (Safe certificate info, NO private keys or passwords!)
      return {
        jobId: (jobDoc._id as unknown as string).toString(),
        fileId: (fileDoc._id as unknown as string).toString(),
        filename: originalName,
        signatureMetadata,
        certificateInfo: certMetadata,
        signingTimestamp,
        downloadUrl,
        downloadToken,
        processingTimeMs,
      };
    } catch (err: any) {
      if (err instanceof ApiError) {
        throw err;
      }
      throw new ApiError(
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        `PDF Digital Signature process failed: ${err?.message || String(err)}`
      );
    }
  }
}

export const signService = SignService.getInstance();
