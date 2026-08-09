/**
 * Tool Execution Foundation - Core Execution Engine Service
 * Orchestrates the full lifecycle execution flow for any tool in the platform.
 */

import {
  IExecutionService,
  IToolRegistry,
  IExecutionResult,
  IExecutionContext,
  IExecutionHooks,
} from '../interfaces/execution.interface.js';
import { ToolRegistry } from '../registry/tool.registry.js';
import { ExecutionFactory } from '../factory/execution.factory.js';
import {
  ExecutionStatus,
  ExecutionPhase,
  ExecutionOptions,
  ExecutionError,
  ExecutionErrorCode,
} from '../types/execution.types.js';

export class ExecutionService implements IExecutionService {
  private readonly registry: IToolRegistry;
  private readonly activeExecutions: Map<string, IExecutionContext> = new Map();
  private readonly globalHooks: IExecutionHooks;

  constructor(registry?: IToolRegistry) {
    this.registry = registry || ToolRegistry.getInstance();
    this.globalHooks = ExecutionFactory.createHooks();
  }

  /**
   * Get the associated ToolRegistry instance
   */
  public getRegistry(): IToolRegistry {
    return this.registry;
  }

  /**
   * Access global hooks container to register listeners
   */
  public getGlobalHooks(): IExecutionHooks {
    return this.globalHooks;
  }

  /**
   * Cancel an active tool execution by execution ID
   */
  public cancelExecution(executionId: string, reason?: string): boolean {
    const context = this.activeExecutions.get(executionId);
    if (!context) {
      return false;
    }
    context.cancel(reason || 'Execution explicitly cancelled');
    return true;
  }

