/**
 * Watermark PDF Tool - Service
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
import { IWatermarkService, IWatermarkRepository } from './watermark.interface.js';
import { watermarkRepository } from './watermark.repository.js';
import {
  InputPdfFile,
  InputImageFile,
  WatermarkPdfOptions,
  WatermarkPdfResult,
  WatermarkValidationResult,
  WatermarkType,
  TextWatermarkOptions,
  ImageWatermarkOptions,
  WatermarkPositionPreset,
} from './watermark.types.js';

export class WatermarkService implements IWatermarkService {
  private static instance: WatermarkService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly repository: IWatermarkRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IWatermarkRepository) {
    this.repository = repository || watermarkRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): WatermarkService {
    if (!WatermarkService.instance) {
      WatermarkService.instance = new WatermarkService();
    }
    return WatermarkService.instance;
  }

  /**
   * Validate PDF file, watermark options, image format, opacity, font size, and page selections
   */
  public async validateInputs(
    pdfFile: InputPdfFile,
    options: WatermarkPdfOptions
  ): Promise<WatermarkValidationResult> {
    const errors: string[] = [];

    // 1. Check PDF File presence & size limit (100MB)
    if (!pdfFile || !pdfFile.buffer || pdfFile.buffer.length === 0) {
      errors.push('No PDF file provided for watermarking.');
      return { isValid: false, errors };
    }

    const MAX_SIZE_BYTES = 100 * 1024 * 1024; // 100MB
    const fileSize = pdfFile.size || pdfFile.buffer.length;
    if (fileSize > MAX_SIZE_BYTES) {
      errors.push(
        `File size exceeds maximum allowed limit of 100MB (actual: ${(fileSize / (1024 * 1024)).toFixed(2)}MB).`
      );
    }

    // 2. Only application/pdf
    const isPdfMime =
      pdfFile.mimetype === 'application/pdf' || pdfFile.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdfMime) {
      errors.push(`"${pdfFile.originalname}" is not a valid PDF file (unsupported format: ${pdfFile.mimetype}).`);
      return { isValid: false, errors };
    }

    // 3. Reject corrupted PDF
    if (this.pdfValidator.isCorrupted(pdfFile.buffer)) {
      errors.push(`"${pdfFile.originalname}" is corrupted or has an invalid PDF structure.`);
      return { isValid: false, errors };
    }

    // 4. Reject encrypted PDF
    if (this.pdfValidator.isEncrypted(pdfFile.buffer)) {
      errors.push(`"${pdfFile.originalname}" is encrypted or password-protected. Encrypted PDFs cannot be watermarked.`);
      return { isValid: false, errors };
    }

    // Extract PDF metadata to check total page count
    let totalPages = 0;
    try {
      const metadata = await this.pdfService.extractMetadata(pdfFile.buffer);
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

    // 6. Validate Watermark Type
    const rawType = (options.watermarkType || 'text').toString().toLowerCase().trim();
    if (rawType !== 'text' && rawType !== 'image') {
      errors.push(`Invalid watermark type "${options.watermarkType}". Supported types are "text" and "image".`);
      return { isValid: false, errors };
    }
    const normalizedType: WatermarkType = rawType as WatermarkType;

    let normalizedOpacity = 0.5; // Default 50% opacity
    let normalizedFontSize = 36;
    let normalizedFontColor = { r: 0, g: 0, b: 0 };
    let normalizedRotation = 45;
    let normalizedScale = 1.0;
    let normalizedWidth: number | undefined;
    let normalizedHeight: number | undefined;

    // 7. Validate Specific Watermark Type Options
    if (normalizedType === 'text') {
      const textOpts: TextWatermarkOptions = options.textOptions || {
        text: (options as any).text || '',
        fontSize: (options as any).fontSize,
        fontColor: (options as any).fontColor,
        opacity: (options as any).opacity,
        rotation: (options as any).rotation,
        bold: (options as any).bold,
        italic: (options as any).italic,
        underline: (options as any).underline,
        alignment: (options as any).alignment,
        x: (options as any).x,
        y: (options as any).y,
        position: (options as any).position,
      };

      if (!textOpts.text || String(textOpts.text).trim() === '') {
        errors.push('Watermark text cannot be empty for text watermark.');
      }

      // Reject invalid font size
      if (textOpts.fontSize !== undefined && textOpts.fontSize !== null && String(textOpts.fontSize).trim() !== '') {
        const parsedSize = Number(textOpts.fontSize);
        if (isNaN(parsedSize) || parsedSize <= 0 || parsedSize > 500) {
          errors.push(`Reject invalid font size "${textOpts.fontSize}". Font size must be a positive number between 1 and 500.`);
        } else {
          normalizedFontSize = parsedSize;
        }
      }

      // Reject invalid opacity
      const opacityVal = textOpts.opacity !== undefined ? textOpts.opacity : (options as any).opacity;
      if (opacityVal !== undefined && opacityVal !== null && String(opacityVal).trim() !== '') {
        const parsedOpacity = Number(opacityVal);
        if (isNaN(parsedOpacity) || parsedOpacity < 0 || parsedOpacity > 100) {
          errors.push(`Reject invalid opacity "${opacityVal}". Opacity must be a value between 0 and 100.`);
        } else {
          normalizedOpacity = parsedOpacity / 100;
        }
      }

      // Parse Font Color
      if (textOpts.fontColor) {
        normalizedFontColor = this.parseHexColor(String(textOpts.fontColor));
      }

      // Parse Rotation Angle
      const rotVal = textOpts.rotation !== undefined ? textOpts.rotation : (options as any).rotation;
      if (rotVal !== undefined && rotVal !== null && String(rotVal).trim() !== '') {
        const parsedRot = Number(rotVal);
        if (isNaN(parsedRot)) {
          errors.push(`Reject invalid rotation angle "${rotVal}". Rotation must be a valid numeric angle in degrees.`);
        } else {
          normalizedRotation = parsedRot;
        }
      }
    } else if (normalizedType === 'image') {
      const imgOpts: ImageWatermarkOptions = options.imageOptions || {
        scale: (options as any).scale,
        width: (options as any).width,
        height: (options as any).height,
        opacity: (options as any).opacity,
        rotation: (options as any).rotation,
        x: (options as any).x,
        y: (options as any).y,
        position: (options as any).position,
      };

      const imgFile = options.imageFile;
      if (!imgFile || !imgFile.buffer || imgFile.buffer.length === 0) {
        errors.push('An image file is required for image watermark.');
      } else {
        // Reject invalid image format: PNG, JPG, JPEG, WEBP
        const isValidFormat = this.isValidImageFormat(imgFile);
        if (!isValidFormat) {
          errors.push(
            `Reject invalid image format "${imgFile.mimetype || imgFile.originalname}". Supported image formats are PNG, JPG, JPEG, WEBP.`
          );
        }
      }

      // Reject invalid opacity
      const opacityVal = imgOpts.opacity !== undefined ? imgOpts.opacity : (options as any).opacity;
      if (opacityVal !== undefined && opacityVal !== null && String(opacityVal).trim() !== '') {
        const parsedOpacity = Number(opacityVal);
        if (isNaN(parsedOpacity) || parsedOpacity < 0 || parsedOpacity > 100) {
          errors.push(`Reject invalid opacity "${opacityVal}". Opacity must be a value between 0 and 100.`);
        } else {
          normalizedOpacity = parsedOpacity / 100;
        }
      }

      // Parse Scale, Width, Height
      if (imgOpts.scale !== undefined && String(imgOpts.scale).trim() !== '') {
        const parsedScale = Number(imgOpts.scale);
        if (isNaN(parsedScale) || parsedScale <= 0) {
          errors.push(`Reject invalid image scale "${imgOpts.scale}". Scale must be a positive number.`);
        } else {
          normalizedScale = parsedScale;
        }
      }

      if (imgOpts.width !== undefined && String(imgOpts.width).trim() !== '') {
        const parsedW = Number(imgOpts.width);
        if (isNaN(parsedW) || parsedW <= 0) {
          errors.push(`Reject invalid image width "${imgOpts.width}". Width must be a positive number.`);
        } else {
          normalizedWidth = parsedW;
        }
      }

      if (imgOpts.height !== undefined && String(imgOpts.height).trim() !== '') {
        const parsedH = Number(imgOpts.height);
        if (isNaN(parsedH) || parsedH <= 0) {
          errors.push(`Reject invalid image height "${imgOpts.height}". Height must be a positive number.`);
        } else {
          normalizedHeight = parsedH;
        }
      }

      // Parse Rotation
      const rotVal = imgOpts.rotation !== undefined ? imgOpts.rotation : (options as any).rotation;
      if (rotVal !== undefined && rotVal !== null && String(rotVal).trim() !== '') {
        const parsedRot = Number(rotVal);
        if (isNaN(parsedRot)) {
          errors.push(`Reject invalid rotation angle "${rotVal}". Rotation must be a valid numeric angle in degrees.`);
        } else {
          normalizedRotation = parsedRot;
        }
      }
    }

    // 8. Validate Page Placement & Numbers
    const pageParseResult = this.parsePlacementPages(
      options.placement,
      options.pages,
      options.applyToAll,
      totalPages
    );
    if (pageParseResult.errors.length > 0) {
      errors.push(...pageParseResult.errors);
    }

    return {
      isValid: errors.length === 0,
      errors,
      normalizedType,
      normalizedPages: pageParseResult.pages,
      normalizedOpacity,
      normalizedFontSize,
      normalizedFontColor,
      normalizedRotation,
      normalizedScale,
      normalizedWidth,
      normalizedHeight,
    };
  }

  /**
   * Apply watermark to specified pages in input PDF
   */
  public async applyWatermark(
    rawPdfFile: Express.Multer.File | InputPdfFile,
    options: WatermarkPdfOptions
  ): Promise<WatermarkPdfResult> {
    const startTime = Date.now();

    const normalizedPdf: InputPdfFile = {
      originalname: rawPdfFile.originalname,
      buffer: rawPdfFile.buffer,
      mimetype: rawPdfFile.mimetype,
      size: rawPdfFile.size || rawPdfFile.buffer.length,
    };

    // Step 1: Validate inputs
    const validation = await this.validateInputs(normalizedPdf, options);
    if (!validation.isValid || !validation.normalizedPages || !validation.normalizedType) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const pagesToWatermark = validation.normalizedPages;
    const watermarkType = validation.normalizedType;

    // Step 2: Apply Watermark using pdf-lib
    const watermarkedBuffer = await this.performWatermarking(
      normalizedPdf.buffer,
      watermarkType,
      pagesToWatermark,
      options,
      validation
    );

    // Step 3: Extract metadata of output PDF
    const metadata = await this.pdfService.extractMetadata(watermarkedBuffer);

    // Step 4: Store output using existing Storage Engine
    const storageProvider = StorageFactory.getInstance().getProvider();
    const storedName = PDFUtil.generateSafePdfName('watermarked');
    const storageResult = await storageProvider.upload(
      watermarkedBuffer,
      storedName,
      'application/pdf'
    );

    const originalName = options.customFilename || normalizedPdf.originalname || 'watermarked.pdf';
    const fileHash = crypto.createHash('sha256').update(watermarkedBuffer).digest('hex');

    // Step 5: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options.userId as unknown as any,
      originalName,
      storedName: storageResult.storedName || storedName,
      mimeType: 'application/pdf',
      size: watermarkedBuffer.length,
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
      jobType: 'pdf-watermark',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        watermarkType,
        totalPages: metadata.pageCount,
        pagesModifiedCount: pagesToWatermark.length,
        pagesModified: pagesToWatermark,
      },
    });

    // Step 7: Create History entry via Repository
    if (options.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'PDF Watermark',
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
      watermarkType,
      totalPages: metadata.pageCount,
      pagesModified: pagesToWatermark,
      downloadUrl,
      downloadToken,
      processingTimeMs,
    };
  }

  /**
   * Internal PDF watermarking execution using pdf-lib
   */
  private async performWatermarking(
    pdfBuffer: Buffer,
    watermarkType: WatermarkType,
    targetPages: number[],
    options: WatermarkPdfOptions,
    validation: WatermarkValidationResult
  ): Promise<Buffer> {
    try {
      const { PDFDocument, rgb, degrees, StandardFonts } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
      const pages = pdfDoc.getPages();
      const pageIndexSet = new Set(targetPages.map((p) => p - 1));

      const opacity = validation.normalizedOpacity ?? 0.5;
      const rotationDeg = validation.normalizedRotation ?? 45;

      if (watermarkType === 'text') {
        const textOpts: TextWatermarkOptions = options.textOptions || {
          text: (options as any).text || '',
          bold: (options as any).bold,
          italic: (options as any).italic,
          underline: (options as any).underline,
          alignment: (options as any).alignment,
          x: (options as any).x,
          y: (options as any).y,
          position: (options as any).position,
        };

        const watermarkText = textOpts.text || (options as any).text || '';
        const fontSize = validation.normalizedFontSize ?? 36;
        const fontColor = validation.normalizedFontColor ?? { r: 0, g: 0, b: 0 };
        const color = rgb(fontColor.r, fontColor.g, fontColor.b);

        // Select font family (Bold / Italic)
        const isBold =
          textOpts.bold === true || textOpts.bold === 'true' || (options as any).bold === 'true';
        const isItalic =
          textOpts.italic === true || textOpts.italic === 'true' || (options as any).italic === 'true';

        let fontName = StandardFonts.Helvetica;
        if (isBold && isItalic) {
          fontName = StandardFonts.HelveticaBoldOblique;
        } else if (isBold) {
          fontName = StandardFonts.HelveticaBold;
        } else if (isItalic) {
          fontName = StandardFonts.HelveticaOblique;
        }

        const font = await pdfDoc.embedFont(fontName);
        const textWidth = font.widthOfTextAtSize(watermarkText, fontSize);
        const textHeight = font.heightAtSize(fontSize);

        const isUnderline =
          textOpts.underline === true ||
          textOpts.underline === 'true' ||
          (options as any).underline === 'true';

        for (let i = 0; i < pages.length; i++) {
          if (pageIndexSet.has(i)) {
            const page = pages[i];
            const { width: pageWidth, height: pageHeight } = page.getSize();

            const pos = this.calculatePosition(
              pageWidth,
              pageHeight,
              textWidth,
              textHeight,
              textOpts.x || (options as any).x,
              textOpts.y || (options as any).y,
              textOpts.position || (options as any).position,
              textOpts.alignment || (options as any).alignment
            );

            page.drawText(watermarkText, {
              x: pos.x,
              y: pos.y,
              size: fontSize,
              font,
              color,
              opacity,
              rotate: degrees(rotationDeg),
            });

            if (isUnderline) {
              page.drawLine({
                start: { x: pos.x, y: pos.y - 2 },
                end: { x: pos.x + textWidth, y: pos.y - 2 },
                thickness: Math.max(1, fontSize / 15),
                color,
                opacity,
              });
            }
          }
        }
      } else if (watermarkType === 'image') {
        const imgFile = options.imageFile;
        if (!imgFile || !imgFile.buffer) {
          throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Image buffer missing for image watermark.');
        }

        let embeddedImage: any;
        const isPng =
          imgFile.mimetype === 'image/png' || imgFile.originalname.toLowerCase().endsWith('.png');
        if (isPng) {
          embeddedImage = await pdfDoc.embedPng(imgFile.buffer);
        } else {
          // Default JPG / JPEG / WEBP handling via embedJpg or fallback embedPng
          try {
            embeddedImage = await pdfDoc.embedJpg(imgFile.buffer);
          } catch {
            embeddedImage = await pdfDoc.embedPng(imgFile.buffer);
          }
        }

        const scale = validation.normalizedScale ?? 1.0;
        const customW = validation.normalizedWidth;
        const customH = validation.normalizedHeight;

        const imgWidth = customW ? customW : embeddedImage.width * scale;
        const imgHeight = customH ? customH : embeddedImage.height * scale;

        const imgOpts: ImageWatermarkOptions = options.imageOptions || {
          x: (options as any).x,
          y: (options as any).y,
          position: (options as any).position,
        };

        for (let i = 0; i < pages.length; i++) {
          if (pageIndexSet.has(i)) {
            const page = pages[i];
            const { width: pageWidth, height: pageHeight } = page.getSize();

            const pos = this.calculatePosition(
              pageWidth,
              pageHeight,
              imgWidth,
              imgHeight,
              imgOpts.x || (options as any).x,
              imgOpts.y || (options as any).y,
              imgOpts.position || (options as any).position
            );

            page.drawImage(embeddedImage, {
              x: pos.x,
              y: pos.y,
              width: imgWidth,
              height: imgHeight,
              opacity,
              rotate: degrees(rotationDeg),
            });
          }
        }
      }

      const watermarkedPdfBytes = await pdfDoc.save({ useObjectStreams: true });
      return Buffer.from(watermarkedPdfBytes);
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        `Watermarking process error: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Helper to parse hex color code into R, G, B components (0.0 to 1.0)
   */
  private parseHexColor(hexStr: string): { r: number; g: number; b: number } {
    let cleanHex = hexStr.replace(/^#/, '').trim();
    if (cleanHex.length === 3) {
      cleanHex = cleanHex
        .split('')
        .map((c) => c + c)
        .join('');
    }
    if (cleanHex.length !== 6) {
      return { r: 0, g: 0, b: 0 }; // Default black
    }
    const rInt = parseInt(cleanHex.substring(0, 2), 16);
    const gInt = parseInt(cleanHex.substring(2, 4), 16);
    const bInt = parseInt(cleanHex.substring(4, 6), 16);

    return {
      r: isNaN(rInt) ? 0 : rInt / 255,
      g: isNaN(gInt) ? 0 : gInt / 255,
      b: isNaN(bInt) ? 0 : bInt / 255,
    };
  }

  /**
   * Helper to validate supported image formats (PNG, JPG, JPEG, WEBP)
   */
  private isValidImageFormat(file: InputImageFile): boolean {
    const mime = (file.mimetype || '').toLowerCase();
    const name = (file.originalname || '').toLowerCase();

    const allowedMimes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (allowedMimes.includes(mime)) return true;

    return (
      name.endsWith('.png') ||
      name.endsWith('.jpg') ||
      name.endsWith('.jpeg') ||
      name.endsWith('.webp')
    );
  }

  /**
   * Helper to parse placement & requested page selections
   */
  private parsePlacementPages(
    placementInput?: string,
    pagesInput?: string | number | (number | string)[],
    applyToAllInput?: boolean | string,
    totalPages: number = 1
  ): { pages: number[]; errors: string[] } {
    const errors: string[] = [];

    const isApplyToAll =
      applyToAllInput === true ||
      applyToAllInput === 'true' ||
      applyToAllInput === 1 ||
      applyToAllInput === '1';

    const placementStr = (placementInput || '').toString().toLowerCase().trim();

    if (isApplyToAll || placementStr === 'all') {
      return { pages: Array.from({ length: totalPages }, (_, i) => i + 1), errors: [] };
    }

    if (placementStr === 'first') {
      return { pages: [1], errors: [] };
    }

    if (placementStr === 'last') {
      return { pages: [totalPages], errors: [] };
    }

    // Default or 'selected' placement: parse custom page list
    if (!pagesInput && pagesInput !== 0) {
      // Default to all pages if no placement or pages explicitly specified
      return { pages: Array.from({ length: totalPages }, (_, i) => i + 1), errors: [] };
    }

    const pages: number[] = [];
    const seenPages = new Set<number>();
    let rawElements: (string | number)[] = [];

    if (Array.isArray(pagesInput)) {
      rawElements = pagesInput;
    } else if (typeof pagesInput === 'number') {
      rawElements = [pagesInput];
    } else if (typeof pagesInput === 'string') {
      const trimmed = pagesInput.trim();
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

    for (const elem of rawElements) {
      const num = Number(elem);
      if (isNaN(num) || !Number.isInteger(num)) {
        errors.push(`Reject invalid page number: "${elem}" is not a valid integer.`);
        continue;
      }
      if (num < 1 || num > totalPages) {
        errors.push(
          `Reject page outside document: Page ${num} is out of bounds for document with ${totalPages} pages.`
        );
        continue;
      }
      if (seenPages.has(num)) {
        errors.push(`Reject duplicate page numbers: Page ${num} is specified more than once.`);
        continue;
      }
      seenPages.add(num);
      pages.push(num);
    }

    return { pages, errors };
  }

  /**
   * Helper to calculate X and Y coordinates based on bounds and preset positions
   */
  private calculatePosition(
    pageWidth: number,
    pageHeight: number,
    contentWidth: number,
    contentHeight: number,
    customX?: number | string,
    customY?: number | string,
    positionPreset?: WatermarkPositionPreset | string,
    alignment?: string
  ): { x: number; y: number } {
    if (customX !== undefined && customX !== null && customY !== undefined && customY !== null) {
      const x = Number(customX);
      const y = Number(customY);
      if (!isNaN(x) && !isNaN(y)) {
        return { x, y };
      }
    }

    const preset = (positionPreset || alignment || 'center').toString().toLowerCase().trim();

    switch (preset) {
      case 'top-left':
        return { x: 40, y: pageHeight - contentHeight - 40 };
      case 'top-right':
        return { x: pageWidth - contentWidth - 40, y: pageHeight - contentHeight - 40 };
      case 'top-center':
        return { x: (pageWidth - contentWidth) / 2, y: pageHeight - contentHeight - 40 };
      case 'bottom-left':
        return { x: 40, y: 40 };
      case 'bottom-right':
        return { x: pageWidth - contentWidth - 40, y: 40 };
      case 'bottom-center':
        return { x: (pageWidth - contentWidth) / 2, y: 40 };
      case 'center-left':
      case 'left':
        return { x: 40, y: (pageHeight - contentHeight) / 2 };
      case 'center-right':
      case 'right':
        return { x: pageWidth - contentWidth - 40, y: (pageHeight - contentHeight) / 2 };
      case 'center':
      default:
        return { x: (pageWidth - contentWidth) / 2, y: (pageHeight - contentHeight) / 2 };
    }
  }
}

export const watermarkService = WatermarkService.getInstance();
