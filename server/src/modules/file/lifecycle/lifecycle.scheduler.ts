import { ICleanupTaskHandler, ILifecycleScheduler, ILifecycleService } from './lifecycle.interface.js';
import {
  CleanupOptions,
  CleanupReport,
  QueueEngineType,
  ScheduledTaskStatus,
  SchedulerConfig,
  ScheduleInterval,
  WorkerJobData,
} from './lifecycle.types.js';

/**
 * Robust File Lifecycle Scheduler supporting hourly, daily, weekly, and manual cleanup tasks.
 * Designed with pluggable queue adapters for future readiness (BullMQ, Redis, Cron, Worker Threads).
 */
export class FileLifecycleScheduler implements ILifecycleScheduler {
  private lifecycleService: ILifecycleService;
  private config: Required<SchedulerConfig>;
  private activeTimers: Map<ScheduleInterval, NodeJS.Timeout> = new Map();
  private taskStatuses: Map<ScheduleInterval, ScheduledTaskStatus> = new Map();
  private queueHandlers: Map<QueueEngineType, ICleanupTaskHandler> = new Map();

  constructor(lifecycleService: ILifecycleService, config?: SchedulerConfig) {
    this.lifecycleService = lifecycleService;
    this.config = {
      hourlyIntervalMs: config?.hourlyIntervalMs || 60 * 60 * 1000, // 1 hour
      dailyIntervalMs: config?.dailyIntervalMs || 24 * 60 * 60 * 1000, // 24 hours
      weeklyIntervalMs: config?.weeklyIntervalMs || 7 * 24 * 60 * 60 * 1000, // 7 days
      queueEngine: config?.queueEngine || 'internal',
      autoStart: config?.autoStart ?? false,
    };

    this.initializeTaskStatuses();

    if (this.config.autoStart) {
      this.startHourly();
      this.startDaily();
      this.startWeekly();
    }
  }

  /**
   * Register a custom queue or worker handler (e.g., BullMQ, Redis Queue, Worker Thread runner)
   */
  public registerQueueHandler(engine: QueueEngineType, handler: ICleanupTaskHandler): void {
    this.queueHandlers.set(engine, handler);
  }

  /**
   * Start a scheduled task for a specific interval preset
   */
  public scheduleTask(interval: ScheduleInterval, options?: CleanupOptions): void {
    this.stopTask(interval);

    let delayMs: number;
    switch (interval) {
      case 'hourly':
        delayMs = this.config.hourlyIntervalMs;
        break;
      case 'daily':
        delayMs = this.config.dailyIntervalMs;
        break;
      case 'weekly':
        delayMs = this.config.weeklyIntervalMs;
        break;
      case 'manual':
        // Manual triggers execute on-demand without interval loop
        return;
      default:
        throw new Error(`Unsupported schedule interval: '${interval}'`);
    }

    const timer = setInterval(async () => {
      await this.executeScheduledTask(interval, options);
    }, delayMs);

    // Ensure timer does not prevent process exit if unref is available
    if (timer.unref) {
      timer.unref();
    }

    this.activeTimers.set(interval, timer);

    const currentStatus = this.taskStatuses.get(interval);
    if (currentStatus) {
      currentStatus.isScheduled = true;
      currentStatus.nextRunAt = new Date(Date.now() + delayMs);
    }
  }

  /**
   * Start automated hourly cleanup preset
   */
  public startHourly(options?: CleanupOptions): void {
    this.scheduleTask('hourly', {
      ...options,
      targetTypes: options?.targetTypes || ['temporary', 'failed_upload'],
    });
  }

  /**
   * Start automated daily cleanup preset
   */
  public startDaily(options?: CleanupOptions): void {
    this.scheduleTask('daily', {
      ...options,
      targetTypes: options?.targetTypes || ['expired', 'orphan', 'processing_jobs'],
    });
  }

  /**
   * Start automated weekly cleanup preset
   */
  public startWeekly(options?: CleanupOptions): void {
    this.scheduleTask('weekly', {
      ...options,
      targetTypes: options?.targetTypes || ['all'],
    });
  }

  /**
   * Manually trigger immediate execution of full lifecycle cleanup
   */
  public async triggerManual(options?: CleanupOptions): Promise<CleanupReport> {
    const manualStatus = this.taskStatuses.get('manual');
    if (manualStatus) {
      manualStatus.lastRunAt = new Date();
      manualStatus.runCount++;
    }

    // Check if a registered background queue engine should handle this task (BullMQ, Redis, etc.)
    const queueHandler = this.queueHandlers.get(this.config.queueEngine);
    if (queueHandler && this.config.queueEngine !== 'internal') {
      const jobData: WorkerJobData = {
        jobId: `manual_${Date.now()}`,
        taskType: 'all',
        interval: 'manual',
        options: options || {},
        enqueuedAt: new Date(),
      };
      return queueHandler.execute(jobData);
    }

    return this.lifecycleService.runAllCleanups(options);
  }

