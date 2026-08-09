import { IStorageProvider } from '../storage/storage.interface.js';
import {
  CleanupOptions,
  CleanupReport,
  CleanupType,
  ConsistencyCheckOptions,
  ConsistencyCheckResult,
  RetentionPolicy,
  RetryUploadOptions,
  RetryUploadResult,
  ScheduledTaskStatus,
  SchedulerConfig,
  ScheduleInterval,
  WorkerJobData,
} from './lifecycle.types.js';

/**
 * Interface contract for File Lifecycle Manager service
 */
export interface ILifecycleService {
  /**
   * Clean up stale temporary files from local temp storage workspace
   */
  cleanTemporaryFiles(options?: CleanupOptions): Promise<CleanupReport>;

  /**
   * Clean up expired file records and delete their physical storage assets
   */
  cleanExpiredFiles(options?: CleanupOptions): Promise<CleanupReport>;

  /**
   * Clean up orphan files in storage that have no corresponding DB records
   */
  cleanOrphanFiles(options?: CleanupOptions): Promise<CleanupReport>;

  /**
   * Clean up stalled or failed file upload attempts exceeding timeout
   */
  cleanFailedUploads(options?: CleanupOptions): Promise<CleanupReport>;

  /**
   * Clean up old processing job logs and records
   */
  cleanProcessingJobs(options?: CleanupOptions): Promise<CleanupReport>;

  /**
   * Run a specific cleanup task category or all cleanup tasks
   */
  runCleanupTask(taskType: CleanupType, options?: CleanupOptions): Promise<CleanupReport>;

  /**
   * Execute all lifecycle cleanup tasks sequentially and return an aggregated report
   */
  runAllCleanups(options?: CleanupOptions): Promise<CleanupReport>;

  /**
   * Audit storage providers against database records without making destructive changes
   */
  checkStorageConsistency(options?: ConsistencyCheckOptions): Promise<ConsistencyCheckResult>;

  /**
   * Retry failed or interrupted upload tasks
   */
  retryFailedUploads(options?: RetryUploadOptions): Promise<RetryUploadResult>;

  /**
   * Retrieve current retention policy configuration
   */
  getRetentionPolicy(): RetentionPolicy;

  /**
   * Update retention policy configuration dynamically
   */
  setRetentionPolicy(policy: Partial<RetentionPolicy>): void;
}

/**
 * Interface contract for File Lifecycle Scheduler
 */
export interface ILifecycleScheduler {
  /**
   * Start a scheduled cleanup job for a designated interval preset
   */
  scheduleTask(interval: ScheduleInterval, options?: CleanupOptions): void;

  /**
   * Start automated hourly cleanup schedule
   */
  startHourly(options?: CleanupOptions): void;

  /**
   * Start automated daily cleanup schedule
   */
  startDaily(options?: CleanupOptions): void;

  /**
   * Start automated weekly cleanup schedule
   */
  startWeekly(options?: CleanupOptions): void;

  /**
   * Manually trigger immediate execution of full cleanup cycle
   */
  triggerManual(options?: CleanupOptions): Promise<CleanupReport>;

  /**
   * Stop scheduled execution for a specific interval preset
   */
  stopTask(interval: ScheduleInterval): void;

  /**
   * Stop all scheduled cleanup tasks and clear active timers
   */
  stopAll(): void;

  /**
   * Get current status of a scheduled cleanup task
   */
  getTaskStatus(interval: ScheduleInterval): ScheduledTaskStatus;

  /**
   * Get current statuses of all scheduled cleanup tasks
   */
  getAllTaskStatuses(): ScheduledTaskStatus[];
}

/**
 * Interface contract for Lifecycle Factory
 */
export interface ILifecycleFactory {
  /**
   * Instantiates or retrieves a configured ILifecycleService instance
   */
  createService(
    customStorageProvider?: IStorageProvider,
    customRetention?: Partial<RetentionPolicy>
  ): ILifecycleService;

  /**
   * Instantiates or retrieves an ILifecycleScheduler instance
   */
  createScheduler(
    service?: ILifecycleService,
    config?: SchedulerConfig
  ): ILifecycleScheduler;
}

/**
 * Extension handler interface for external job queues (BullMQ, Redis, Worker Threads)
 */
export interface ICleanupTaskHandler {
  readonly name: string;
  execute(jobData: WorkerJobData): Promise<CleanupReport>;
}
