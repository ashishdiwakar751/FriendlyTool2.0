/**
 * Queue Engine - Core Queue Service & Worker Management
 * Orchestrates job queue lifecycle, worker polling loops, concurrency limits, and DLQ handling.
 */

import {
  IQueueService,
  IQueueAdapter,
  IWorker,
  IJobHandler,
  IJob,
} from './queue.interface.js';
import { QueueFactory, InMemoryQueueAdapter } from './queue.factory.js';
import {
  JobRecord,
  JobOptions,
  QueueMetrics,
  QueueConfig,
  WorkerOptions,
  QueueAdapterType,
  QueueError,
  QueueErrorCode,
} from './queue.types.js';

export class QueueWorker<T = unknown, R = unknown> implements IWorker<T> {
  public readonly id: string;
  public readonly queueName: string;
  public isRunning = false;

  private readonly adapter: InMemoryQueueAdapter<T>;
  private readonly handler: IJobHandler<T, R>;
  private readonly concurrency: number;
  private readonly pollIntervalMs: number;

  private activeCount = 0;
  private isStopping = false;
  private pollTimer?: NodeJS.Timeout;

  constructor(
    workerId: string,
    queueName: string,
    adapter: InMemoryQueueAdapter<T>,
    handler: IJobHandler<T, R>,
    options?: WorkerOptions,
  ) {
    this.id = workerId;
    this.queueName = queueName;
    this.adapter = adapter;
    this.handler = handler;
    this.concurrency = options?.concurrency || 5;
    this.pollIntervalMs = options?.pollIntervalMs || 50;
  }

  public start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.isStopping = false;
    this.schedulePoll();
  }

  public async stop(): Promise<void> {
    if (!this.isRunning) return;
    this.isStopping = true;

    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
    }

    // Wait for active workers to complete execution safely
    const timeout = Date.now() + 10000; // 10s graceful timeout
    while (this.activeCount > 0 && Date.now() < timeout) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    this.isRunning = false;
  }

  private schedulePoll(): void {
    if (this.isStopping || !this.isRunning) return;

    this.pollTimer = setTimeout(async () => {
      await this.poll();
      this.schedulePoll();
    }, this.pollIntervalMs);
  }

  private async poll(): Promise<void> {
    if (this.isStopping || this.activeCount >= this.concurrency) {
      return;
    }

    try {
      const jobRecord = await this.adapter.dequeue();
      if (!jobRecord) return;

      this.activeCount++;
      this.processJob(jobRecord).finally(() => {
        this.activeCount--;
      });
    } catch (error) {
      console.error(
        `[QueueWorker:${this.id}] Error dequeuing job from "${this.queueName}":`,
        error,
      );
    }
  }

  private async processJob(jobRecord: JobRecord<T>): Promise<void> {
    const abortController = new AbortController();
    const jobContract: IJob<T> = QueueFactory.toJobContract(
      jobRecord,
      (percent, message) => {
        jobRecord.result = { progressPercent: percent, message };
      },
    );

    let timeoutTimer: NodeJS.Timeout | undefined;

    try {
      const timeoutMs = jobRecord.options.timeoutMs;
      const executionPromise = Promise.resolve(
        this.handler(jobContract, abortController.signal),
      );

      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutTimer = setTimeout(() => {
          abortController.abort();
          reject(
            new QueueError(
              `Job execution timed out after ${timeoutMs}ms`,
              QueueErrorCode.JOB_TIMEOUT,
            ),
          );
        }, timeoutMs);
      });

      const result = await Promise.race([executionPromise, timeoutPromise]);
      this.adapter.markCompleted(jobRecord.id, result);
    } catch (error) {
      this.adapter.markFailed(jobRecord.id, error as Error);
    } finally {
      if (timeoutTimer) {
        clearTimeout(timeoutTimer);
      }
    }
  }
}

export class QueueService implements IQueueService {
  private static instance: QueueService;
  private readonly queues: Map<string, IQueueAdapter> = new Map();
  private readonly workers: Map<string, IWorker> = new Map();
  private isShuttingDown = false;

  public static getInstance(): QueueService {
    if (!QueueService.instance) {
      QueueService.instance = new QueueService();
    }
    return QueueService.instance;
  }

