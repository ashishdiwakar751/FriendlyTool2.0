/**
 * Global OCR Pipeline - Controller
 * Express HTTP Controller for POST /api/v1/ai/ocr
 * Standard ApiResponse format. NEVER exposes internal file paths or secrets.
 * Phase 8.3 — OCR Pipeline
 */

import { Request, Response } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { globalOcrPipelineService, GlobalOcrPipelineService } from './ocr.service.js';
import { OCRExecutionOptions, OCRInputFile } from './ocr.types.js';

export class OCRController {
  constructor(private readonly service: GlobalOcrPipelineService = globalOcrPipelineService) {}

  /**
   * HTTP Handler for POST /api/v1/ai/ocr
   * Accepts both application/json and multipart/form-data.
   */
  public process = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const {
      source,
      provider,
      fallbackProviders,
      language,
      autoLanguageDetect,
      parallel,
      batchSize,
      timeoutMs,
      maxRetries,
      detectTables,
      detectHandwriting,
      layoutAnalysis,
      minConfidenceThreshold,
      customFilename,
      exportFormat,
    } = req.body || {};

    // Collect uploaded file attachments from Multer
    const attachedFiles: OCRInputFile[] = [];

    if (req.file) {
      attachedFiles.push({
        buffer: req.file.buffer,
        mimetype: req.file.mimetype,
        originalname: req.file.originalname,
        size: req.file.size || req.file.buffer.length,
      });
    } else if (req.files) {
      if (Array.isArray(req.files)) {
        req.files.forEach((f) => {
          attachedFiles.push({
            buffer: f.buffer,
            mimetype: f.mimetype,
            originalname: f.originalname,
            size: f.size || f.buffer.length,
          });
        });
      } else {
        const filesMap = req.files as { [fieldname: string]: Express.Multer.File[] };
        Object.values(filesMap).forEach((fileArr) => {
          fileArr.forEach((f) => {
            attachedFiles.push({
              buffer: f.buffer,
              mimetype: f.mimetype,
              originalname: f.originalname,
              size: f.size || f.buffer.length,
            });
          });
        });
      }
    }

    if (attachedFiles.length === 0) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No file uploaded for OCR processing. Please upload a PDF or image file.'
      );
    }

    // Parse fallbackProviders if sent as JSON string
    let parsedFallbackProviders = fallbackProviders;
    if (typeof fallbackProviders === 'string') {
      try {
        parsedFallbackProviders = JSON.parse(fallbackProviders);
      } catch {
        // Keep original if not JSON
      }
    }

    // Parse language if sent as JSON string
    let parsedLanguage = language;
    if (typeof language === 'string' && (language.startsWith('[') || language.startsWith('{'))) {
      try {
        parsedLanguage = JSON.parse(language);
      } catch {
        // Keep original string
      }
    }

    const options: OCRExecutionOptions = {
      source: source || undefined,
      provider: provider || undefined,
      fallbackProviders: Array.isArray(parsedFallbackProviders) ? parsedFallbackProviders : undefined,
      language: parsedLanguage || undefined,
      autoLanguageDetect: autoLanguageDetect === true || autoLanguageDetect === 'true',
      parallel: parallel === true || parallel === 'true',
      batchSize: batchSize !== undefined ? Number(batchSize) : undefined,
      timeoutMs: timeoutMs !== undefined ? Number(timeoutMs) : undefined,
      maxRetries: maxRetries !== undefined ? Number(maxRetries) : undefined,
      detectTables: detectTables === true || detectTables === 'true',
      detectHandwriting: detectHandwriting === true || detectHandwriting === 'true',
      layoutAnalysis: layoutAnalysis === true || layoutAnalysis === 'true',
      minConfidenceThreshold: minConfidenceThreshold !== undefined ? Number(minConfidenceThreshold) : undefined,
      customFilename: customFilename || undefined,
      exportFormat: exportFormat === 'json' || exportFormat === 'all' ? exportFormat : 'txt',
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    // Execute OCR Pipeline Workflow
    const result = await this.service.processPipeline(attachedFiles, options);

    // Format clean response adhering strictly to platform requirements.
    // NEVER exposes internal server file paths, credentials, or secrets.
    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'OCR pipeline executed successfully.',
        {
          jobId: result.jobId,
          fileId: result.fileId,
          filename: result.filename,
          detectedText: result.detectedText,
          language: result.language,
          confidence: result.confidence,
          pages: result.pages,
          boundingBoxes: result.boundingBoxes,
          processingTime: result.processingTimeMs,
          provider: result.provider,
          metadata: result.metadata,
          downloadUrl: result.downloadUrl,
          signedDownloadToken: result.downloadToken,
          textExportFileId: result.textExportFileId,
          jsonExportFileId: result.jsonExportFileId,
        }
      )
    );
  });
}

export const ocrController = new OCRController();
