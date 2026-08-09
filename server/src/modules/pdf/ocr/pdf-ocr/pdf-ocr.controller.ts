/**
 * PDF OCR Module - Controller
 * Express HTTP controller for handling PDF OCR extraction requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../../utils/ApiResponse.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { pdfOcrService, PdfOcrService } from './pdf-ocr.service.js';
import { PdfOcrOptions } from './pdf-ocr.types.js';

export class PdfOcrController {
  constructor(private readonly service: PdfOcrService = pdfOcrService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/ocr/pdf
   * Extracts text from uploaded PDF documents using OCR.
   */
  public processPdfOcr = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    let pdfFile: Express.Multer.File | undefined;

    // Handle files uploaded via Multer fields or single file
    if (req.files) {
      if (Array.isArray(req.files)) {
        pdfFile = req.files[0];
      } else {
        const filesMap = req.files as { [fieldname: string]: Express.Multer.File[] };
        if (filesMap['file'] && filesMap['file'].length > 0) {
          pdfFile = filesMap['file'][0];
        } else if (filesMap['pdfFile'] && filesMap['pdfFile'].length > 0) {
          pdfFile = filesMap['pdfFile'][0];
        }
      }
    } else if (req.file) {
      pdfFile = req.file;
    }

    if (!pdfFile || !pdfFile.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF file uploaded. Please attach a PDF file in form-data field "file".'
      );
    }

    const {
      language,
      engine,
      minConfidenceThreshold,
      exportTextFile,
      customFilename,
    } = req.body || {};

    const options: PdfOcrOptions = {
      engine: engine || 'TESSERACT',
      language: language || 'en',
      minConfidenceThreshold: minConfidenceThreshold ? Number(minConfidenceThreshold) : undefined,
      exportTextFile: exportTextFile === true || exportTextFile === 'true',
      customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    const result = await this.service.processPdfOcr(pdfFile, options);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'PDF document text extraction completed successfully using OCR.',
        {
          extractedText: result.fullText,
          confidenceScore: result.confidenceScore,
          pagesProcessed: result.totalPagesProcessed,
          scannedPagesDetected: result.scannedPagesDetected,
          language: result.languageUsed,
          engine: result.engineUsed,
          downloadUrl: result.downloadUrl,
          downloadToken: result.downloadToken,
          pages: result.pages,
        }
      )
    );
  });
}

export const pdfOcrController = new PdfOcrController();
