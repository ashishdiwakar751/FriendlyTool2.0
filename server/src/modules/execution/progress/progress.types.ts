/**
 * Progress Engine - Types & Enums
 */

export enum ProgressState {
  IDLE = 'IDLE',
  RUNNING = 'RUNNING',
  PAUSED = 'PAUSED',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum ProgressEventType {
  PROGRESS_UPDATED = 'PROGRESS_UPDATED',
  STAGE_CHANGED = 'STAGE_CHANGED',
  HEARTBEAT = 'HEARTBEAT',
  PAUSED = 'PAUSED',
  RESUMED = 'RESUMED',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum ProgressErrorCode {
  TRACKER_NOT_FOUND = 'TRACKER_NOT_FOUND',
  INVALID_STATE_TRANSITION = 'INVALID_STATE_TRANSITION',
  INVALID_PROGRESS_VALUE = 'INVALID_PROGRESS_VALUE',
  PUBLISHER_ERROR = 'PUBLISHER_ERROR',
}

export interface ProgressMetrics {
  processedUnits: number;
  totalUnits: number;
  percent: number;
  speedUnitsPerSec: number;
  speedPercentPerSec: number;
  elapsedMs: number;
  estimatedTimeRemainingMs: number;
}

export interface ProgressSnapshot {
  snapshotId: string;
  jobId: string;
  state: ProgressState;
  stage: string;
  step: string;
  percent: number;
  metrics: ProgressMetrics;
  message?: string;
  timestamp: Date;
}

export interface ProgressUpdatePayload {
  percent?: number;
  processedUnits?: number;
  totalUnits?: number;
  stage?: string;
  step?: string;
  message?: string;
  metadata?: Record<string, unknown>;
}

export interface ProgressOptions {
  jobId: string;
  totalUnits?: number;
  initialStage?: string;
  heartbeatIntervalMs?: number;
  maxHistorySnapshots?: number;
  enableETAEstimation?: boolean;
  metadata?: Record<string, unknown>;
}

export class ProgressError extends Error {
  public readonly code: ProgressErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    code: ProgressErrorCode = ProgressErrorCode.PUBLISHER_ERROR,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ProgressError';
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
