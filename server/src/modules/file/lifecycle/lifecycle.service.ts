import fs from 'fs';
import path from 'path';
import { File } from '../../../models/file.model.js';
import { ProcessingJob } from '../../../models/processingJob.model.js';
import { IFile } from '../../../interfaces/file.interface.js';
import { IProcessingJob } from '../../../interfaces/processingJob.interface.js';
import { IStorageProvider } from '../storage/storage.interface.js';
import { StorageFactory } from '../storage/storage.factory.js';
import { ILifecycleService } from './lifecycle.interface.js';
import {
  CleanupOptions,
  CleanupReport,
  CleanupReportItem,
  CleanupStatistics,
  CleanupType,
  ConsistencyCheckOptions,
  ConsistencyCheckResult,
  RetentionPolicy,
  RetryUploadOptions,
  RetryUploadResult,
} from './lifecycle.types.js';

/**
 * Production-ready implementation of File Lifecycle Management service.
 * Supports temporary, expired, orphan, failed upload, and processing job cleanups,
 * storage consistency checks, upload retries, retention policies, and dry run simulations.
 */
export class FileLifecycleService implements ILifecycleService {
  private storageProvider: IStorageProvider;
  private retentionPolicy: RetentionPolicy;

  constructor(
    customStorageProvider?: IStorageProvider,
    customRetentionPolicy?: Partial<RetentionPolicy>
  ) {
    this.storageProvider =
      customStorageProvider || StorageFactory.getInstance().getDefaultProvider();

    this.retentionPolicy = {
      tempFileAgeMs: 24 * 60 * 60 * 1000, // 24 hours
      expiredFileAgeMs: 0, // Immediately upon expiration date
      failedUploadTimeoutMs: 2 * 60 * 60 * 1000, // 2 hours
      processingJobMaxAgeMs: 7 * 24 * 60 * 60 * 1000, // 7 days
      orphanFileAgeMs: 24 * 60 * 60 * 1000, // 24 hours
      batchSize: 100,
      ...customRetentionPolicy,
    };
  }

  /**
   * Retrieve current retention policy settings
   */
  public getRetentionPolicy(): RetentionPolicy {
    return { ...this.retentionPolicy };
  }

  /**
   * Dynamically update retention policy parameters
   */
  public setRetentionPolicy(policy: Partial<RetentionPolicy>): void {
    this.retentionPolicy = {
      ...this.retentionPolicy,
      ...policy,
    };
  }

  /**
   * Clean up abandoned local temporary files
   */
  public async cleanTemporaryFiles(options?: CleanupOptions): Promise<CleanupReport> {
    const startTime = new Date();
    const isDryRun = options?.dryRun ?? false;
    const policy = { ...this.retentionPolicy, ...options?.retentionPolicy };
    const tempDir =
      options?.tempDirectoryPath || path.join(process.cwd(), 'server', 'src', 'temp');

    const details: CleanupReportItem[] = [];
    const errors: Array<{ item: string; error: string }> = [];
    let bytesFreed = 0;
    let temporaryFilesCleaned = 0;

    try {
      if (fs.existsSync(tempDir)) {
        const files = await fs.promises.readdir(tempDir);
        const now = Date.now();

        for (const fileName of files) {
          const filePath = path.join(tempDir, fileName);

          try {
            const stats = await fs.promises.stat(filePath);
            if (stats.isDirectory()) continue;

            const ageMs = now - stats.mtimeMs;
            if (ageMs >= policy.tempFileAgeMs) {
              if (isDryRun) {
                details.push({
                  filePathOrKey: filePath,
                  cleanupType: 'temporary',
                  sizeBytes: stats.size,
                  provider: 'local',
                  reason: `Temporary file age (${Math.round(ageMs / 60000)}m) exceeded threshold (${Math.round(policy.tempFileAgeMs / 60000)}m)`,
                  status: 'simulated',
                });
                bytesFreed += stats.size;
                temporaryFilesCleaned++;
              } else {
                await fs.promises.unlink(filePath);
                details.push({
                  filePathOrKey: filePath,
                  cleanupType: 'temporary',
                  sizeBytes: stats.size,
                  provider: 'local',
                  reason: 'Temporary file deleted successfully',
                  status: 'cleaned',
                });
                bytesFreed += stats.size;
                temporaryFilesCleaned++;
              }
            }
          } catch (err: any) {
            errors.push({
              item: filePath,
              error: err?.message || 'Failed to process temporary file',
            });
          }
        }
      }
    } catch (err: any) {
      errors.push({
        item: tempDir,
        error: err?.message || 'Failed to read temporary directory',
      });
    }

    const endTime = new Date();
    const summary: CleanupStatistics = {
      startTime,
      endTime,
      durationMs: endTime.getTime() - startTime.getTime(),
      totalFilesProcessed: details.length + errors.length,
      temporaryFilesCleaned,
      expiredFilesCleaned: 0,
      orphanFilesCleaned: 0,
      failedUploadsCleaned: 0,
      processingJobsCleaned: 0,
      bytesFreed,
      errorsCount: errors.length,
      isDryRun,
    };

    return { summary, details, errors };
  }

