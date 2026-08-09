/**
 * Image to PDF Converter Tool - Service
 * Business logic ONLY.
 * Reuses existing PDF Foundation, Storage Engine, Metadata Engine, Execution Engine, History Engine, Download Engine, Upload Engine, File Validator.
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
import { validateFile } from '../../file/utils/file-validator.util.js';
import { calculateSha256 } from '../../file/metadata/metadata.util.js';
import { IImageToPdfService, IImageToPdfRepository } from './image-to-pdf.interface.js';
import { imageToPdfRepository } from './image-to-pdf.repository.js';
import {
  ImageInputFile,
  ImageToPdfOptions,
  ImageToPdfResult,
  GeneratedPdfMetadata,
  DownloadInfo,
  ImageToPdfValidationResult,
  ImageToPdfPageSize,
  ImageToPdfOrientation,
  ImageToPdfMarginPreset,
  ImageToPdfFitMode,
} from './image-to-pdf.types.js';

const SUPPORTED_IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'tiff'];
const SUPPORTED_PAGE_SIZES: ImageToPdfPageSize[] = ['A4', 'A3', 'A5', 'Letter', 'Legal', 'Auto'];
const SUPPORTED_ORIENTATIONS: ImageToPdfOrientation[] = ['Portrait', 'Landscape', 'Auto'];
const SUPPORTED_FIT_MODES: ImageToPdfFitMode[] = ['Contain', 'Cover', 'Stretch', 'Original Size', 'Original'];

// Page size dimensions in points (1 in = 72 pt)
const PAGE_DIMENSIONS: Record<Exclude<ImageToPdfPageSize, 'Auto'>, [number, number]> = {
  A4: [595.28, 841.89],
  A3: [841.89, 1190.55],
  A5: [419.53, 595.28],
  Letter: [612.0, 792.0],
  Legal: [612.0, 1008.0],
};

const MARGIN_PRESETS: Record<Exclude<ImageToPdfMarginPreset, 'Custom'>, number> = {
  None: 0,
  Small: 12,
  Medium: 24,
  Large: 36,
};

export class ImageToPdfService implements IImageToPdfService {
  private static instance: ImageToPdfService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly repository: IImageToPdfRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IImageToPdfRepository) {
    this.repository = repository || imageToPdfRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): ImageToPdfService {
    if (!ImageToPdfService.instance) {
      ImageToPdfService.instance = new ImageToPdfService();
    }
    return ImageToPdfService.instance;
  }

  /**
   * Validate image input files, limits, parameters, and corruption/duplicate checks
   */
  public async validateInputs(
    files: ImageInputFile[],
    options: ImageToPdfOptions
  ): Promise<ImageToPdfValidationResult> {
    const errors: string[] = [];

    // 1. Validate file presence
    if (!files || !Array.isArray(files) || files.length === 0) {
      errors.push('No image files provided for PDF conversion.');
      return { isValid: false, errors };
    }

    // 2. Validate max image count (Limit: 100)
    if (files.length > 100) {
      errors.push(`Maximum allowed image count is 100. Received ${files.length} images.`);
    }

    // 3. Validate total upload size (Limit: 100MB)
    const MAX_TOTAL_BYTES = 100 * 1024 * 1024;
    const totalSizeBytes = files.reduce((acc, f) => acc + (f.size || f.buffer?.length || 0), 0);
    if (totalSizeBytes > MAX_TOTAL_BYTES) {
      errors.push(
        `Total upload size exceeds 100MB limit (actual: ${(totalSizeBytes / (1024 * 1024)).toFixed(2)}MB).`
      );
    }

    // 4. Validate image formats, corruption, and duplicates
    const seenHashes = new Set<string>();

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file || !file.buffer || file.buffer.length === 0) {
        errors.push(`File #${i + 1} (${file?.originalname || 'unnamed'}) is empty or missing buffer.`);
        continue;
      }

      // Format validation via File Validator
      const valResult = validateFile(file, {
        allowedExtensions: SUPPORTED_IMAGE_EXTENSIONS as any,
        maxSizeBytes: MAX_TOTAL_BYTES,
      });

      if (!valResult.isValid) {
        errors.push(`File "${file.originalname}" rejected: ${valResult.error}`);
        continue;
      }

      // Check for duplicate images via SHA-256
      const fileHash = calculateSha256(file.buffer);
      if (seenHashes.has(fileHash)) {
        errors.push(`Duplicate image detected: "${file.originalname}" is identical to another uploaded image.`);
      } else {
        seenHashes.add(fileHash);
      }
    }

    // 5. Validate Page Size
    const rawPageSize = (options.pageSize || 'A4').toString().trim();
    const matchedSize = SUPPORTED_PAGE_SIZES.find(
      (s) => s.toLowerCase() === rawPageSize.toLowerCase()
    );
    if (!matchedSize) {
      errors.push(`Invalid page size "${options.pageSize}". Allowed: ${SUPPORTED_PAGE_SIZES.join(', ')}.`);
    }

    // 6. Validate Orientation
    const rawOrientation = (options.orientation || 'Portrait').toString().trim();
    const matchedOrientation = SUPPORTED_ORIENTATIONS.find(
      (o) => o.toLowerCase() === rawOrientation.toLowerCase()
    );
    if (!matchedOrientation) {
      errors.push(
        `Invalid orientation "${options.orientation}". Allowed: ${SUPPORTED_ORIENTATIONS.join(', ')}.`
      );
    }

    // 7. Validate Margin
    let normalizedMarginPreset: ImageToPdfMarginPreset = 'None';
    let normalizedMarginPt = 0;

    const rawMargin = options.margin !== undefined ? options.margin : 'None';
    if (typeof rawMargin === 'number') {
      if (rawMargin < 0 || rawMargin > 100) {
        errors.push(`Invalid custom margin value ${rawMargin}pt. Must be between 0 and 100.`);
      } else {
        normalizedMarginPreset = 'Custom';
        normalizedMarginPt = rawMargin;
      }
    } else {
      const marginStr = String(rawMargin).trim();
      const presetKey = Object.keys(MARGIN_PRESETS).find(
        (k) => k.toLowerCase() === marginStr.toLowerCase()
      ) as keyof typeof MARGIN_PRESETS | undefined;

      if (presetKey) {
        normalizedMarginPreset = presetKey as ImageToPdfMarginPreset;
        normalizedMarginPt = MARGIN_PRESETS[presetKey];
      } else {
        const parsed = parseFloat(marginStr);
        if (!isNaN(parsed) && parsed >= 0 && parsed <= 100) {
          normalizedMarginPreset = 'Custom';
          normalizedMarginPt = parsed;
        } else {
          errors.push(`Invalid margin value "${options.margin}". Allowed presets: None, Small, Medium, Large, or numeric 0-100.`);
        }
      }
    }

    // 8. Validate Fit Mode
    const rawFit = (options.fit || 'Contain').toString().trim();
    const matchedFit = SUPPORTED_FIT_MODES.find(
      (f) => f.toLowerCase() === rawFit.toLowerCase()
    );
    if (!matchedFit) {
      errors.push(
        `Invalid fit mode "${options.fit}". Allowed: Contain, Cover, Stretch, Original Size.`
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
      normalizedPageSize: matchedSize,
      normalizedOrientation: matchedOrientation,
      normalizedMarginPreset,
      normalizedMarginPt,
      normalizedFitMode: matchedFit === 'Original' ? 'Original Size' : matchedFit,
    };
  }

  /**
   * Convert multiple image files into a single PDF document
   */
  public async convertImagesToPdf(
    rawFiles: (Express.Multer.File | ImageInputFile)[],
    options: ImageToPdfOptions
  ): Promise<ImageToPdfResult> {
    const startTime = Date.now();

    // Map input files
    const inputFiles: ImageInputFile[] = rawFiles.map((f) => ({
      originalname: f.originalname || 'image.png',
      buffer: f.buffer,
      mimetype: f.mimetype || 'image/png',
      size: f.size || f.buffer.length,
    }));

    // Perform strict validation
    const validation = await this.validateInputs(inputFiles, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' ')}`
      );
    }

    const pageSize = validation.normalizedPageSize!;
    const orientation = validation.normalizedOrientation!;
    const margin = validation.normalizedMarginPt!;
    const fitMode = validation.normalizedFitMode!;

    // Create new PDF Document
    const pdfDoc = await PDFDocument.create();

    // Sort images by upload order (maintained by input array)
    for (let i = 0; i < inputFiles.length; i++) {
      const imgFile = inputFiles[i];

      let embeddedImage: any;
      try {
        const isPng =
          imgFile.mimetype === 'image/png' || imgFile.originalname.toLowerCase().endsWith('.png');
        if (isPng) {
          embeddedImage = await pdfDoc.embedPng(imgFile.buffer);
        } else {
          try {
            embeddedImage = await pdfDoc.embedJpg(imgFile.buffer);
          } catch {
            embeddedImage = await pdfDoc.embedPng(imgFile.buffer);
          }
        }
      } catch (err: any) {
        throw new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          `Failed to process or embed image file "${imgFile.originalname}". Image structure may be corrupted.`
        );
      }

      const imgWidth = embeddedImage.width;
      const imgHeight = embeddedImage.height;

      // Determine Page Dimensions
      let pageW = 0;
      let pageH = 0;

      if (pageSize === 'Auto') {
        pageW = imgWidth + 2 * margin;
        pageH = imgHeight + 2 * margin;
      } else {
        const baseDim = PAGE_DIMENSIONS[pageSize];
        let [w, h] = baseDim;

        if (orientation === 'Landscape') {
          if (w < h) [w, h] = [h, w];
        } else if (orientation === 'Portrait') {
          if (w > h) [w, h] = [h, w];
        } else {
          // Auto orientation based on image aspect ratio
          if (imgWidth > imgHeight && w < h) {
            [w, h] = [h, w];
          } else if (imgWidth <= imgHeight && w > h) {
            [w, h] = [h, w];
          }
        }

        pageW = w;
        pageH = h;
      }

      // Printable dimensions
      const printW = Math.max(1, pageW - 2 * margin);
      const printH = Math.max(1, pageH - 2 * margin);

      let targetW = imgWidth;
      let targetH = imgHeight;
      let x = margin;
      let y = margin;

      if (fitMode === 'Contain') {
        const scale = Math.min(printW / imgWidth, printH / imgHeight);
        targetW = imgWidth * scale;
        targetH = imgHeight * scale;
        x = margin + (printW - targetW) / 2;
        y = margin + (printH - targetH) / 2;
      } else if (fitMode === 'Cover') {
        const scale = Math.max(printW / imgWidth, printH / imgHeight);
        targetW = imgWidth * scale;
        targetH = imgHeight * scale;
        x = margin + (printW - targetW) / 2;
        y = margin + (printH - targetH) / 2;
      } else if (fitMode === 'Stretch') {
        targetW = printW;
        targetH = printH;
        x = margin;
        y = margin;
      } else if (fitMode === 'Original Size' || fitMode === 'Original') {
        if (imgWidth > printW || imgHeight > printH) {
          const scale = Math.min(printW / imgWidth, printH / imgHeight);
          targetW = imgWidth * scale;
          targetH = imgHeight * scale;
        } else {
          targetW = imgWidth;
          targetH = imgHeight;
        }
        x = margin + (printW - targetW) / 2;
        y = margin + (printH - targetH) / 2;
      }

      // Add page to PDF
      const page = pdfDoc.addPage([pageW, pageH]);
      page.drawImage(embeddedImage, {
        x,
        y,
        width: targetW,
        height: targetH,
      });
    }

    // Save generated PDF buffer
    const pdfBytes = await pdfDoc.save();
    const pdfBuffer = Buffer.from(pdfBytes);
    const outputFilename = PDFUtil.generateOutputFilename(
      options.customFilename || 'images-converted.pdf'
    );

    // Save output using Storage Engine
    const storageEngine = StorageFactory.getStorageEngine();
    const uploadResult = await storageEngine.upload(pdfBuffer, outputFilename, 'application/pdf');

    // Extract PDF metadata
    const pdfMetadata = await this.pdfService.extractMetadata(pdfBuffer);
    const sha256Hash = calculateSha256(pdfBuffer);

    // Save File document
    const fileDoc = await this.repository.createOutputFile({
      fileName: uploadResult.filename,
      originalName: outputFilename,
      mimeType: 'application/pdf',
      size: pdfBuffer.length,
      storagePath: uploadResult.path,
      storageProvider: uploadResult.provider || 'LOCAL',
      hash: sha256Hash,
      status: 'ACTIVE',
      userId: options.userId ? (options.userId as any) : undefined,
    });

    const fileId = String(fileDoc._id || fileDoc.id || crypto.randomUUID());

    // Save ProcessingJob document
    const jobDoc = await this.repository.createProcessingJob({
      toolType: 'IMAGE_TO_PDF' as any,
      status: 'COMPLETED',
      inputFileIds: [],
      outputFileId: fileDoc._id as any,
      parameters: {
        imageCount: inputFiles.length,
        pageSize,
        orientation,
        margin,
        fitMode,
      },
      executionTimeMs: Date.now() - startTime,
      userId: options.userId ? (options.userId as any) : undefined,
    });

    const jobId = String(jobDoc._id || jobDoc.id || crypto.randomUUID());

    // Save History document
    await this.repository.createHistoryEntry({
      userId: options.userId ? (options.userId as any) : undefined,
      toolType: 'IMAGE_TO_PDF' as any,
      jobId: jobDoc._id as any,
      inputFileIds: [],
      outputFileId: fileDoc._id as any,
      ipAddress: options.ipAddress,
      device: options.device,
      browser: options.browser,
    });

    // Generate secure download token
    const downloadToken = await this.downloadService.generateDownloadToken({
      fileId,
      filename: uploadResult.filename,
      userId: options.userId,
    });
    const downloadUrl = `/api/v1/download/token/${downloadToken}`;

    const downloadInfo: DownloadInfo = {
      fileId,
      filename: uploadResult.filename,
      downloadUrl,
      downloadToken,
    };

    const generatedPdfMetadata: GeneratedPdfMetadata = {
      fileId,
      filename: uploadResult.filename,
      size: pdfBuffer.length,
      mimeType: 'application/pdf',
      pageCount: pdfMetadata.pageCount,
      pageSize,
      orientation,
      fitMode,
      margin,
      hash: sha256Hash,
    };

    return {
      jobId,
      fileId,
      filename: outputFilename,
      downloadUrl,
      downloadToken,
      imageCount: inputFiles.length,
      generatedPdfMetadata,
      downloadInformation: downloadInfo,
      processingTimeMs: Date.now() - startTime,
    };
  }
}

export const imageToPdfService = ImageToPdfService.getInstance();