  /**
   * Main Execution Entry Point
   * Executes ANY registered tool using the strict 7-phase lifecycle:
   * Pre-Execute -> Validate -> Execute -> Progress -> Store Result -> Complete -> Cleanup
   */
  public async executeTool<TInput = unknown, TOutput = unknown>(
    toolId: string,
    payload: TInput,
    options?: ExecutionOptions,
  ): Promise<IExecutionResult<TOutput>> {
    const { context, abortController } =
      ExecutionFactory.createContext<TInput, TOutput>(toolId, payload, options);

    this.activeExecutions.set(context.executionId, context);

    const onAbort = () => {
      if (
        context.status !== ExecutionStatus.COMPLETED &&
        context.status !== ExecutionStatus.FAILED
      ) {
        context.status = ExecutionStatus.CANCELLED;
        context.error = new ExecutionError(
          'Tool execution was cancelled.',
          ExecutionErrorCode.CANCELLED,
        );
      }
    };
    abortController.signal.addEventListener('abort', onAbort, { once: true });

    try {
      // ----------------------------------------------------
      // PHASE 1: PRE-EXECUTE
      // ----------------------------------------------------
      context.phase = ExecutionPhase.PRE_EXECUTE;
      context.status = ExecutionStatus.PRE_PROCESSING;
      context.reportProgress(5, 'Pre-Execute', 'Initializing execution context');

      await this.globalHooks.trigger('beforeExecute', context);
      this.checkCancellation(context);

      // ----------------------------------------------------
      // PHASE 2: VALIDATE
      // ----------------------------------------------------
      context.phase = ExecutionPhase.VALIDATE;
      context.status = ExecutionStatus.VALIDATING;
      context.reportProgress(15, 'Validate', 'Validating tool payload');

      const tool = this.registry.getTool<TInput, TOutput>(toolId);
      if (!tool) {
        throw new ExecutionError(
          `Tool with ID "${toolId}" not found in registry.`,
          ExecutionErrorCode.TOOL_NOT_FOUND,
          false,
          { toolId },
        );
      }

      const isValid = await this.registry.validateToolInput(toolId, payload);
      if (!isValid) {
        throw new ExecutionError(
          `Validation failed for tool "${toolId}" with provided input.`,
          ExecutionErrorCode.INVALID_INPUT,
          false,
          { toolId, payload },
        );
      }
      this.checkCancellation(context);

      // ----------------------------------------------------
      // PHASE 3: EXECUTE (with Timeout & Retry Loop)
      // ----------------------------------------------------
      context.phase = ExecutionPhase.EXECUTE;
      context.status = ExecutionStatus.EXECUTING;
      context.reportProgress(30, 'Execute', 'Starting tool execution');

      const output = await this.executeWithTimeoutAndRetry<TInput, TOutput>(
        tool,
        context,
      );

      // ----------------------------------------------------
      // PHASE 4 & 5: PROGRESS & STORE RESULT
      // ----------------------------------------------------
      context.phase = ExecutionPhase.STORE_RESULT;
      context.status = ExecutionStatus.POST_PROCESSING;
      context.result = output;
      context.reportProgress(90, 'Store Result', 'Processing tool output');

      // ----------------------------------------------------
      // PHASE 6: COMPLETE
      // ----------------------------------------------------
      context.phase = ExecutionPhase.COMPLETE;
      context.status = ExecutionStatus.COMPLETED;
      this.finalizeMetrics(context);
      context.reportProgress(100, 'Complete', 'Execution completed successfully');

      await this.globalHooks.trigger('afterExecute', context);
      await this.globalHooks.trigger('onSuccess', context);

      return this.buildResult<TOutput>(context, true);
    } catch (error) {
      const execError =
        error instanceof ExecutionError
          ? error
          : new ExecutionError(
              (error as Error).message || 'Execution error occurred',
              ExecutionErrorCode.EXECUTION_FAILED,
              false,
              { originalError: (error as Error).name },
              error as Error,
            );

      context.error = execError;
      if (context.status !== ExecutionStatus.CANCELLED) {
        context.status =
          execError.code === ExecutionErrorCode.TIMEOUT_EXCEEDED
            ? ExecutionStatus.TIMEOUT
            : ExecutionStatus.FAILED;
      }

      this.finalizeMetrics(context);

      if (context.status === ExecutionStatus.CANCELLED) {
        await this.globalHooks.trigger('onCancel', context);
      } else {
        await this.globalHooks.trigger('onFailure', context);
      }

      return this.buildResult<TOutput>(context, false);
    } finally {
      // ----------------------------------------------------
      // PHASE 7: CLEANUP
      // ----------------------------------------------------
      context.phase = ExecutionPhase.CLEANUP;
      abortController.signal.removeEventListener('abort', onAbort);
      this.activeExecutions.delete(context.executionId);
    }
  }

  /**
   * Internal helper to execute a tool inside a timeout wrapper and retry loop
   */
  private async executeWithTimeoutAndRetry<TInput, TOutput>(
    tool: { execute: (context: IExecutionContext<TInput, TOutput>) => Promise<TOutput> },
    context: IExecutionContext<TInput, TOutput>,
  ): Promise<TOutput> {
    const totalTimeoutMs =
      context.options.timeout?.totalTimeoutMs ||
      ExecutionFactory.DEFAULT_TIMEOUT_MS;
    const retryConfig = context.options.retry || {
      maxRetries: 0,
      initialDelayMs: 1000,
      maxDelayMs: 10000,
      backoffFactor: 2,
    };

    let attempt = 0;
    let lastError: Error | undefined;

    while (attempt <= retryConfig.maxRetries) {
      this.checkCancellation(context);

      if (attempt > 0) {
        context.metrics.retryCount = attempt;
        const delay = Math.min(
          retryConfig.initialDelayMs *
            Math.pow(retryConfig.backoffFactor, attempt - 1),
          retryConfig.maxDelayMs,
        );
        context.reportProgress(
          35 + Math.min(attempt * 5, 40),
          'Retry',
          `Retrying execution (Attempt ${attempt}/${retryConfig.maxRetries}) after ${delay}ms delay`,
        );
        await this.delay(delay, context.abortSignal);
      }

      attempt++;

      try {
        const result = await this.withTimeout(
          tool.execute(context),
          totalTimeoutMs,
          context.abortSignal,
        );
        return result;
      } catch (err) {
        lastError = err as Error;

        if (context.abortSignal.aborted) {
          throw new ExecutionError(
            'Execution cancelled during attempt',
            ExecutionErrorCode.CANCELLED,
          );
        }

        const isRetryable =
          err instanceof ExecutionError ? err.isRecoverable : true;

        if (!isRetryable || attempt > retryConfig.maxRetries) {
          break;
        }
      }
    }

    if (lastError instanceof ExecutionError) {
      throw lastError;
    }

    throw new ExecutionError(
      `Execution failed after ${attempt - 1} retries: ${lastError?.message || 'Unknown failure'}`,
      ExecutionErrorCode.RETRY_EXHAUSTED,
      false,
      { totalAttempts: attempt },
      lastError,
    );
  }

