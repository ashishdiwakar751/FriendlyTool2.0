/**
 * Searchable PDF Module - Controller
 * Express HTTP controller for handling Searchable PDF conversion requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 * Phase 6.17.4 - Searchable PDF
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../../utils/ApiResponse.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { searchablePdfService, SearchablePdfService } from './searchable-pdf.service.js';
import { SearchablePdfInputFile, SearchablePdfOptions } from './searchable-pdf.types.js';

export class SearchablePdfController {
  constructor(private readonly service: SearchablePdfService = searchablePdfService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/ocr/searchable-pdf
   * Converts scanned PDFs and image-based PDFs or image files into searchable PDFs.
   */
  public processSearchablePdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    let inputFiles: Express.Multer.File[] = [];

    // Collect files uploaded via Multer (file or files[] or files)
    if (req.files) {
      if (Array.isArray(req.files)) {
        inputFiles = req.files;
      } else {
        const filesMap = req.files as { [fieldname: string]: Express.Multer.File[] };
        Object.keys(filesMap).forEach((key) => {
          if (Array.isArray(filesMap[key])) {
            inputFiles.push(...filesMap[key]);
          }
        });
      }
    } else if (req.file) {
      inputFiles = [req.file];
    }

    if (inputFiles.length === 0) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No input files uploaded. Please attach a PDF or image file(s) in form-data field "file" or "files[]".'
      );
    }

    const {
      language,
      engine,
      minConfidenceThreshold,
      customFilename,
    } = req.body || {};

    const options: SearchablePdfOptions = {
      engine: engine || 'TESSERACT',
      language: language || 'en',
      minConfidenceThreshold: minConfidenceThreshold ? Number(minConfidenceThreshold) : undefined,
      customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    const serviceInput: SearchablePdfInputFile[] = inputFiles.map((f) => ({
      originalname: f.originalname,
      buffer: f.buffer,
      mimetype: f.mimetype,
      size: f.size || f.buffer.length,
    }));

    const result = await this.service.processSearchablePdf(
      serviceInput.length === 1 && serviceInput[0].mimetype === 'application/pdf'
        ? serviceInput[0]
        : serviceInput,
      options
    );

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'Searchable PDF created successfully with embedded invisible OCR text layer.',
        {
          jobId: result.jobId,
          fileId: result.fileId,
          filename: result.filename,
          metadata: result.metadata,
          pagesProcessed: result.pagesProcessed,
          confidenceScore: result.confidenceScore,
          language: result.language,
          engine: result.engineUsed,
          downloadUrl: result.downloadUrl,
          downloadToken: result.downloadToken,
          processingTimeMs: result.processingTimeMs,
        }
      )
    );
  });
}

export const searchablePdfController = new SearchablePdfController();
