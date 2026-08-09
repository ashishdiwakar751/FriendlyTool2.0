/**
 * Progress Engine - Core Progress Service & Progress Tracker
 * Manages real-time progress updates, stage transitions, ETA calculation, and event distribution.
 */

import {
  IProgressService,
  IProgressTracker,
  IProgressPublisher,
  IProgressEstimator,
  IProgressEventListener,
} from './progress.interface.js';
import { ProgressFactory } from './progress.factory.js';
import {
  ProgressState,
  ProgressEventType,
  ProgressSnapshot,
  ProgressUpdatePayload,
  ProgressOptions,
  ProgressError,
  ProgressErrorCode,
} from './progress.types.js';

export class ProgressTracker implements IProgressTracker {
  public readonly jobId: string;
  public readonly startTime: Date;

  public state: ProgressState = ProgressState.IDLE;
  public currentStage = 'Initialization';
  public currentStep = 'Pending';
  public percent = 0;

  private processedUnits = 0;
  private totalUnits = 100;
  private readonly maxHistorySnapshots: number;
  private readonly estimator: IProgressEstimator;
  private readonly publisher: IProgressPublisher;

  private history: ProgressSnapshot[] = [];
  private heartbeatTimer?: NodeJS.Timeout;

  constructor(
    options: ProgressOptions,
    publisher: IProgressPublisher,
    estimator?: IProgressEstimator,
  ) {
    this.jobId = options.jobId;
    this.totalUnits = options.totalUnits || 100;
    this.currentStage = options.initialStage || 'Initialization';
    this.maxHistorySnapshots = options.maxHistorySnapshots || 50;
    this.startTime = new Date();
    this.publisher = publisher;
    this.estimator = estimator || ProgressFactory.createEstimator();

    if (options.heartbeatIntervalMs && options.heartbeatIntervalMs > 0) {
      this.startHeartbeat(options.heartbeatIntervalMs);
    }
  }

  public update(payload: ProgressUpdatePayload): ProgressSnapshot {
    if (
      this.state === ProgressState.COMPLETED ||
      this.state === ProgressState.FAILED ||
      this.state === ProgressState.CANCELLED
    ) {
      throw new ProgressError(
        `Cannot update progress: Job "${this.jobId}" is in terminal state ${this.state}.`,
        ProgressErrorCode.INVALID_STATE_TRANSITION,
      );
    }

    if (this.state === ProgressState.IDLE || this.state === ProgressState.PAUSED) {
      this.state = ProgressState.RUNNING;
    }

    let stageChanged = false;
    if (payload.stage && payload.stage !== this.currentStage) {
      this.currentStage = payload.stage;
      stageChanged = true;
    }

    if (payload.step) {
      this.currentStep = payload.step;
    }

    if (payload.totalUnits !== undefined && payload.totalUnits > 0) {
      this.totalUnits = payload.totalUnits;
    }

    if (payload.processedUnits !== undefined) {
      this.processedUnits = payload.processedUnits;
      this.percent = Math.min(
        100,
        Math.max(0, (this.processedUnits / this.totalUnits) * 100),
      );
    } else if (payload.percent !== undefined) {
      this.percent = Math.min(100, Math.max(0, payload.percent));
      this.processedUnits = Math.round((this.percent / 100) * this.totalUnits);
    }

    this.estimator.update(this.processedUnits, this.percent, this.totalUnits);
    const snapshot = this.createSnapshotInternal(payload.message);

    this.recordSnapshot(snapshot);
    this.publisher.publish(ProgressEventType.PROGRESS_UPDATED, snapshot);

    if (stageChanged) {
      this.publisher.publish(ProgressEventType.STAGE_CHANGED, snapshot);
    }

    return snapshot;
  }

  public setStage(stageName: string, message?: string): ProgressSnapshot {
    return this.update({ stage: stageName, message });
  }

  public setStep(stepName: string, message?: string): ProgressSnapshot {
    return this.update({ step: stepName, message });
  }

  public pause(reason?: string): ProgressSnapshot {
    if (this.state !== ProgressState.RUNNING) {
      throw new ProgressError(
        `Cannot pause: Job "${this.jobId}" is not running.`,
        ProgressErrorCode.INVALID_STATE_TRANSITION,
      );
    }

    this.state = ProgressState.PAUSED;
    const snapshot = this.createSnapshotInternal(reason || 'Job paused');
    this.recordSnapshot(snapshot);
    this.publisher.publish(ProgressEventType.PAUSED, snapshot);
    return snapshot;
  }

  public resume(): ProgressSnapshot {
    if (this.state !== ProgressState.PAUSED) {
      throw new ProgressError(
        `Cannot resume: Job "${this.jobId}" is not paused.`,
        ProgressErrorCode.INVALID_STATE_TRANSITION,
      );
    }

    this.state = ProgressState.RUNNING;
    const snapshot = this.createSnapshotInternal('Job resumed');
    this.recordSnapshot(snapshot);
    this.publisher.publish(ProgressEventType.RESUMED, snapshot);
    return snapshot;
  }

