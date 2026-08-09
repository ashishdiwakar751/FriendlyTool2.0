/**
 * AI PDF Notes Generator Module - Controller
 * Express HTTP controller for handling AI PDF study notes generation requests.
 * Standard ApiResponse format. NEVER exposes internal server file paths, API keys, or raw secrets.
 * Phase 6.18.6 - AI Notes Generator
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../../utils/ApiResponse.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { notesService, NotesService } from './notes.service.js';
import { NotesInputFile, NotesOptions, NoteType } from './notes.types.js';

export class NotesController {
  constructor(private readonly service: NotesService = notesService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/ai/notes
   * Accepts multipart/form-data with PDF file and AI notes parameters.
   */
  public processNotes = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    let fileUpload: Express.Multer.File | undefined;

    // Retrieve file from Multer request (req.file or single item in req.files)
    if (req.file) {
      fileUpload = req.file;
    } else if (req.files) {
      if (Array.isArray(req.files) && req.files.length > 0) {
        fileUpload = req.files[0];
      } else {
        const filesMap = req.files as { [fieldname: string]: Express.Multer.File[] };
        if (filesMap['file'] && filesMap['file'].length > 0) {
          fileUpload = filesMap['file'][0];
        } else {
          const firstKey = Object.keys(filesMap)[0];
          if (firstKey && filesMap[firstKey].length > 0) {
            fileUpload = filesMap[firstKey][0];
          }
        }
      }
    }

    const {
      provider,
      model,
      noteType,
      language,
      customPrompt,
      content,
      prompt,
      text,
      customFilename,
    } = req.body || {};

    const rawContent = content || prompt || text;

    if (!fileUpload && (!rawContent || typeof rawContent !== 'string' || rawContent.trim().length === 0)) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF file uploaded or text content provided for notes generation.'
      );
    }

    const options: NotesOptions = {
      provider: provider || 'gemini',
      model: model || undefined,
      noteType: (noteType as NoteType) || 'study_notes',
      language: language || 'English',
      customPrompt: customPrompt || rawContent || undefined,
      customFilename: customFilename || undefined,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    let serviceInput: NotesInputFile | undefined;
    if (fileUpload) {
      serviceInput = {
        originalname: fileUpload.originalname,
        buffer: fileUpload.buffer,
        mimetype: fileUpload.mimetype,
        size: fileUpload.size || fileUpload.buffer.length,
      };
    }

    const result = await this.service.generateNotes(serviceInput, options);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'AI PDF study notes generated successfully.',
        {
          notes: result.notes,
          noteType: result.noteType,
          language: result.language,
          tokenUsage: result.tokenUsage,
          processingTime: result.processingTimeMs,
          provider: result.provider,
          model: result.model,
          downloadUrl: result.downloadUrl,
          downloadUrls: result.downloadUrls,
          signedDownloadToken: result.downloadToken,
          jobId: result.jobId,
          fileId: result.fileId,
        }
      )
    );
  });
}

export const notesController = new NotesController();
