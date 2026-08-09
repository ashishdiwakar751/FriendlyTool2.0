/**
 * Queue Engine - Factory & In-Memory Queue Adapter
 * Implements Factory Pattern for queue creation and in-memory queue reference implementation.
 */

import { randomUUID } from 'crypto';
import {
  IQueueAdapter,
  IJob,
} from './queue.interface.js';
import {
  JobStatus,
  JobPriority,
  JobPriorityWeight,
  JobOptions,
  JobRecord,
  QueueMetrics,
  QueueConfig,
  QueueAdapterType,
  QueueError,
  QueueErrorCode,
} from './queue.types.js';

export class InMemoryQueueAdapter<T = unknown> implements IQueueAdapter<T> {
  public readonly name: string;
  private readonly config: QueueConfig;

  private jobs: Map<string, JobRecord<T>> = new Map();
  private waitingQueue: string[] = []; // Job IDs sorted by priority
  private delayedQueue: Map<string, NodeJS.Timeout> = new Map();
  private dlq: Map<string, JobRecord<T>> = new Map();

  private totalProcessed = 0;
  private totalProcessingTimeMs = 0;

  constructor(config: QueueConfig) {
    this.name = config.name;
    this.config = config;
  }

  public async enqueue(
    jobName: string,
    data: T,
    options?: JobOptions,
  ): Promise<JobRecord<T>> {
    const jobRecord = QueueFactory.createJobRecord<T>(
      this.name,
      jobName,
      data,
      { ...this.config.defaultJobOptions, ...options },
    );

    this.jobs.set(jobRecord.id, jobRecord);

    if (jobRecord.options.delayMs > 0) {
      jobRecord.status = JobStatus.DELAYED;
      jobRecord.delayUntil = new Date(
        Date.now() + jobRecord.options.delayMs,
      );

      const timer = setTimeout(() => {
        this.delayedQueue.delete(jobRecord.id);
        if (jobRecord.status === JobStatus.DELAYED) {
          jobRecord.status = JobStatus.WAITING;
          this.addToWaitingQueue(jobRecord.id);
        }
      }, jobRecord.options.delayMs);

      this.delayedQueue.set(jobRecord.id, timer);
    } else {
      jobRecord.status = JobStatus.WAITING;
      this.addToWaitingQueue(jobRecord.id);
    }

    return jobRecord;
  }

  public async dequeue(): Promise<JobRecord<T> | undefined> {
    if (this.waitingQueue.length === 0) {
      return undefined;
    }

    const jobId = this.waitingQueue.shift();
    if (!jobId) return undefined;

    const jobRecord = this.jobs.get(jobId);
    if (!jobRecord || jobRecord.status !== JobStatus.WAITING) {
      return this.dequeue(); // Skip cancelled or invalid state jobs
    }

    jobRecord.status = JobStatus.ACTIVE;
    jobRecord.processedAt = new Date();
    jobRecord.attempts += 1;

    return jobRecord;
  }

  public async getJob(jobId: string): Promise<JobRecord<T> | undefined> {
    return this.jobs.get(jobId) || this.dlq.get(jobId);
  }

  public async cancelJob(jobId: string, reason?: string): Promise<boolean> {
    const jobRecord = this.jobs.get(jobId);
    if (!jobRecord) return false;

    if (
      jobRecord.status === JobStatus.COMPLETED ||
      jobRecord.status === JobStatus.FAILED ||
      jobRecord.status === JobStatus.DLQ
    ) {
      return false;
    }

    jobRecord.status = JobStatus.CANCELLED;
    jobRecord.error = reason || 'Job cancelled by user request';

    // Clear delayed timer if present
    const timer = this.delayedQueue.get(jobId);
    if (timer) {
      clearTimeout(timer);
      this.delayedQueue.delete(jobId);
    }

    // Remove from waiting queue
    this.waitingQueue = this.waitingQueue.filter((id) => id !== jobId);
    return true;
  }

  public async getMetrics(): Promise<QueueMetrics> {
    let waitingCount = 0;
    let delayedCount = 0;
    let activeCount = 0;
    let completedCount = 0;
    let failedCount = 0;

    for (const job of this.jobs.values()) {
      switch (job.status) {
        case JobStatus.WAITING:
          waitingCount++;
          break;
        case JobStatus.DELAYED:
          delayedCount++;
          break;
        case JobStatus.ACTIVE:
          activeCount++;
          break;
        case JobStatus.COMPLETED:
          completedCount++;
          break;
        case JobStatus.FAILED:
          failedCount++;
          break;
      }
    }

    const avgProcessingTimeMs =
      this.totalProcessed > 0
        ? Math.round(this.totalProcessingTimeMs / this.totalProcessed)
        : 0;

    return {
      queueName: this.name,
      waitingCount,
      delayedCount,
      activeCount,
      completedCount,
      failedCount,
      dlqCount: this.dlq.size,
      totalProcessedCount: this.totalProcessed,
      avgProcessingTimeMs,
    };
  }

  public async getDLQJobs(): Promise<JobRecord<T>[]> {
    return Array.from(this.dlq.values());
  }

  public async retryDLQJob(jobId: string): Promise<boolean> {
    const jobRecord = this.dlq.get(jobId);
    if (!jobRecord) return false;

    this.dlq.delete(jobId);
    jobRecord.status = JobStatus.WAITING;
    jobRecord.attempts = 0;
    jobRecord.error = undefined;
    jobRecord.stack = undefined;

    this.jobs.set(jobRecord.id, jobRecord);
    this.addToWaitingQueue(jobRecord.id);
    return true;
  }

