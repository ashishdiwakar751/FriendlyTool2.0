import { Types } from 'mongoose';
import { File } from '../../../models/file.model.js';
import { ProcessingJob } from '../../../models/processingJob.model.js';
import { IFile, FileStatus, FileProcessingStatus } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';

export class UploadRepository {
  /**
   * Find an active non-deleted file record by user ID and SHA-256 hash.
   */
  public async findByHash(userId: string, hash: string): Promise<IFile | null> {
    return File.findOne({
      userId: new Types.ObjectId(userId),
      fileHash: hash,
      isDeleted: false,
    }).exec();
  }

  /**
   * Find an active file record by file ID.
   */
  public async findById(fileId: string): Promise<IFile | null> {
    return File.findOne({
      _id: new Types.ObjectId(fileId),
      isDeleted: false,
    }).exec();
  }

  /**
   * Create and persist a new File record.
   */
  public async createFile(fileData: Partial<IFile>): Promise<IFile> {
    const file = new File(fileData);
    return file.save();
  }

  /**
   * Create and persist a new ProcessingJob record.
   */
  public async createProcessingJob(jobData: Partial<IProcessingJob>): Promise<IProcessingJob> {
    const job = new ProcessingJob(jobData);
    return job.save();
  }

  /**
   * Update the status and processingStatus of a File record.
   */
  public async updateFileStatus(
    fileId: string,
    status: FileStatus,
    processingStatus?: FileProcessingStatus
  ): Promise<IFile | null> {
    const updatePayload: Partial<IFile> = { status };
    if (processingStatus) {
      updatePayload.processingStatus = processingStatus;
    }

    return File.findByIdAndUpdate(
      fileId,
      { $set: updatePayload },
      { new: true }
    ).exec();
  }
}

export const uploadRepository = new UploadRepository();
