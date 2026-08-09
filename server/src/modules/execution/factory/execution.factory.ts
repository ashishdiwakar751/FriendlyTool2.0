/**
 * Tool Execution Foundation - Factory & Execution Hooks / Pipeline
 * Factory Pattern implementation for Context creation, Hooks container, and Pipeline execution.
 */

import { randomUUID } from 'crypto';
import {
  IExecutionContext,
  IExecutionHooks,
  IExecutionPipeline,
  IExecutionResult,
  HookCallback,
} from '../interfaces/execution.interface.js';
import {
  ExecutionStatus,
  ExecutionPhase,
  ExecutionOptions,
  ExecutionProgress,
  ExecutionMetrics,
  HookType,
  ExecutionError,
  ExecutionErrorCode,
} from '../types/execution.types.js';

export class ExecutionHooksManager<TInput = unknown, TOutput = unknown>
  implements IExecutionHooks<TInput, TOutput>
{
  private readonly hooks: Map<
    HookType,
    Set<HookCallback<TInput, TOutput>>
  > = new Map();

  constructor() {
    this.hooks.set('beforeExecute', new Set());
    this.hooks.set('afterExecute', new Set());
    this.hooks.set('onSuccess', new Set());
    this.hooks.set('onFailure', new Set());
    this.hooks.set('onCancel', new Set());
  }

  public on(hook: HookType, callback: HookCallback<TInput, TOutput>): void {
    const set = this.hooks.get(hook);
    if (set) {
      set.add(callback);
    }
  }

  public off(
    hook: HookType,
    callback: HookCallback<TInput, TOutput>,
  ): void {
    const set = this.hooks.get(hook);
    if (set) {
      set.delete(callback);
    }
  }

  public async trigger(
    hook: HookType,
    context: IExecutionContext<TInput, TOutput>,
  ): Promise<void> {
    const callbacks = this.hooks.get(hook);
    if (!callbacks || callbacks.size === 0) return;

    for (const callback of callbacks) {
      try {
        await callback(context);
      } catch (error) {
        // Hooks logging/isolation: errors in hooks should not swallow context
        console.error(
          `[ExecutionHooksManager] Error executing hook "${hook}" for context "${context.executionId}":`,
          error,
        );
      }
    }
  }

  public clear(): void {
    for (const set of this.hooks.values()) {
      set.clear();
    }
  }
}

export class ExecutionPipelineRunner<TInput = unknown, TOutput = unknown>
  implements IExecutionPipeline<TInput, TOutput>
{
  private readonly steps: Array<{
    name: string;
    stepFn: (
      context: IExecutionContext<TInput, TOutput>,
    ) => Promise<void> | void;
  }> = [];

  public addStep(
    name: string,
    stepFn: (
      context: IExecutionContext<TInput, TOutput>,
    ) => Promise<void> | void,
  ): IExecutionPipeline<TInput, TOutput> {
    this.steps.push({ name, stepFn });
    return this;
  }

  public async run(
    context: IExecutionContext<TInput, TOutput>,
  ): Promise<IExecutionResult<TOutput>> {
    const stepCount = this.steps.length;

    for (let i = 0; i < stepCount; i++) {
      if (context.abortSignal.aborted) {
        context.status = ExecutionStatus.CANCELLED;
        break;
      }

      const step = this.steps[i];
      const progress = Math.round(((i + 1) / stepCount) * 100);
      context.reportProgress(progress, step.name, `Running step: ${step.name}`);

      await step.stepFn(context);
    }

    return {
      executionId: context.executionId,
      toolId: context.toolId,
      status: context.status,
      success: context.status === ExecutionStatus.COMPLETED,
      data: context.result,
      error: context.error
        ? {
            code: context.error.code,
            message: context.error.message,
            details: context.error.details,
          }
        : undefined,
      metrics: context.metrics,
      completedAt: context.metrics.endTime || new Date(),
    };
  }
}

export class ExecutionFactory {
  public static readonly DEFAULT_TIMEOUT_MS = 60000; // 60 seconds
  public static readonly DEFAULT_MAX_RETRIES = 0;
  public static readonly DEFAULT_INITIAL_DELAY_MS = 1000;
  public static readonly DEFAULT_MAX_DELAY_MS = 10000;
  public static readonly DEFAULT_BACKOFF_FACTOR = 2;