  /**
   * Wrap promise in a timeout Promise
   */
  private async withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    abortSignal: AbortSignal,
  ): Promise<T> {
    let timer: NodeJS.Timeout | undefined;

    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(
          new ExecutionError(
            `Execution timed out after ${timeoutMs}ms`,
            ExecutionErrorCode.TIMEOUT_EXCEEDED,
            true,
          ),
        );
      }, timeoutMs);
    });

    const abortPromise = new Promise<never>((_, reject) => {
      if (abortSignal.aborted) {
        reject(
          new ExecutionError(
            'Operation cancelled',
            ExecutionErrorCode.CANCELLED,
          ),
        );
        return;
      }
      abortSignal.addEventListener(
        'abort',
        () => {
          reject(
            new ExecutionError(
              'Operation cancelled',
              ExecutionErrorCode.CANCELLED,
            ),
          );
        },
        { once: true },
      );
    });

    try {
      return await Promise.race([promise, timeoutPromise, abortPromise]);
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }

  /**
   * Helper delay utility supporting cancellation
   */
  private delay(ms: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      if (signal.aborted) {
        return reject(
          new ExecutionError(
            'Cancelled during delay',
            ExecutionErrorCode.CANCELLED,
          ),
        );
      }

      const timer = setTimeout(() => {
        signal.removeEventListener('abort', onAbort);
        resolve();
      }, ms);

      const onAbort = () => {
        clearTimeout(timer);
        reject(
          new ExecutionError(
            'Cancelled during delay',
            ExecutionErrorCode.CANCELLED,
          ),
        );
      };

      signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  /**
   * Helper to check for abort status
   */
  private checkCancellation(context: IExecutionContext): void {
    if (context.abortSignal.aborted) {
      context.status = ExecutionStatus.CANCELLED;
      throw new ExecutionError(
        'Operation cancelled',
        ExecutionErrorCode.CANCELLED,
      );
    }
  }

  /**
   * Calculate final duration and resource usage
   */
  private finalizeMetrics(context: IExecutionContext): void {
    const endTime = new Date();
    context.metrics.endTime = endTime;
    context.metrics.durationMs =
      endTime.getTime() - context.metrics.startTime.getTime();
    context.metrics.memoryUsageBytes =
      process.memoryUsage().heapUsed - context.metrics.memoryUsageBytes;

    const cpuEnd = process.cpuUsage();
    context.metrics.cpuUsageUserMs =
      (cpuEnd.user - (context.metrics.cpuUsageUserMs || 0)) / 1000;
    context.metrics.cpuUsageSystemMs =
      (cpuEnd.system - (context.metrics.cpuUsageSystemMs || 0)) / 1000;
  }

  /**
   * Build standard IExecutionResult object
   */
  private buildResult<TOutput>(
    context: IExecutionContext<unknown, TOutput>,
    success: boolean,
  ): IExecutionResult<TOutput> {
    return {
      executionId: context.executionId,
      toolId: context.toolId,
      status: context.status,
      success,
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
