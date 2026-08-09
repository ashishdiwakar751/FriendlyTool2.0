/**
 * Lock PDF Tool - Controller
 * Express HTTP controller for handling PDF lock (password protection) requests.
 * Uses standard ApiResponse and NEVER exposes internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../../utils/ApiResponse.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { lockService, LockService } from './lock.service.js';
import { LockPdfOptions, LockPdfPermissions } from './lock.types.js';

export class LockController {
  constructor(private readonly service: LockService = lockService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/security/lock
   * Password-protects and encrypts uploaded PDF document
   */
  public lockPdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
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
      password,
      ownerPassword,
      encryption,
      permissions,
      print,
      copy,
      modify,
      annotate,
      fillForms,
      extractContent,
      accessibility,
      overwrite,
      customFilename,
    } = req.body || {};

    let parsedPermissions: LockPdfPermissions | undefined;

    if (permissions) {
      if (typeof permissions === 'string') {
        try {
          parsedPermissions = JSON.parse(permissions);
        } catch {
          // If string is not valid JSON, treat as raw permissions flag or object
          parsedPermissions = undefined;
        }
      } else if (typeof permissions === 'object') {
        parsedPermissions = permissions;
      }
    }

    if (!parsedPermissions) {
      parsedPermissions = {
        print: print !== undefined ? (print === 'true' || print === true) : undefined,
        copy: copy !== undefined ? (copy === 'true' || copy === true) : undefined,
        modify: modify !== undefined ? (modify === 'true' || modify === true) : undefined,
        annotate: annotate !== undefined ? (annotate === 'true' || annotate === true) : undefined,
        fillForms: fillForms !== undefined ? (fillForms === 'true' || fillForms === true) : undefined,
        extractContent: extractContent !== undefined ? (extractContent === 'true' || extractContent === true) : undefined,
        accessibility: accessibility !== undefined ? (accessibility === 'true' || accessibility === true) : undefined,
      };
    }

    const options: LockPdfOptions = {
      password: password || '',
      ownerPassword,
      encryption,
      permissions: parsedPermissions,
      overwrite: overwrite === true || overwrite === 'true',
      customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    const result = await this.service.lockPdf(pdfFile, options);

    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'PDF document successfully encrypted and password-protected.',
          result
        )
      );
  });
}

export const lockController = new LockController();
