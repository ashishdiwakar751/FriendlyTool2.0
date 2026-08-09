import { StorageType } from '../storage/storage.types.js';

/**
 * Supported cleanup task categories
 */
export type CleanupType =
  | 'temporary'
  | 'expired'
  | 'orphan'
  | 'failed_upload'
  | 'processing_jobs'
  | 'all';

/**
 * Scheduler task interval presets
 */
export type ScheduleInterval = 'hourly' | 'daily' | 'weekly' | 'manual';

/**
 * Pluggable background queue & execution engine types for future readiness
 */
export type QueueEngineType = 'cron' | 'bullmq' | 'redis' | 'worker_threads' | 'internal';

/**
 * Configurable Retention Policy thresholds for various file lifecycle states
 */
export interface RetentionPolicy {
  /** Max age of local temporary files before cleanup (in milliseconds). Default: 24 hours */
  tempFileAgeMs: number;
  /** Grace period after expiration timestamp before permanently purging expired files (in ms). Default: 0 */
  expiredFileAgeMs: number;
  /** Max allowed age for stuck/stalled 'uploading' or 'failed' status files (in ms). Default: 2 hours */
  failedUploadTimeoutMs: number;
  /** Retention period for completed or failed processing jobs (in ms). Default: 7 days */
  processingJobMaxAgeMs: number;
  /** Age threshold before unreferenced/orphan files are removed (in ms). Default: 24 hours */
  orphanFileAgeMs: number;
  /** Default batch size per cleanup iteration */
  batchSize: number;
}

/**
 * Options to customize cleanup execution
 */
export interface CleanupOptions {
  /** If true, simulates cleanup actions without actually deleting files or database records */
  dryRun?: boolean;
  /** Specific cleanup types to run. Defaults to all if omitted */
  targetTypes?: CleanupType[];
  /** Custom retention policy overrides for this run */
  retentionPolicy?: Partial<RetentionPolicy>;
  /** Maximum number of records/files to process in one batch */
  batchSize?: number;
  /** Specific storage provider type to target (e.g., local, cloudinary) */
  storageProviderType?: StorageType;
  /** Custom path to temporary workspace directory */
  tempDirectoryPath?: string;
}

/**
 * Quantitative metrics collected during a cleanup run
 */
export interface CleanupStatistics {
  startTime: Date;
  endTime: Date;
  durationMs: number;
  totalFilesProcessed: number;
  temporaryFilesCleaned: number;
  expiredFilesCleaned: number;
  orphanFilesCleaned: number;
  failedUploadsCleaned: number;
  processingJobsCleaned: number;
  bytesFreed: number;
  errorsCount: number;
  isDryRun: boolean;
}

/**
 * Detailed item entry in a cleanup report
 */
export interface CleanupReportItem {
  fileId?: string;
  filePathOrKey: string;
  cleanupType: CleanupType;
  sizeBytes: number;
  provider: string;
  reason: string;
  status: 'cleaned' | 'simulated' | 'failed' | 'skipped';
  error?: string;
}

/**
 * Full execution report generated after cleanup completion
 */
export interface CleanupReport {
  summary: CleanupStatistics;
  details: CleanupReportItem[];
  errors: Array<{ item: string; error: string }>;
}

/**
 * Options for running storage vs. database consistency checks
 */
export interface ConsistencyCheckOptions {
  /** Target storage providers to inspect */
  providerTypes?: StorageType[];
  /** Inspect physical storage directories/buckets for items missing DB records */
  checkPhysicalStorage?: boolean;
  /** Inspect DB records for missing physical files */
  checkDatabaseRecords?: boolean;
  /** Maximum sample limit for consistency scan */
  sampleLimit?: number;
}

/**
 * Result of a non-destructive storage consistency audit
 */
export interface ConsistencyCheckResult {
  totalDbRecordsChecked: number;
  totalStorageItemsChecked: number;
  missingPhysicalFiles: Array<{ fileId: string; storedName: string; provider: string }>;
  orphanedStorageItems: Array<{ keyOrPath: string; size: number; provider: string }>;
  isConsistent: boolean;
  checkedAt: Date;
}

/**
 * Options for retrying failed uploads
 */
export interface RetryUploadOptions {
  /** Maximum retry attempts per file record */
  maxAttempts?: number;
  /** Minimum age of failed upload to consider for retry (in ms) */
  olderThanMs?: number;
  /** Batch limit for retry attempts */
  batchSize?: number;
}

/**
 * Results from a retry upload execution
 */
export interface RetryUploadResult {
  retriedCount: number;
  succeededCount: number;
  failedCount: number;
  details: Array<{ fileId: string; status: string; message?: string }>;
}

/**
 * Configuration options for the Lifecycle Scheduler
 */
export interface SchedulerConfig {
  hourlyIntervalMs?: number;
  dailyIntervalMs?: number;
  weeklyIntervalMs?: number;
  queueEngine?: QueueEngineType;
  autoStart?: boolean;
}

/**
 * Status snapshot of a scheduled lifecycle task
 */
export interface ScheduledTaskStatus {
  interval: ScheduleInterval;
  isScheduled: boolean;
  lastRunAt?: Date;
  nextRunAt?: Date;
  runCount: number;
  engine: QueueEngineType;
}

/**
 * Future-ready queue worker payload structure for BullMQ / Redis / Worker Threads
 */
export interface WorkerJobData {
  jobId: string;
  taskType: CleanupType;
  interval: ScheduleInterval;
  options: CleanupOptions;
  enqueuedAt: Date;
}
