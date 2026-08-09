/**
 * Progress Engine - Interfaces & Contracts
 */

import {
  ProgressState,
  ProgressEventType,
  ProgressSnapshot,
  ProgressMetrics,
  ProgressUpdatePayload,
  ProgressOptions,
} from './progress.types.js';

export interface IProgressEstimator {
  update(processedUnits: number, percent: number, totalUnits: number): void;
  getMetrics(
    processedUnits: number,
    totalUnits: number,
    percent: number,
  ): ProgressMetrics;
  reset(): void;
}

export type IProgressEventListener = (
  snapshot: ProgressSnapshot,
  eventType: ProgressEventType,
) => void | Promise<void>;

export interface IProgressPublisher {
  subscribe(
    eventType: ProgressEventType | 'ALL',
    listener: IProgressEventListener,
  ): () => void;
  unsubscribe(
    eventType: ProgressEventType | 'ALL',
    listener: IProgressEventListener,
  ): void;
  publish(
    eventType: ProgressEventType,
    snapshot: ProgressSnapshot,
  ): Promise<void>;
  clear(): void;
}

export interface IProgressTracker {
  readonly jobId: string;
  readonly state: ProgressState;
  readonly currentStage: string;
  readonly currentStep: string;
  readonly percent: number;
  readonly startTime: Date;

  update(payload: ProgressUpdatePayload): ProgressSnapshot;
  setStage(stageName: string, message?: string): ProgressSnapshot;
  setStep(stepName: string, message?: string): ProgressSnapshot;
  pause(reason?: string): ProgressSnapshot;
  resume(): ProgressSnapshot;
  complete(message?: string): ProgressSnapshot;
  fail(error: Error | string): ProgressSnapshot;
  cancel(reason?: string): ProgressSnapshot;
  sendHeartbeat(): ProgressSnapshot;
  getSnapshot(): ProgressSnapshot;
  getHistory(): ProgressSnapshot[];
  destroy(): void;
}

export interface IProgressService {
  createTracker(options: ProgressOptions): IProgressTracker;
  getTracker(jobId: string): IProgressTracker | undefined;
  updateProgress(
    jobId: string,
    payload: ProgressUpdatePayload,
  ): ProgressSnapshot;
  getSnapshot(jobId: string): ProgressSnapshot | undefined;
  getHistory(jobId: string): ProgressSnapshot[];
  subscribe(
    eventType: ProgressEventType | 'ALL',
    listener: IProgressEventListener,
  ): () => void;
  unsubscribe(
    eventType: ProgressEventType | 'ALL',
    listener: IProgressEventListener,
  ): void;
  removeTracker(jobId: string): boolean;
}