  /**
   * Clean up expired file records and delete their underlying storage objects
   */
  public async cleanExpiredFiles(options?: CleanupOptions): Promise<CleanupReport> {
    const startTime = new Date();
    const isDryRun = options?.dryRun ?? false;
    const policy = { ...this.retentionPolicy, ...options?.retentionPolicy };
    const batchSize = options?.batchSize || policy.batchSize;

    const details: CleanupReportItem[] = [];
    const errors: Array<{ item: string; error: string }> = [];
    let bytesFreed = 0;
    let expiredFilesCleaned = 0;

    const expirationThreshold = new Date(Date.now() - policy.expiredFileAgeMs);

    try {
      const expiredFiles = await File.find({
        expiresAt: { $lte: expirationThreshold },
        isDeleted: false,
      })
        .limit(batchSize)
        .exec();

      for (const fileRecord of expiredFiles) {
        const storageKey = fileRecord.storedName;

        try {
          if (isDryRun) {
            details.push({
              fileId: fileRecord._id.toString(),
              filePathOrKey: storageKey,
              cleanupType: 'expired',
              sizeBytes: fileRecord.size || 0,
              provider: fileRecord.storageProvider,
              reason: `File expired at ${fileRecord.expiresAt?.toISOString()}`,
              status: 'simulated',
            });
            bytesFreed += fileRecord.size || 0;
            expiredFilesCleaned++;
          } else {
            // Remove physical file from storage provider
            await this.storageProvider.delete(storageKey);

            // Mark database record as deleted & expired
            fileRecord.isDeleted = true;
            fileRecord.deletedAt = new Date();
            fileRecord.status = 'expired';
            await fileRecord.save();

            details.push({
              fileId: fileRecord._id.toString(),
              filePathOrKey: storageKey,
              cleanupType: 'expired',
              sizeBytes: fileRecord.size || 0,
              provider: fileRecord.storageProvider,
              reason: 'Expired file deleted from storage and DB updated',
              status: 'cleaned',
            });
            bytesFreed += fileRecord.size || 0;
            expiredFilesCleaned++;
          }
        } catch (err: any) {
          errors.push({
            item: fileRecord._id.toString(),
            error: err?.message || 'Failed to clean expired file',
          });
        }
      }
    } catch (err: any) {
      errors.push({
        item: 'expired_files_query',
        error: err?.message || 'Database query error during expired file cleanup',
      });
    }

    const endTime = new Date();
    const summary: CleanupStatistics = {
      startTime,
      endTime,
      durationMs: endTime.getTime() - startTime.getTime(),
      totalFilesProcessed: details.length + errors.length,
      temporaryFilesCleaned: 0,
      expiredFilesCleaned,
      orphanFilesCleaned: 0,
      failedUploadsCleaned: 0,
      processingJobsCleaned: 0,
      bytesFreed,
      errorsCount: errors.length,
      isDryRun,
    };

    return { summary, details, errors };
  }