  public complete(message?: string): ProgressSnapshot {
    this.stopHeartbeat();
    this.state = ProgressState.COMPLETED;
    this.percent = 100;
    this.processedUnits = this.totalUnits;

    const snapshot = this.createSnapshotInternal(
      message || 'Job completed successfully',
    );
    this.recordSnapshot(snapshot);
    this.publisher.publish(ProgressEventType.COMPLETED, snapshot);
    return snapshot;
  }

  public fail(error: Error | string): ProgressSnapshot {
    this.stopHeartbeat();
    this.state = ProgressState.FAILED;
    const errorMessage = typeof error === 'string' ? error : error.message;

    const snapshot = this.createSnapshotInternal(`Job failed: ${errorMessage}`);
    this.recordSnapshot(snapshot);
    this.publisher.publish(ProgressEventType.FAILED, snapshot);
    return snapshot;
  }

  public cancel(reason?: string): ProgressSnapshot {
    this.stopHeartbeat();
    this.state = ProgressState.CANCELLED;

    const snapshot = this.createSnapshotInternal(
      reason || 'Job execution cancelled',
    );
    this.recordSnapshot(snapshot);
    this.publisher.publish(ProgressEventType.CANCELLED, snapshot);
    return snapshot;
  }

  public sendHeartbeat(): ProgressSnapshot {
    const snapshot = this.createSnapshotInternal('Heartbeat ping');
    this.publisher.publish(ProgressEventType.HEARTBEAT, snapshot);
    return snapshot;
  }

  public getSnapshot(): ProgressSnapshot {
    return this.createSnapshotInternal();
  }

  public getHistory(): ProgressSnapshot[] {
    return [...this.history];
  }

  public destroy(): void {
    this.stopHeartbeat();
    this.history = [];
  }

  private createSnapshotInternal(message?: string): ProgressSnapshot {
    const metrics = this.estimator.getMetrics(
      this.processedUnits,
      this.totalUnits,
      this.percent,
    );

    return ProgressFactory.createSnapshot(
      this.jobId,
      this.state,
      this.currentStage,
      this.currentStep,
      this.percent,
      metrics,
      message,
    );
  }

  private recordSnapshot(snapshot: ProgressSnapshot): void {
    this.history.push(snapshot);
    if (this.history.length > this.maxHistorySnapshots) {
      this.history.shift();
    }
  }

  private startHeartbeat(intervalMs: number): void {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      if (this.state === ProgressState.RUNNING) {
        this.sendHeartbeat();
      }
    }, intervalMs);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = undefined;
    }
  }
}

export class ProgressService implements IProgressService {
  private static instance: ProgressService;
  private readonly trackers: Map<string, IProgressTracker> = new Map();
  private readonly publisher: IProgressPublisher;

  constructor(publisher?: IProgressPublisher) {
    this.publisher = publisher || ProgressFactory.createPublisher();
  }

  public static getInstance(): ProgressService {
    if (!ProgressService.instance) {
      ProgressService.instance = new ProgressService();
    }
    return ProgressService.instance;
  }

  public createTracker(options: ProgressOptions): IProgressTracker {
    if (this.trackers.has(options.jobId)) {
      return this.trackers.get(options.jobId)!;
    }

    const tracker = new ProgressTracker(options, this.publisher);
    this.trackers.set(options.jobId, tracker);
    return tracker;
  }

  public getTracker(jobId: string): IProgressTracker | undefined {
    return this.trackers.get(jobId);
  }

  public updateProgress(
    jobId: string,
    payload: ProgressUpdatePayload,
  ): ProgressSnapshot {
    let tracker = this.getTracker(jobId);
    if (!tracker) {
      tracker = this.createTracker({ jobId });
    }
    return tracker.update(payload);
  }

  public getSnapshot(jobId: string): ProgressSnapshot | undefined {
    const tracker = this.getTracker(jobId);
    return tracker ? tracker.getSnapshot() : undefined;
  }

  public getHistory(jobId: string): ProgressSnapshot[] {
    const tracker = this.getTracker(jobId);
    return tracker ? tracker.getHistory() : [];
  }

  public subscribe(
    eventType: ProgressEventType | 'ALL',
    listener: IProgressEventListener,
  ): () => void {
    return this.publisher.subscribe(eventType, listener);
  }

  public unsubscribe(
    eventType: ProgressEventType | 'ALL',
    listener: IProgressEventListener,
  ): void {
    this.publisher.unsubscribe(eventType, listener);
  }

  public removeTracker(jobId: string): boolean {
    const tracker = this.trackers.get(jobId);
    if (!tracker) return false;

    tracker.destroy();
    return this.trackers.delete(jobId);
  }
}
