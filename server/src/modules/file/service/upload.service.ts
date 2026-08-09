import { Types } from 'mongoose';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';
import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { storageFactory } from '../storage/storage.factory.js';
import { StorageType } from '../storage/storage.types.js';
import { FileMetadataFactory } from '../metadata/metadata.factory.js';
import { validateFile } from '../utils/file-validator.util.js';
import { calculateBufferHash } from '../utils/file-hash.util.js';
import { sanitizeFileName } from '../utils/file-name.util.js';
import { uploadRepository, UploadRepository } from '../repository/upload.repository.js';

export interface UploadOptionsPayload {
  toolId?: string;
  storageProvider?: StorageType;
  jobType?: string;
}

export interface SingleUploadResult {
  file: Partial<IFile>;
  job?: Partial<IProcessingJob>;
  isDuplicate: boolean;
}

export interface MultipleUploadSummary {
  successful: SingleUploadResult[];
  failed: Array<{ filename: string; error: string }>;
  totalProcessed: number;
}

export class UploadService {
  constructor(private readonly repository: UploadRepository = uploadRepository) {}

  /**
   * Processes single file upload: validates, calculates hash, detects duplicates, stores physical file, and saves metadata & job.
   */
  public async uploadSingleFile(
    file: Express.Multer.File,
    userId: string,
    options?: UploadOptionsPayload
  ): Promise<SingleUploadResult> {
    if (!file || !file.buffer) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No file uploaded or file buffer empty');
    }

    // 1. Comprehensive security validation
    const validationResult = validateFile({
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      buffer: file.buffer,
    });

    if (!validationResult.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        validationResult.error || 'File validation failed security check'
      );
    }

    const sanitizedName = validationResult.sanitizedName || sanitizeFileName(file.originalname);
    const mimeType = validationResult.mimeType || file.mimetype;

    // 2. Compute SHA-256 hash for duplicate detection
    const fileHash = calculateBufferHash(file.buffer);

    // 3. Duplicate Detection
    const existingFile = await this.repository.findByHash(userId, fileHash);
    if (existingFile) {
      logger.info(`Duplicate file detected for user ${userId} with hash ${fileHash}`);

      let existingJob: IProcessingJob | undefined;
      if (options?.toolId) {
        existingJob = await this.repository.createProcessingJob({
          userId: new Types.ObjectId(userId),
          toolId: new Types.ObjectId(options.toolId),
          inputFileId: existingFile._id,
          jobType: options.jobType || 'file_upload',
          status: 'queued',
          progress: 0,
          priority: 'normal',
          attempts: 0,
          maxAttempts: 3,
        });
      }

      return {
        file: this.sanitizeFileResponse(existingFile),
        job: existingJob ? existingJob.toObject() : undefined,
        isDuplicate: true,
      };
    }

    // 4. Resolve Storage Engine Driver (Local or Cloudinary)
    const targetProviderType = options?.storageProvider || (process.env.STORAGE_PROVIDER as StorageType) || StorageType.LOCAL;
    const storageProvider = storageFactory.getProvider(targetProviderType);

    // 5. Store File
    const storageResult = await storageProvider.upload(
      {
        buffer: file.buffer,
        originalName: sanitizedName,
        mimeType,
        size: file.size,
      },
      {
        filename: sanitizedName,
        mimeType,
      }
    );

    // 6. Generate Metadata via Metadata Engine
    const metadataEngine = FileMetadataFactory.getInstance();
    const generatedMetadata = metadataEngine.generate({
      key: storageResult.key,
      originalName: sanitizedName,
      mimeType: storageResult.mimeType,
      sizeBytes: storageResult.size,
      provider: storageResult.provider,
    });

    // 7. Persist File Record in Database
    const newFile = await this.repository.createFile({
      userId: new Types.ObjectId(userId),
      toolId: options?.toolId ? new Types.ObjectId(options.toolId) : null,
      originalName: sanitizedName,
      storedName: storageResult.filename || storageResult.key,
      mimeType: storageResult.mimeType,
      size: storageResult.size,
      cloudinaryUrl: storageResult.provider === StorageType.CLOUDINARY ? storageResult.url : null,
      storageProvider: storageResult.provider,
      downloadUrl: storageResult.url,
      processingStatus: options?.toolId ? 'pending' : 'completed',
      fileHash,
      status: 'processed',
      isDeleted: false,
    });

    // 8. Persist ProcessingJob Record in Database if toolId specified or as default job
    let jobRecord: IProcessingJob | undefined;
    if (options?.toolId) {
      jobRecord = await this.repository.createProcessingJob({
        userId: new Types.ObjectId(userId),
        toolId: new Types.ObjectId(options.toolId),
        inputFileId: newFile._id,
        jobType: options.jobType || 'file_upload',
        status: 'queued',
        progress: 0,
        priority: 'normal',
        attempts: 0,
        maxAttempts: 3,
      });
    }

    logger.info(`File uploaded successfully: ID ${newFile._id}, Name ${sanitizedName}`);

    return {
      file: this.sanitizeFileResponse(newFile),
      job: jobRecord ? jobRecord.toObject() : undefined,
      isDuplicate: false,
    };
  }

  /**
   * Processes batch / multiple file uploads concurrently with per-file status aggregation.
   */
  public async uploadMultipleFiles(
    files: Express.Multer.File[],
    userId: string,
    options?: UploadOptionsPayload
  ): Promise<MultipleUploadSummary> {
    if (!files || files.length === 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No files provided for upload');
    }

    const successful: SingleUploadResult[] = [];
    const failed: Array<{ filename: string; error: string }> = [];

    for (const file of files) {
      try {
        const result = await this.uploadSingleFile(file, userId, options);
        successful.push(result);
      } catch (err: any) {
        logger.error(`Failed to process file ${file.originalname}: ${err.message}`);
        failed.push({
          filename: file.originalname,
          error: err.message || 'Upload processing failed',
        });
      }
    }

    return {
      successful,
      failed,
      totalProcessed: files.length,
    };
  }

  /**
   * Removes sensitive internal paths and formats file object for safe API output.
   */
  private sanitizeFileResponse(file: IFile): Partial<IFile> {
    const fileObj = file.toObject ? file.toObject() : { ...file };
    
    return {
      _id: fileObj._id,
      userId: fileObj.userId,
      toolId: fileObj.toolId,
      originalName: fileObj.originalName,
      storedName: fileObj.storedName,
      mimeType: fileObj.mimeType,
      size: fileObj.size,
      cloudinaryUrl: fileObj.cloudinaryUrl,
      storageProvider: fileObj.storageProvider,
      downloadUrl: fileObj.downloadUrl,
      expiresAt: fileObj.expiresAt,
      processingStatus: fileObj.processingStatus,
      fileHash: fileObj.fileHash,
      status: fileObj.status,
      createdAt: fileObj.createdAt,
      updatedAt: fileObj.updatedAt,
    };
  }
}

export const uploadService = new UploadService();
