/**
 * PDF Digital Signature Tool - Controller
 * Express HTTP controller for handling PDF digital signature requests.
 * Uses standard ApiResponse and NEVER exposes private keys, certificate passwords,
 * or internal server file paths.
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../../utils/ApiResponse.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { signService, SignService } from './sign.service.js';
import { SignPdfOptions } from './sign.types.js';

export class SignController {
  constructor(private readonly service: SignService = signService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/security/sign
   * Digitally signs uploaded PDF document with PKCS#12 certificate
   */
  public signPdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    let pdfFile: Express.Multer.File | undefined;
    let certFile: Express.Multer.File | undefined;

    // Handle files uploaded via Multer fields or req.files
    if (req.files) {
      if (Array.isArray(req.files)) {
        pdfFile = req.files.find(
          (f) => f.fieldname === 'file' || f.fieldname === 'pdfFile' || f.mimetype === 'application/pdf'
        );
        certFile = req.files.find(
          (f) => f.fieldname === 'certificate' || f.fieldname === 'cert' || f.fieldname === 'pfx'
        );
      } else {
        const filesMap = req.files as { [fieldname: string]: Express.Multer.File[] };

        if (filesMap['file'] && filesMap['file'].length > 0) {
          pdfFile = filesMap['file'][0];
        } else if (filesMap['pdfFile'] && filesMap['pdfFile'].length > 0) {
          pdfFile = filesMap['pdfFile'][0];
        }

        if (filesMap['certificate'] && filesMap['certificate'].length > 0) {
          certFile = filesMap['certificate'][0];
        } else if (filesMap['cert'] && filesMap['cert'].length > 0) {
          certFile = filesMap['cert'][0];
        } else if (filesMap['pfx'] && filesMap['pfx'].length > 0) {
          certFile = filesMap['pfx'][0];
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

    if (!certFile || !certFile.buffer) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No certificate file uploaded. Please attach a PKCS#12 (.p12/.pfx) file in form-data field "certificate".'
      );
    }

    const {
      certificatePassword,
      visible,
      page,
      x,
      y,
      width,
      height,
      reason,
      location,
      contact,
      signerName,
      customFilename,
    } = req.body || {};

    const options: SignPdfOptions = {
      certificatePassword: certificatePassword || '',
      visible: visible === true || visible === 'true',
      page: page !== undefined ? Number(page) : undefined,
      x: x !== undefined ? Number(x) : undefined,
      y: y !== undefined ? Number(y) : undefined,
      width: width !== undefined ? Number(width) : undefined,
      height: height !== undefined ? Number(height) : undefined,
      reason,
      location,
      contact,
      signerName,
      customFilename,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    const result = await this.service.signPdf(pdfFile, certFile, options);

    res
      .status(HTTP_STATUS.OK)
      .json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'PDF document successfully digitally signed.',
          result
        )
      );
  });
}

export const signController = new SignController();
