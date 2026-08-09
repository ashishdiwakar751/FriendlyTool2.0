/**
 * Queue Engine - Interfaces & Contracts
 */

import {
  JobStatus,
  JobPriority,
  JobOptions,
  JobRecord,
  QueueMetrics,
  QueueConfig,
  WorkerOptions,
} from './queue.types.js';

export interface IJob<T = unknown> {
  readonly id: string;
  readonly queueName: string;
  readonly name: string;
  readonly data: T;
  readonly priority: JobPriority;
  readonly options: Required<JobOptions>;
  readonly createdAt: Date;
  status: JobStatus;
  attempts: number;
  progressPercent?: number;
  updateProgress?: (percent: number, message?: string) => void;
}

export type IJobHandler<T = unknown, R = unknown> = (
  job: IJob<T>,
  signal: AbortSignal,
) => Promise<R> | R;

export interface IQueueAdapter<T = unknown> {
  readonly name: string;
  enqueue(
    jobName: string,
    data: T,
    options?: JobOptions,
  ): Promise<JobRecord<T>>;
  dequeue(): Promise<JobRecord<T> | undefined>;
  getJob(jobId: string): Promise<JobRecord<T> | undefined>;
  cancelJob(jobId: string, reason?: string): Promise<boolean>;
  getMetrics(): Promise<QueueMetrics>;
  getDLQJobs(): Promise<JobRecord<T>[]>;
  retryDLQJob(jobId: string): Promise<boolean>;
  clear(): Promise<void>;
  shutdown(): Promise<void>;
}

export interface IWorker<T = unknown> {
  readonly id: string;
  readonly queueName: string;
  readonly isRunning: boolean;
  start(): void;
  stop(): Promise<void>;
}

export interface IQueueService {
  createQueue<T = unknown>(config: QueueConfig): IQueueAdapter<T>;
  getQueue<T = unknown>(queueName: string): IQueueAdapter<T> | undefined;
  enqueue<T = unknown>(
    queueName: string,
    jobName: string,
    data: T,
    options?: JobOptions,
  ): Promise<JobRecord<T>>;
  registerWorker<T = unknown, R = unknown>(
    queueName: string,
    handler: IJobHandler<T, R>,
    options?: WorkerOptions,
  ): IWorker<T>;
  cancelJob(queueName: string, jobId: string, reason?: string): Promise<boolean>;
  getJobStatus(
    queueName: string,
    jobId: string,
  ): Promise<JobRecord | undefined>;
  getMetrics(queueName: string): Promise<QueueMetrics>;
  getDLQJobs(queueName: string): Promise<JobRecord[]>;
  retryDLQJob(queueName: string, jobId: string): Promise<boolean>;
  shutdown(): Promise<void>;
}