  /**
   * Clean up orphan physical files in local upload directory that have no DB references
   */
  public async cleanOrphanFiles(options?: CleanupOptions): Promise<CleanupReport> {
    const startTime = new Date();
    const isDryRun = options?.dryRun ?? false;
    const policy = { ...this.retentionPolicy, ...options?.retentionPolicy };
    const uploadsDir = path.join(process.cwd(), 'server', 'src', 'uploads');

    const details: CleanupReportItem[] = [];
    const errors: Array<{ item: string; error: string }> = [];
    let bytesFreed = 0;
    let orphanFilesCleaned = 0;

    try {
      if (fs.existsSync(uploadsDir)) {
        const files = await fs.promises.readdir(uploadsDir);
        const now = Date.now();

        for (const fileName of files) {
          if (fileName === '.gitkeep') continue;
          const filePath = path.join(uploadsDir, fileName);

          try {
            const stats = await fs.promises.stat(filePath);
            if (stats.isDirectory()) continue;

            const ageMs = now - stats.mtimeMs;
            if (ageMs < policy.orphanFileAgeMs) continue;

            // Check if file exists in DB as an active file
            const dbMatch = await File.findOne({
              storedName: fileName,
              isDeleted: false,
            }).exec();

            if (!dbMatch) {
              if (isDryRun) {
                details.push({
                  filePathOrKey: fileName,
                  cleanupType: 'orphan',
                  sizeBytes: stats.size,
                  provider: 'local',
                  reason: 'Orphan file found without matching active DB metadata',
                  status: 'simulated',
                });
                bytesFreed += stats.size;
                orphanFilesCleaned++;
              } else {
                await fs.promises.unlink(filePath);
                details.push({
                  filePathOrKey: fileName,
                  cleanupType: 'orphan',
                  sizeBytes: stats.size,
                  provider: 'local',
                  reason: 'Orphan file unlinked from uploads storage',
                  status: 'cleaned',
                });
                bytesFreed += stats.size;
                orphanFilesCleaned++;
              }
            }
          } catch (err: any) {
            errors.push({
              item: filePath,
              error: err?.message || 'Failed processing orphan file candidate',
            });
          }
        }
      }
    } catch (err: any) {
      errors.push({
        item: uploadsDir,
        error: err?.message || 'Failed reading uploads directory for orphan cleanup',
      });
    }

    const endTime = new Date();
    const summary: CleanupStatistics = {
      startTime,
      endTime,
      durationMs: endTime.getTime() - startTime.getTime(),
      totalFilesProcessed: details.length + errors.length,
      temporaryFilesCleaned: 0,
      expiredFilesCleaned: 0,
      orphanFilesCleaned,
      failedUploadsCleaned: 0,
      processingJobsCleaned: 0,
      bytesFreed,
      errorsCount: errors.length,
      isDryRun,
    };

    return { summary, details, errors };
  }

  /**
   * Clean up stalled or failed upload attempts exceeding upload timeout
   */
  public async cleanFailedUploads(options?: CleanupOptions): Promise<CleanupReport> {
    const startTime = new Date();
    const isDryRun = options?.dryRun ?? false;
    const policy = { ...this.retentionPolicy, ...options?.retentionPolicy };
    const batchSize = options?.batchSize || policy.batchSize;

    const details: CleanupReportItem[] = [];
    const errors: Array<{ item: string; error: string }> = [];
    let bytesFreed = 0;
    let failedUploadsCleaned = 0;

    const cutoffDate = new Date(Date.now() - policy.failedUploadTimeoutMs);

    try {
      const failedFiles = await File.find({
        status: { $in: ['uploading', 'failed'] },
        createdAt: { $lte: cutoffDate },
        isDeleted: false,
      })
        .limit(batchSize)
        .exec();

      for (const fileRecord of failedFiles) {
        try {
          if (isDryRun) {
            details.push({
              fileId: fileRecord._id.toString(),
              filePathOrKey: fileRecord.storedName,
              cleanupType: 'failed_upload',
              sizeBytes: fileRecord.size || 0,
              provider: fileRecord.storageProvider,
              reason: `Failed upload exceeded timeout threshold (${Math.round(policy.failedUploadTimeoutMs / 60000)}m)`,
              status: 'simulated',
            });
            bytesFreed += fileRecord.size || 0;
            failedUploadsCleaned++;
          } else {
            // Attempt deleting physical file if it exists
            await this.storageProvider.delete(fileRecord.storedName);

            fileRecord.isDeleted = true;
            fileRecord.deletedAt = new Date();
            fileRecord.status = 'deleted';
            await fileRecord.save();

            details.push({
              fileId: fileRecord._id.toString(),
              filePathOrKey: fileRecord.storedName,
              cleanupType: 'failed_upload',
              sizeBytes: fileRecord.size || 0,
              provider: fileRecord.storageProvider,
              reason: 'Stalled upload record cleaned and purged',
              status: 'cleaned',
            });
            bytesFreed += fileRecord.size || 0;
            failedUploadsCleaned++;
          }
        } catch (err: any) {
          errors.push({
            item: fileRecord._id.toString(),
            error: err?.message || 'Failed to clean failed upload record',
          });
        }
      }
    } catch (err: any) {
      errors.push({
        item: 'failed_uploads_query',
        error: err?.message || 'Error querying failed upload records',
      });
    }

    const endTime = new Date();
    const summary: CleanupStatistics = {
      startTime,
      endTime,
      durationMs: endTime.getTime() - startTime.getTime(),
      totalFilesProcessed: details.length + errors.length,
      temporaryFilesCleaned: 0,
      expiredFilesCleaned: 0,
      orphanFilesCleaned: 0,
      failedUploadsCleaned,
      processingJobsCleaned: 0,
      bytesFreed,
      errorsCount: errors.length,
      isDryRun,
    };

    return { summary, details, errors };
  }

