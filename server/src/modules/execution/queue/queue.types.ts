/**
 * Queue Engine - Types & Enums
 */

export enum JobStatus {
  WAITING = 'WAITING',
  DELAYED = 'DELAYED',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  DLQ = 'DLQ',
}

export enum JobPriority {
  LOW = 'LOW',
  NORMAL = 'NORMAL',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export const JobPriorityWeight: Record<JobPriority, number> = {
  [JobPriority.LOW]: 1,
  [JobPriority.NORMAL]: 5,
  [JobPriority.HIGH]: 10,
  [JobPriority.CRITICAL]: 20,
};

export enum QueueAdapterType {
  IN_MEMORY = 'IN_MEMORY',
  BULLMQ = 'BULLMQ',
  REDIS = 'REDIS',
  RABBITMQ = 'RABBITMQ',
}

export enum QueueErrorCode {
  JOB_NOT_FOUND = 'JOB_NOT_FOUND',
  JOB_TIMEOUT = 'JOB_TIMEOUT',
  WORKER_ALREADY_EXISTS = 'WORKER_ALREADY_EXISTS',
  NO_WORKER_REGISTERED = 'NO_WORKER_REGISTERED',
  QUEUE_SHUTTING_DOWN = 'QUEUE_SHUTTING_DOWN',
  MAX_RETRIES_EXCEEDED = 'MAX_RETRIES_EXCEEDED',
  ADAPTER_ERROR = 'ADAPTER_ERROR',
}

export interface JobOptions {
  priority?: JobPriority;
  delayMs?: number;
  maxRetries?: number;
  initialRetryDelayMs?: number;
  backoffFactor?: number;
  timeoutMs?: number;
  removeOnComplete?: boolean;
  removeOnFail?: boolean;
  metadata?: Record<string, unknown>;
}

export interface JobRecord<T = unknown> {
  id: string;
  queueName: string;
  name: string;
  data: T;
  status: JobStatus;
  priority: JobPriority;
  options: Required<JobOptions>;
  attempts: number;
  error?: string;
  stack?: string;
  result?: unknown;
  createdAt: Date;
  processedAt?: Date;
  completedAt?: Date;
  failedAt?: Date;
  delayUntil?: Date;
}

export interface QueueMetrics {
  queueName: string;
  waitingCount: number;
  delayedCount: number;
  activeCount: number;
  completedCount: number;
  failedCount: number;
  dlqCount: number;
  totalProcessedCount: number;
  avgProcessingTimeMs: number;
}

export interface QueueConfig {
  name: string;
  adapterType: QueueAdapterType;
  concurrency?: number;
  maxDLQSize?: number;
  connectionUrl?: string;
  defaultJobOptions?: Partial<JobOptions>;
}

export interface WorkerOptions {
  concurrency?: number;
  pollIntervalMs?: number;
  lockDurationMs?: number;
}

export class QueueError extends Error {
  public readonly code: QueueErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    code: QueueErrorCode = QueueErrorCode.ADAPTER_ERROR,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'QueueError';
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
