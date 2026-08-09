/**
 * Tool Execution Foundation - Core Types & Enums
 */

export enum ExecutionStatus {
  IDLE = 'IDLE',
  QUEUED = 'QUEUED',
  PRE_PROCESSING = 'PRE_PROCESSING',
  VALIDATING = 'VALIDATING',
  EXECUTING = 'EXECUTING',
  POST_PROCESSING = 'POST_PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  TIMEOUT = 'TIMEOUT',
}

export enum ExecutionPhase {
  PRE_EXECUTE = 'PRE_EXECUTE',
  VALIDATE = 'VALIDATE',
  EXECUTE = 'EXECUTE',
  PROGRESS = 'PROGRESS',
  STORE_RESULT = 'STORE_RESULT',
  COMPLETE = 'COMPLETE',
  CLEANUP = 'CLEANUP',
}

export enum ExecutionErrorCode {
  INVALID_INPUT = 'INVALID_INPUT',
  TOOL_NOT_FOUND = 'TOOL_NOT_FOUND',
  EXECUTION_FAILED = 'EXECUTION_FAILED',
  TIMEOUT_EXCEEDED = 'TIMEOUT_EXCEEDED',
  CANCELLED = 'CANCELLED',
  RETRY_EXHAUSTED = 'RETRY_EXHAUSTED',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  DEPENDENCY_ERROR = 'DEPENDENCY_ERROR',
}

export enum ToolCategory {
  PDF = 'PDF',
  IMAGE = 'IMAGE',
  AI = 'AI',
  FILE = 'FILE',
  UTILITY = 'UTILITY',
  SYSTEM = 'SYSTEM',
  CUSTOM = 'CUSTOM',
}

export interface ExecutionMetrics {
  startTime: Date;
  endTime?: Date;
  durationMs: number;
  memoryUsageBytes: number;
  cpuUsageUserMs?: number;
  cpuUsageSystemMs?: number;
  retryCount: number;
}

export interface ExecutionProgress {
  executionId: string;
  toolId: string;
  progressPercent: number;
  phase: ExecutionPhase;
  currentStep?: string;
  message?: string;
  timestamp: Date;
}

export interface RetryConfig {
  maxRetries: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffFactor: number;
  retryableErrorCodes?: string[];
}

export interface TimeoutConfig {
  totalTimeoutMs: number;
  stepTimeoutMs?: number;
}

export type HookType =
  | 'beforeExecute'
  | 'afterExecute'
  | 'onSuccess'
  | 'onFailure'
  | 'onCancel';

export interface ToolMetadata {
  id: string;
  name: string;
  description: string;
  version: string;
  category: ToolCategory;
  tags?: string[];
  isAsync?: boolean;
  requiresAuth?: boolean;
}

export interface ExecutionOptions {
  executionId?: string;
  userId?: string;
  timeout?: Partial<TimeoutConfig>;
  retry?: Partial<RetryConfig>;
  async?: boolean;
  queueName?: string;
  metadata?: Record<string, unknown>;
  onProgress?: (progress: ExecutionProgress) => void | Promise<void>;
}

export class ExecutionError extends Error {
  public readonly code: ExecutionErrorCode;
  public readonly isRecoverable: boolean;
  public readonly details?: Record<string, unknown>;
  public readonly cause?: Error;

  constructor(
    message: string,
    code: ExecutionErrorCode = ExecutionErrorCode.EXECUTION_FAILED,
    isRecoverable: boolean = false,
    details?: Record<string, unknown>,
    cause?: Error,
  ) {
    super(message);
    this.name = 'ExecutionError';
    this.code = code;
    this.isRecoverable = isRecoverable;
    this.details = details;
    this.cause = cause;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