  public markCompleted(jobId: string, result?: unknown): void {
    const jobRecord = this.jobs.get(jobId);
    if (!jobRecord) return;

    jobRecord.status = JobStatus.COMPLETED;
    jobRecord.completedAt = new Date();
    jobRecord.result = result;

    if (jobRecord.processedAt) {
      const duration =
        jobRecord.completedAt.getTime() - jobRecord.processedAt.getTime();
      this.totalProcessed++;
      this.totalProcessingTimeMs += duration;
    }

    if (jobRecord.options.removeOnComplete) {
      this.jobs.delete(jobId);
    }
  }

  public markFailed(jobId: string, error: Error): void {
    const jobRecord = this.jobs.get(jobId);
    if (!jobRecord) return;

    jobRecord.failedAt = new Date();
    jobRecord.error = error.message;
    jobRecord.stack = error.stack;

    if (jobRecord.attempts < jobRecord.options.maxRetries) {
      // Re-enqueue for retry with backoff delay
      const backoffDelay = Math.min(
        jobRecord.options.initialRetryDelayMs *
          Math.pow(jobRecord.options.backoffFactor, jobRecord.attempts - 1),
        60000,
      );

      jobRecord.status = JobStatus.DELAYED;
      jobRecord.delayUntil = new Date(Date.now() + backoffDelay);

      const timer = setTimeout(() => {
        this.delayedQueue.delete(jobId);
        if (jobRecord.status === JobStatus.DELAYED) {
          jobRecord.status = JobStatus.WAITING;
          this.addToWaitingQueue(jobId);
        }
      }, backoffDelay);

      this.delayedQueue.set(jobId, timer);
    } else {
      // Move to DLQ
      jobRecord.status = JobStatus.DLQ;
      this.jobs.delete(jobId);

      const maxDLQSize = this.config.maxDLQSize || 1000;
      if (this.dlq.size >= maxDLQSize) {
        const oldestKey = this.dlq.keys().next().value;
        if (oldestKey) this.dlq.delete(oldestKey);
      }
      this.dlq.set(jobId, jobRecord);

      if (jobRecord.options.removeOnFail) {
        this.dlq.delete(jobId);
      }
    }
  }

  public async clear(): Promise<void> {
    for (const timer of this.delayedQueue.values()) {
      clearTimeout(timer);
    }
    this.delayedQueue.clear();
    this.jobs.clear();
    this.waitingQueue = [];
    this.dlq.clear();
  }

  public async shutdown(): Promise<void> {
    await this.clear();
  }

  private addToWaitingQueue(jobId: string): void {
    this.waitingQueue.push(jobId);
    // Sort waiting queue by priority weight descending (highest priority first)
    this.waitingQueue.sort((a, b) => {
      const jobA = this.jobs.get(a);
      const jobB = this.jobs.get(b);
      const weightA = jobA ? JobPriorityWeight[jobA.priority] : 0;
      const weightB = jobB ? JobPriorityWeight[jobB.priority] : 0;
      return weightB - weightA;
    });
  }
}

export class QueueFactory {
  public static buildDefaultJobOptions(
    options?: JobOptions,
  ): Required<JobOptions> {
    return {
      priority: options?.priority || JobPriority.NORMAL,
      delayMs: options?.delayMs || 0,
      maxRetries: options?.maxRetries ?? 3,
      initialRetryDelayMs: options?.initialRetryDelayMs || 1000,
      backoffFactor: options?.backoffFactor || 2,
      timeoutMs: options?.timeoutMs || 30000,
      removeOnComplete: options?.removeOnComplete ?? false,
      removeOnFail: options?.removeOnFail ?? false,
      metadata: options?.metadata || {},
    };
  }

  public static createJobRecord<T = unknown>(
    queueName: string,
    name: string,
    data: T,
    options?: JobOptions,
  ): JobRecord<T> {
    const fullOptions = QueueFactory.buildDefaultJobOptions(options);

    return {
      id: `job_${randomUUID()}`,
      queueName,
      name,
      data,
      status: JobStatus.WAITING,
      priority: fullOptions.priority,
      options: fullOptions,
      attempts: 0,
      createdAt: new Date(),
    };
  }

  public static createAdapter<T = unknown>(
    config: QueueConfig,
  ): IQueueAdapter<T> {
    switch (config.adapterType) {
      case QueueAdapterType.IN_MEMORY:
        return new InMemoryQueueAdapter<T>(config);

      case QueueAdapterType.BULLMQ:
      case QueueAdapterType.REDIS:
      case QueueAdapterType.RABBITMQ:
        // Future adapter readiness stub: fallback to InMemory with warning if connection details unavailable
        if (!config.connectionUrl) {
          console.warn(
            `[QueueFactory] Connection URL missing for ${config.adapterType} adapter in queue "${config.name}". Falling back to IN_MEMORY adapter.`,
          );
          return new InMemoryQueueAdapter<T>(config);
        }
        throw new QueueError(
          `Adapter ${config.adapterType} is configured for queue "${config.name}". Connection driver interface ready for integration.`,
          QueueErrorCode.ADAPTER_ERROR,
          { config },
        );

      default:
        return new InMemoryQueueAdapter<T>(config);
    }
  }

  public static toJobContract<T = unknown>(
    record: JobRecord<T>,
    onProgress?: (percent: number, message?: string) => void,
  ): IJob<T> {
    return {
      id: record.id,
      queueName: record.queueName,
      name: record.name,
      data: record.data,
      priority: record.priority,
      options: record.options,
      createdAt: record.createdAt,
      status: record.status,
      attempts: record.attempts,
      progressPercent: 0,
      updateProgress: (percent: number, message?: string) => {
        if (onProgress) {
          onProgress(percent, message);
        }
      },
    };
  }
}
