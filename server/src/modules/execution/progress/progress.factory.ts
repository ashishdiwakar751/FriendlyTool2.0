/**
 * Progress Engine - Factory, ETA Estimator & Publisher
 * Implements Factory Pattern for ETA calculation, PubSub event broadcasting, and snapshot creation.
 */

import { randomUUID } from 'crypto';
import {
  IProgressEstimator,
  IProgressPublisher,
  IProgressEventListener,
} from './progress.interface.js';
import {
  ProgressState,
  ProgressEventType,
  ProgressSnapshot,
  ProgressMetrics,
} from './progress.types.js';

export class ProgressEstimator implements IProgressEstimator {
  private startTime: number;
  private history: Array<{ timestamp: number; units: number; percent: number }> =
    [];

  constructor() {
    this.startTime = Date.now();
  }

  public update(
    processedUnits: number,
    percent: number,
    _totalUnits: number,
  ): void {
    const now = Date.now();
    this.history.push({ timestamp: now, units: processedUnits, percent });

    // Keep sliding window of last 20 samples or max 30 seconds
    const windowCutoff = now - 30000;
    while (
      this.history.length > 20 ||
      (this.history.length > 1 && this.history[0].timestamp < windowCutoff)
    ) {
      this.history.shift();
    }
  }

  public getMetrics(
    processedUnits: number,
    totalUnits: number,
    percent: number,
  ): ProgressMetrics {
    const now = Date.now();
    const elapsedMs = Math.max(1, now - this.startTime);

    let speedUnitsPerSec = 0;
    let speedPercentPerSec = 0;
    let estimatedTimeRemainingMs = 0;

    if (this.history.length >= 2) {
      const oldest = this.history[0];
      const newest = this.history[this.history.length - 1];
      const timeDeltaSec = (newest.timestamp - oldest.timestamp) / 1000;

      if (timeDeltaSec > 0) {
        speedUnitsPerSec = (newest.units - oldest.units) / timeDeltaSec;
        speedPercentPerSec = (newest.percent - oldest.percent) / timeDeltaSec;
      }
    } else if (elapsedMs > 0) {
      const elapsedSec = elapsedMs / 1000;
      speedUnitsPerSec = processedUnits / elapsedSec;
      speedPercentPerSec = percent / elapsedSec;
    }

    speedUnitsPerSec = Math.max(0, speedUnitsPerSec);
    speedPercentPerSec = Math.max(0, speedPercentPerSec);

    if (totalUnits > 0 && speedUnitsPerSec > 0) {
      const remainingUnits = Math.max(0, totalUnits - processedUnits);
      estimatedTimeRemainingMs = Math.round(
        (remainingUnits / speedUnitsPerSec) * 1000,
      );
    } else if (speedPercentPerSec > 0 && percent < 100) {
      const remainingPercent = Math.max(0, 100 - percent);
      estimatedTimeRemainingMs = Math.round(
        (remainingPercent / speedPercentPerSec) * 1000,
      );
    }

    return {
      processedUnits,
      totalUnits,
      percent,
      speedUnitsPerSec: parseFloat(speedUnitsPerSec.toFixed(2)),
      speedPercentPerSec: parseFloat(speedPercentPerSec.toFixed(2)),
      elapsedMs,
      estimatedTimeRemainingMs: Math.max(0, estimatedTimeRemainingMs),
    };
  }

  public reset(): void {
    this.startTime = Date.now();
    this.history = [];
  }
}

export class ProgressPublisher implements IProgressPublisher {
  private readonly listeners: Map<
    string,
    Set<IProgressEventListener>
  > = new Map();

  public subscribe(
    eventType: ProgressEventType | 'ALL',
    listener: IProgressEventListener,
  ): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType)!.add(listener);

    return () => {
      this.unsubscribe(eventType, listener);
    };
  }

  public unsubscribe(
    eventType: ProgressEventType | 'ALL',
    listener: IProgressEventListener,
  ): void {
    const set = this.listeners.get(eventType);
    if (set) {
      set.delete(listener);
    }
  }

  public async publish(
    eventType: ProgressEventType,
    snapshot: ProgressSnapshot,
  ): Promise<void> {
    const targetListeners = new Set<IProgressEventListener>();

    const specificSet = this.listeners.get(eventType);
    if (specificSet) {
      specificSet.forEach((l) => targetListeners.add(l));
    }

    const allSet = this.listeners.get('ALL');
    if (allSet) {
      allSet.forEach((l) => targetListeners.add(l));
    }

    for (const listener of targetListeners) {
      try {
        await listener(snapshot, eventType);
      } catch (error) {
        console.error(
          `[ProgressPublisher] Error delivering event ${eventType} for job ${snapshot.jobId}:`,
          error,
        );
      }
    }
  }

  public clear(): void {
    this.listeners.clear();
  }
}

export class ProgressFactory {
  public static createEstimator(): IProgressEstimator {
    return new ProgressEstimator();
  }

  public static createPublisher(): IProgressPublisher {
    return new ProgressPublisher();
  }

  public static createSnapshot(
    jobId: string,
    state: ProgressState,
    stage: string,
    step: string,
    percent: number,
    metrics: ProgressMetrics,
    message?: string,
  ): ProgressSnapshot {
    return {
      snapshotId: `snap_${randomUUID()}`,
      jobId,
      state,
      stage,
      step,
      percent: Math.min(100, Math.max(0, percent)),
      metrics,
      message,
      timestamp: new Date(),
    };
  }
}