  /**
   * Stop scheduled execution for a specific interval preset
   */
  public stopTask(interval: ScheduleInterval): void {
    const timer = this.activeTimers.get(interval);
    if (timer) {
      clearInterval(timer);
      this.activeTimers.delete(interval);
    }

    const currentStatus = this.taskStatuses.get(interval);
    if (currentStatus) {
      currentStatus.isScheduled = false;
      currentStatus.nextRunAt = undefined;
    }
  }

  /**
   * Stop all active scheduled cleanup tasks
   */
  public stopAll(): void {
    for (const interval of this.activeTimers.keys()) {
      this.stopTask(interval);
    }
  }

  /**
   * Get status summary of a scheduled interval task
   */
  public getTaskStatus(interval: ScheduleInterval): ScheduledTaskStatus {
    const status = this.taskStatuses.get(interval);
    if (!status) {
      throw new Error(`Invalid interval preset: '${interval}'`);
    }
    return { ...status };
  }

  /**
   * Get current status of all scheduled interval tasks
   */
  public getAllTaskStatuses(): ScheduledTaskStatus[] {
    return Array.from(this.taskStatuses.values()).map((s) => ({ ...s }));
  }

  /**
   * Execute scheduled task for designated interval and update metrics
   */
  private async executeScheduledTask(
    interval: ScheduleInterval,
    options?: CleanupOptions
  ): Promise<CleanupReport> {
    const status = this.taskStatuses.get(interval);
    if (status) {
      status.lastRunAt = new Date();
      status.runCount++;
    }

    let delayMs = 60 * 60 * 1000;
    if (interval === 'hourly') delayMs = this.config.hourlyIntervalMs;
    if (interval === 'daily') delayMs = this.config.dailyIntervalMs;
    if (interval === 'weekly') delayMs = this.config.weeklyIntervalMs;

    if (status) {
      status.nextRunAt = new Date(Date.now() + delayMs);
    }

    // Check for registered queue handler (BullMQ / Redis / Worker Threads)
    const queueHandler = this.queueHandlers.get(this.config.queueEngine);
    if (queueHandler && this.config.queueEngine !== 'internal') {
      const jobData: WorkerJobData = {
        jobId: `${interval}_${Date.now()}`,
        taskType: 'all',
        interval,
        options: options || {},
        enqueuedAt: new Date(),
      };
      return queueHandler.execute(jobData);
    }

    const targetTypes = options?.targetTypes;
    if (targetTypes && targetTypes.length > 0) {
      const reports: CleanupReport[] = [];
      for (const type of targetTypes) {
        reports.push(await this.lifecycleService.runCleanupTask(type, options));
      }
      return this.aggregateReports(reports);
    }

    return this.lifecycleService.runAllCleanups(options);
  }

  /**
   * Helper to initialize status maps
   */
  private initializeTaskStatuses(): void {
    const intervals: ScheduleInterval[] = ['hourly', 'daily', 'weekly', 'manual'];

    for (const interval of intervals) {
      this.taskStatuses.set(interval, {
        interval,
        isScheduled: false,
        runCount: 0,
        engine: this.config.queueEngine,
      });
    }
  }

  /**
   * Helper to aggregate multiple cleanup reports into one
   */
  private aggregateReports(reports: CleanupReport[]): CleanupReport {
    const details = reports.flatMap((r) => r.details);
    const errors = reports.flatMap((r) => r.errors);

    const summary = {
      startTime: reports[0]?.summary.startTime || new Date(),
      endTime: reports[reports.length - 1]?.summary.endTime || new Date(),
      durationMs: reports.reduce((acc, r) => acc + r.summary.durationMs, 0),
      totalFilesProcessed: reports.reduce((acc, r) => acc + r.summary.totalFilesProcessed, 0),
      temporaryFilesCleaned: reports.reduce((acc, r) => acc + r.summary.temporaryFilesCleaned, 0),
      expiredFilesCleaned: reports.reduce((acc, r) => acc + r.summary.expiredFilesCleaned, 0),
      orphanFilesCleaned: reports.reduce((acc, r) => acc + r.summary.orphanFilesCleaned, 0),
      failedUploadsCleaned: reports.reduce((acc, r) => acc + r.summary.failedUploadsCleaned, 0),
      processingJobsCleaned: reports.reduce((acc, r) => acc + r.summary.processingJobsCleaned, 0),
      bytesFreed: reports.reduce((acc, r) => acc + r.summary.bytesFreed, 0),
      errorsCount: errors.length,
      isDryRun: reports.some((r) => r.summary.isDryRun),
    };

    return { summary, details, errors };
  }
}