  /**
   * Builds standardized options with defaults applied
   */
  public static buildDefaultOptions(
    options?: ExecutionOptions,
  ): ExecutionOptions {
    return {
      executionId: options?.executionId || `exec_${randomUUID()}`,
      userId: options?.userId,
      async: options?.async ?? false,
      queueName: options?.queueName || 'default_tool_execution',
      metadata: options?.metadata || {},
      timeout: {
        totalTimeoutMs:
          options?.timeout?.totalTimeoutMs ??
          ExecutionFactory.DEFAULT_TIMEOUT_MS,
        stepTimeoutMs: options?.timeout?.stepTimeoutMs,
      },
      retry: {
        maxRetries:
          options?.retry?.maxRetries ?? ExecutionFactory.DEFAULT_MAX_RETRIES,
        initialDelayMs:
          options?.retry?.initialDelayMs ??
          ExecutionFactory.DEFAULT_INITIAL_DELAY_MS,
        maxDelayMs:
          options?.retry?.maxDelayMs ??
          ExecutionFactory.DEFAULT_MAX_DELAY_MS,
        backoffFactor:
          options?.retry?.backoffFactor ??
          ExecutionFactory.DEFAULT_BACKOFF_FACTOR,
        retryableErrorCodes: options?.retry?.retryableErrorCodes || [
          ExecutionErrorCode.TIMEOUT_EXCEEDED,
          ExecutionErrorCode.DEPENDENCY_ERROR,
        ],
      },
      onProgress: options?.onProgress,
    };
  }

  /**
   * Factory method for creating an Execution Context instance along with its AbortController
   */
  public static createContext<TInput = unknown, TOutput = unknown>(
    toolId: string,
    payload: TInput,
    options?: ExecutionOptions,
  ): {
    context: IExecutionContext<TInput, TOutput>;
    abortController: AbortController;
  } {
    const finalOptions = ExecutionFactory.buildDefaultOptions(options);
    const abortController = new AbortController();
    const metadataStore = new Map<string, unknown>(
      Object.entries(finalOptions.metadata || {}),
    );

    const metrics: ExecutionMetrics = {
      startTime: new Date(),
      durationMs: 0,
      memoryUsageBytes: process.memoryUsage().heapUsed,
      cpuUsageUserMs: process.cpuUsage().user,
      cpuUsageSystemMs: process.cpuUsage().system,
      retryCount: 0,
    };

    const context: IExecutionContext<TInput, TOutput> = {
      executionId: finalOptions.executionId!,
      toolId,
      payload,
      options: finalOptions,
      status: ExecutionStatus.IDLE,
      phase: ExecutionPhase.PRE_EXECUTE,
      progressPercent: 0,
      metrics,
      abortSignal: abortController.signal,
      cancel: (reason?: string) => {
        if (!abortController.signal.aborted) {
          abortController.abort(
            reason || 'Execution cancelled by user or context call',
          );
        }
      },
      reportProgress: (percent: number, step?: string, message?: string) => {
        const clampedPercent = Math.min(100, Math.max(0, percent));
        context.progressPercent = clampedPercent;

        const progressPayload: ExecutionProgress = {
          executionId: context.executionId,
          toolId: context.toolId,
          progressPercent: clampedPercent,
          phase: context.phase,
          currentStep: step,
          message,
          timestamp: new Date(),
        };

        if (finalOptions.onProgress) {
          Promise.resolve(finalOptions.onProgress(progressPayload)).catch(
            (err) => {
              console.error(
                `[ExecutionContext] Error in onProgress callback for ${context.executionId}:`,
                err,
              );
            },
          );
        }
      },
      setMetadata: (key: string, value: unknown) => {
        metadataStore.set(key, value);
      },
      getMetadata: <T = unknown>(key: string): T | undefined => {
        return metadataStore.get(key) as T | undefined;
      },
    };

    return { context, abortController };
  }

  /**
   * Factory method for creating an Execution Hooks Manager
   */
  public static createHooks<
    TInput = unknown,
    TOutput = unknown,
  >(): IExecutionHooks<TInput, TOutput> {
    return new ExecutionHooksManager<TInput, TOutput>();
  }

  /**
   * Factory method for creating an Execution Pipeline Runner
   */
  public static createPipeline<
    TInput = unknown,
    TOutput = unknown,
  >(): IExecutionPipeline<TInput, TOutput> {
    return new ExecutionPipelineRunner<TInput, TOutput>();
  }
}