  /**
   * Clean up old processing job entries past job retention policy
   */
  public async cleanProcessingJobs(options?: CleanupOptions): Promise<CleanupReport> {
    const startTime = new Date();
    const isDryRun = options?.dryRun ?? false;
    const policy = { ...this.retentionPolicy, ...options?.retentionPolicy };
    const batchSize = options?.batchSize || policy.batchSize;

    const details: CleanupReportItem[] = [];
    const errors: Array<{ item: string; error: string }> = [];
    let processingJobsCleaned = 0;

    const cutoffDate = new Date(Date.now() - policy.processingJobMaxAgeMs);

    try {
      const oldJobs = await ProcessingJob.find({
        status: { $in: ['completed', 'failed', 'cancelled'] },
        updatedAt: { $lte: cutoffDate },
        isDeleted: false,
      })
        .limit(batchSize)
        .exec();

      for (const job of oldJobs) {
        try {
          if (isDryRun) {
            details.push({
              fileId: job._id.toString(),
              filePathOrKey: `Job:${job._id.toString()}`,
              cleanupType: 'processing_jobs',
              sizeBytes: 0,
              provider: 'database',
              reason: `Processing job completed past retention cutoff (${job.updatedAt.toISOString()})`,
              status: 'simulated',
            });
            processingJobsCleaned++;
          } else {
            job.isDeleted = true;
            job.deletedAt = new Date();
            await job.save();

            details.push({
              fileId: job._id.toString(),
              filePathOrKey: `Job:${job._id.toString()}`,
              cleanupType: 'processing_jobs',
              sizeBytes: 0,
              provider: 'database',
              reason: 'Old processing job marked as deleted',
              status: 'cleaned',
            });
            processingJobsCleaned++;
          }
        } catch (err: any) {
          errors.push({
            item: job._id.toString(),
            error: err?.message || 'Failed to soft delete processing job',
          });
        }
      }
    } catch (err: any) {
      errors.push({
        item: 'processing_jobs_query',
        error: err?.message || 'Error querying old processing jobs',
      });
    }

    const endTime = new Date();
    const summary: CleanupStatistics = {
      startTime,
      endTime,
      durationMs: endTime.getTime() - startTime.getTime(),
      totalFilesProcessed: details.length + errors.length,
      temporaryFilesCleaned: 0,
      expiredFilesCleaned: 0,
      orphanFilesCleaned: 0,
      failedUploadsCleaned: 0,
      processingJobsCleaned,
      bytesFreed: 0,
      errorsCount: errors.length,
      isDryRun,
    };

    return { summary, details, errors };
  }

  /**
   * Run specific task category or run all cleanup tasks
   */
  public async runCleanupTask(
    taskType: CleanupType,
    options?: CleanupOptions
  ): Promise<CleanupReport> {
    switch (taskType) {
      case 'temporary':
        return this.cleanTemporaryFiles(options);
      case 'expired':
        return this.cleanExpiredFiles(options);
      case 'orphan':
        return this.cleanOrphanFiles(options);
      case 'failed_upload':
        return this.cleanFailedUploads(options);
      case 'processing_jobs':
        return this.cleanProcessingJobs(options);
      case 'all':
        return this.runAllCleanups(options);
      default:
        throw new Error(`Unsupported cleanup task type: '${taskType}'`);
    }
  }