  /**
   * Create or retrieve a managed queue instance
   */
  public createQueue<T = unknown>(config: QueueConfig): IQueueAdapter<T> {
    if (this.queues.has(config.name)) {
      return this.queues.get(config.name) as IQueueAdapter<T>;
    }

    const adapter = QueueFactory.createAdapter<T>(config);
    this.queues.set(config.name, adapter as IQueueAdapter);
    return adapter;
  }

  /**
   * Get an existing queue by name
   */
  public getQueue<T = unknown>(queueName: string): IQueueAdapter<T> | undefined {
    return this.queues.get(queueName) as IQueueAdapter<T> | undefined;
  }

  /**
   * Enqueue a job into a specific queue
   */
  public async enqueue<T = unknown>(
    queueName: string,
    jobName: string,
    data: T,
    options?: JobOptions,
  ): Promise<JobRecord<T>> {
    if (this.isShuttingDown) {
      throw new QueueError(
        'Cannot enqueue job: Queue service is shutting down.',
        QueueErrorCode.QUEUE_SHUTTING_DOWN,
      );
    }

    let queue = this.getQueue<T>(queueName);

    // Auto-create default in-memory queue if it doesn't exist
    if (!queue) {
      queue = this.createQueue<T>({
        name: queueName,
        adapterType: QueueAdapterType.IN_MEMORY,
      });
    }

    return queue.enqueue(jobName, data, options);
  }

  /**
   * Register a worker processing loop for a queue
   */
  public registerWorker<T = unknown, R = unknown>(
    queueName: string,
    handler: IJobHandler<T, R>,
    options?: WorkerOptions,
  ): IWorker<T> {
    const workerId = `worker_${queueName}_${Date.now()}`;
    const queue = this.getQueue<T>(queueName);

    if (!queue) {
      throw new QueueError(
        `Cannot register worker: Queue "${queueName}" does not exist.`,
        QueueErrorCode.NO_WORKER_REGISTERED,
      );
    }

    if (!(queue instanceof InMemoryQueueAdapter)) {
      throw new QueueError(
        `Worker registration currently requires InMemoryQueueAdapter instance for queue "${queueName}".`,
        QueueErrorCode.ADAPTER_ERROR,
      );
    }

    const worker = new QueueWorker<T, R>(
      workerId,
      queueName,
      queue,
      handler,
      options,
    );

    this.workers.set(workerId, worker as IWorker);
    worker.start();
    return worker;
  }

  /**
   * Cancel an enqueued/active job
   */
  public async cancelJob(
    queueName: string,
    jobId: string,
    reason?: string,
  ): Promise<boolean> {
    const queue = this.getQueue(queueName);
    if (!queue) return false;
    return queue.cancelJob(jobId, reason);
  }

  /**
   * Retrieve job status by queue name and job ID
   */
  public async getJobStatus(
    queueName: string,
    jobId: string,
  ): Promise<JobRecord | undefined> {
    const queue = this.getQueue(queueName);
    if (!queue) return undefined;
    return queue.getJob(jobId);
  }

  /**
   * Get queue metrics
   */
  public async getMetrics(queueName: string): Promise<QueueMetrics> {
    const queue = this.getQueue(queueName);
    if (!queue) {
      throw new QueueError(
        `Queue "${queueName}" not found.`,
        QueueErrorCode.JOB_NOT_FOUND,
      );
    }
    return queue.getMetrics();
  }

  /**
   * Get Dead-Letter Queue (DLQ) jobs
   */
  public async getDLQJobs(queueName: string): Promise<JobRecord[]> {
    const queue = this.getQueue(queueName);
    if (!queue) return [];
    return queue.getDLQJobs();
  }

  /**
   * Re-enqueue a DLQ job for retry
   */
  public async retryDLQJob(queueName: string, jobId: string): Promise<boolean> {
    const queue = this.getQueue(queueName);
    if (!queue) return false;
    return queue.retryDLQJob(jobId);
  }

  /**
   * Graceful Shutdown - Stops workers and drains active tasks
   */
  public async shutdown(): Promise<void> {
    if (this.isShuttingDown) return;
    this.isShuttingDown = true;

    // Stop all registered workers
    const stopWorkerPromises = Array.from(this.workers.values()).map((worker) =>
      worker.stop(),
    );
    await Promise.all(stopWorkerPromises);
    this.workers.clear();

    // Shutdown all queues
    const shutdownQueuePromises = Array.from(this.queues.values()).map(
      (queue) => queue.shutdown(),
    );
    await Promise.all(shutdownQueuePromises);
    this.queues.clear();
  }
}
