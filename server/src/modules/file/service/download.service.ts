import path from 'path';
import fs from 'fs';
import { File } from '../../../models/file.model.js';
import { IFile } from '../../../interfaces/file.interface.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { APP_CONFIG } from '../../../config/app.config.js';

import { fileCache } from './file-cache.service.js';

export interface FileDownloadStreamResult {
  fileRecord: IFile;
  filePath?: string;
  buffer?: Buffer;
  filename: string;
  mimeType: string;
  size: number;
}

export class DownloadService {
  /**
   * Resolve file for download by fileId
   */
  public static async getDownloadFile(
    fileIdOrToken: string,
    currentUser?: { id: string; role?: string }
  ): Promise<FileDownloadStreamResult> {
    let fileId = fileIdOrToken;
    let isTokenDownload = false;

    // Check if input is a signed token
    if (fileIdOrToken.includes('.') || fileIdOrToken.length > 30) {
      try {
        const { DownloadFactory } = await import('../../execution/download/download.factory.js');
        const tokenService = DownloadFactory.createTokenService();
        const payload = tokenService.verifyToken(fileIdOrToken);
        fileId = payload.fileId;
        isTokenDownload = true;
      } catch {
        // Fallback: search by stored token or proceed with fileId
      }
    }

    let fileRecord: any = null;
    try {
      if (mongoose.connection.readyState === 1) {
        fileRecord = await File.findById(fileId).catch(() => null);
      }
    } catch {
      fileRecord = null;
    }

    if (!fileRecord) {
      fileRecord = fileCache.get(fileId) || null;
    }

    if (fileRecord?.isDeleted) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'File has been deleted');
    }

    if (fileRecord?.expiresAt && new Date() > new Date(fileRecord.expiresAt)) {
      throw new ApiError(HTTP_STATUS.GONE, 'File link has expired');
    }

    // Resolve local path checking multiple candidate locations
    const uploadsDir = path.resolve(process.cwd(), 'uploads');
    const storedName = fileRecord?.storedName || fileId;
    const candidatePaths = [
      path.resolve(uploadsDir, storedName),
      path.resolve(process.cwd(), storedName),
      storedName,
    ];

    let foundPath: string | undefined = undefined;
    for (const p of candidatePaths) {
      if (p && fs.existsSync(p) && fs.statSync(p).isFile()) {
        foundPath = p;
        break;
      }
    }

    // Direct filename search fallback in uploads dir if exact name wasn't found
    if (!foundPath) {
      if (fs.existsSync(uploadsDir)) {
        const filesInDir = fs.readdirSync(uploadsDir);
        const matched = filesInDir.find((f) => f.includes(fileId) || (storedName && f.includes(storedName)));
        if (matched) {
          foundPath = path.join(uploadsDir, matched);
        }
      }
    }
    
    if (foundPath) {
      const stat = fs.statSync(foundPath);
      const ext = path.extname(foundPath).toLowerCase();
      let inferredMime = 'application/octet-stream';
      if (ext === '.pdf') inferredMime = 'application/pdf';
      else if (ext === '.docx') inferredMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      else if (ext === '.xlsx') inferredMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      else if (ext === '.pptx') inferredMime = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      else if (ext === '.png') inferredMime = 'image/png';
      else if (ext === '.jpg' || ext === '.jpeg') inferredMime = 'image/jpeg';
      else if (ext === '.txt') inferredMime = 'text/plain';
      else if (ext === '.html') inferredMime = 'text/html';
      else if (ext === '.zip') inferredMime = 'application/zip';

      return {
        fileRecord: fileRecord || { _id: fileId, originalName: path.basename(foundPath), mimeType: inferredMime },
        filePath: foundPath,
        filename: fileRecord?.originalName || path.basename(foundPath),
        mimeType: fileRecord?.mimeType || inferredMime,
        size: fileRecord?.size || stat.size,
      };
    }

    if (fileRecord?.cloudinaryUrl) {
      return {
        fileRecord,
        filename: fileRecord.originalName,
        mimeType: fileRecord.mimeType || 'application/octet-stream',
        size: fileRecord.size,
      };
    }

    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'File content not found on server');
  }
}
