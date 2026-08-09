import { Request, Response } from 'express';
import fs from 'fs';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { DownloadService } from '../service/download.service.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';

export const downloadFileById = asyncHandler(async (req: Request, res: Response) => {
  const targetId = req.params.fileId || req.params.id || (req.query.fileId as string) || (req.query.id as string) || (req.query.token as string);

  if (!targetId) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'File ID or token parameter is missing');
  }

  const result = await DownloadService.getDownloadFile(targetId, req.user);

  res.setHeader('Content-Type', result.mimeType);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${encodeURIComponent(result.filename)}"`
  );
  if (result.size) {
    res.setHeader('Content-Length', result.size);
  }

  if (result.filePath && fs.existsSync(result.filePath)) {
    const fileStream = fs.createReadStream(result.filePath);
    fileStream.pipe(res);
    return;
  }

  if (result.fileRecord.cloudinaryUrl) {
    res.redirect(result.fileRecord.cloudinaryUrl);
    return;
  }

  throw new ApiError(HTTP_STATUS.NOT_FOUND, 'File stream unavailable');
});

export const downloadFileByToken = asyncHandler(async (req: Request, res: Response) => {
  const token = req.params.token || (req.query.token as string) || req.params.fileId || (req.query.fileId as string);

  if (!token) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Download token is missing');
  }

  const result = await DownloadService.getDownloadFile(token);

  res.setHeader('Content-Type', result.mimeType);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${encodeURIComponent(result.filename)}"`
  );
  if (result.size) {
    res.setHeader('Content-Length', result.size);
  }

  if (result.filePath && fs.existsSync(result.filePath)) {
    const fileStream = fs.createReadStream(result.filePath);
    fileStream.pipe(res);
    return;
  }

  if (result.fileRecord.cloudinaryUrl) {
    res.redirect(result.fileRecord.cloudinaryUrl);
    return;
  }

  throw new ApiError(HTTP_STATUS.NOT_FOUND, 'File stream unavailable');
});
