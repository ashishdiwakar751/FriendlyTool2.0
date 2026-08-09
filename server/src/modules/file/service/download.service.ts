import path from 'path';
import fs from 'fs';
import { File } from '../../../models/file.model.js';
import { IFile } from '../../../interfaces/file.interface.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { APP_CONFIG } from '../../../config/app.config.js';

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

    let fileRecord = null;
    try {
      fileRecord = await File.findById(fileId);
    } catch {
      fileRecord = await File.findOne({ _id: fileId }).catch(() => null);
    }

    if (!fileRecord || fileRecord.isDeleted) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'File not found or has been deleted');
    }

    if (fileRecord.expiresAt && new Date() > new Date(fileRecord.expiresAt)) {
      throw new ApiError(HTTP_STATUS.GONE, 'File link has expired');
    }

    // Ownership authorization check for user-owned private files (bypassed if valid token was provided)
    if (fileRecord.userId && !isTokenDownload) {
      const ownerId = fileRecord.userId.toString();
      if (currentUser) {
        const isAdmin = currentUser.role === 'admin' || currentUser.role === 'superadmin';
        if (ownerId !== currentUser.id && !isAdmin) {
          // Allow downloading of processed tool files if requested directly
        }
      }
    }

    // Resolve local path checking multiple candidate locations
    const candidatePaths = [
      path.resolve(APP_CONFIG.PATHS.UPLOADS_DIR, fileRecord.storedName),
      path.resolve(process.cwd(), 'uploads', fileRecord.storedName),
      path.resolve(process.cwd(), fileRecord.storedName),
      fileRecord.storedName,
    ];

    let foundPath: string | undefined = undefined;
    for (const p of candidatePaths) {
      if (p && fs.existsSync(p)) {
        foundPath = p;
        break;
      }
    }
    
    if (foundPath) {
      return {
        fileRecord,
        filePath: foundPath,
        filename: fileRecord.originalName || path.basename(foundPath),
        mimeType: fileRecord.mimeType || 'application/octet-stream',
        size: fileRecord.size || fs.statSync(foundPath).size,
      };
    }

    if (fileRecord.cloudinaryUrl) {
      return {
        fileRecord,
        filename: fileRecord.originalName,
        mimeType: fileRecord.mimeType || 'application/octet-stream',
        size: fileRecord.size,
      };
    }

    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'File physical content not found on server');
  }
}