  /**
   * Execute full lifecycle cleanup suite and aggregate statistics into a single report
   */
  public async runAllCleanups(options?: CleanupOptions): Promise<CleanupReport> {
    const startTime = new Date();
    const isDryRun = options?.dryRun ?? false;

    const tempReport = await this.cleanTemporaryFiles(options);
    const expiredReport = await this.cleanExpiredFiles(options);
    const orphanReport = await this.cleanOrphanFiles(options);
    const failedUploadsReport = await this.cleanFailedUploads(options);
    const jobsReport = await this.cleanProcessingJobs(options);

    const allReports = [tempReport, expiredReport, orphanReport, failedUploadsReport, jobsReport];

    const details = allReports.flatMap((r) => r.details);
    const errors = allReports.flatMap((r) => r.errors);

    const endTime = new Date();
    const summary: CleanupStatistics = {
      startTime,
      endTime,
      durationMs: endTime.getTime() - startTime.getTime(),
      totalFilesProcessed: details.length + errors.length,
      temporaryFilesCleaned: tempReport.summary.temporaryFilesCleaned,
      expiredFilesCleaned: expiredReport.summary.expiredFilesCleaned,
      orphanFilesCleaned: orphanReport.summary.orphanFilesCleaned,
      failedUploadsCleaned: failedUploadsReport.summary.failedUploadsCleaned,
      processingJobsCleaned: jobsReport.summary.processingJobsCleaned,
      bytesFreed: allReports.reduce((acc, r) => acc + r.summary.bytesFreed, 0),
      errorsCount: errors.length,
      isDryRun,
    };

    return { summary, details, errors };
  }

  /**
   * Non-destructive storage vs database consistency audit
   */
  public async checkStorageConsistency(
    options?: ConsistencyCheckOptions
  ): Promise<ConsistencyCheckResult> {
    const limit = options?.sampleLimit || 500;
    const missingPhysicalFiles: Array<{ fileId: string; storedName: string; provider: string }> = [];
    const orphanedStorageItems: Array<{ keyOrPath: string; size: number; provider: string }> = [];

    const activeFiles = await File.find({ isDeleted: false }).limit(limit).exec();

    for (const fileRecord of activeFiles) {
      try {
        const physicalExists = await this.storageProvider.exists(fileRecord.storedName);
        if (!physicalExists) {
          missingPhysicalFiles.push({
            fileId: fileRecord._id.toString(),
            storedName: fileRecord.storedName,
            provider: fileRecord.storageProvider,
          });
        }
      } catch (err) {
        missingPhysicalFiles.push({
          fileId: fileRecord._id.toString(),
          storedName: fileRecord.storedName,
          provider: fileRecord.storageProvider,
        });
      }
    }

    // Inspect local physical storage for missing DB entries
    const uploadsDir = path.join(process.cwd(), 'server', 'src', 'uploads');
    let totalStorageItems = 0;

    if (fs.existsSync(uploadsDir)) {
      const files = await fs.promises.readdir(uploadsDir);
      totalStorageItems = files.length;

      for (const fileName of files.slice(0, limit)) {
        if (fileName === '.gitkeep') continue;
        const dbEntry = await File.findOne({ storedName: fileName, isDeleted: false }).exec();
        if (!dbEntry) {
          const stats = await fs.promises.stat(path.join(uploadsDir, fileName)).catch(() => null);
          orphanedStorageItems.push({
            keyOrPath: fileName,
            size: stats ? stats.size : 0,
            provider: 'local',
          });
        }
      }
    }

    return {
      totalDbRecordsChecked: activeFiles.length,
      totalStorageItemsChecked: totalStorageItems,
      missingPhysicalFiles,
      orphanedStorageItems,
      isConsistent: missingPhysicalFiles.length === 0 && orphanedStorageItems.length === 0,
      checkedAt: new Date(),
    };
  }

  /**
   * Retry failed or interrupted upload tasks
   */
  public async retryFailedUploads(
    options?: RetryUploadOptions
  ): Promise<RetryUploadResult> {
    const maxAttempts = options?.maxAttempts || 3;
    const batchSize = options?.batchSize || 20;

    const details: Array<{ fileId: string; status: string; message?: string }> = [];
    let succeededCount = 0;
    let failedCount = 0;

    const failedFiles = await File.find({
      status: 'failed',
      isDeleted: false,
    })
      .limit(batchSize)
      .exec();

    for (const fileRecord of failedFiles) {
      try {
        // Reset status to allow retry processing
        fileRecord.status = 'uploading';
        fileRecord.processingStatus = 'pending';
        await fileRecord.save();

        succeededCount++;
        details.push({
          fileId: fileRecord._id.toString(),
          status: 'rescheduled',
          message: 'Upload status reset to pending for retry',
        });
      } catch (err: any) {
        failedCount++;
        details.push({
          fileId: fileRecord._id.toString(),
          status: 'failed',
          message: err?.message || 'Retry attempt failed',
        });
      }
    }

    return {
      retriedCount: failedFiles.length,
      succeededCount,
      failedCount,
      details,
    };
  }
}
