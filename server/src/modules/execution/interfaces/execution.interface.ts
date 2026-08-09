/**
 * Tool Execution Foundation - Interfaces & Contracts
 */

import {
  ExecutionStatus,
  ExecutionPhase,
  ExecutionMetrics,
  ExecutionProgress,
  ExecutionOptions,
  ToolMetadata,
  ToolCategory,
  HookType,
  ExecutionError,
} from '../types/execution.types.js';

export interface IExecutionContext<TInput = unknown, TOutput = unknown> {
  readonly executionId: string;
  readonly toolId: string;
  readonly payload: TInput;
  readonly options: ExecutionOptions;
  status: ExecutionStatus;
  phase: ExecutionPhase;
  progressPercent: number;
  result?: TOutput;
  error?: ExecutionError;
  metrics: ExecutionMetrics;
  abortSignal: AbortSignal;
  cancel: (reason?: string) => void;
  reportProgress: (percent: number, step?: string, message?: string) => void;
  setMetadata: (key: string, value: unknown) => void;
  getMetadata: <T = unknown>(key: string) => T | undefined;
}

export interface IExecutionResult<TOutput = unknown> {
  executionId: string;
  toolId: string;
  status: ExecutionStatus;
  success: boolean;
  data?: TOutput;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  metrics: ExecutionMetrics;
  completedAt: Date;
}

export interface IToolDefinition<TInput = unknown, TOutput = unknown> {
  readonly metadata: ToolMetadata;
  validateInput(input: unknown): Promise<boolean> | boolean;
  execute(
    context: IExecutionContext<TInput, TOutput>,
  ): Promise<TOutput>;
}

export interface IToolRegistry {
  register<TInput = unknown, TOutput = unknown>(
    tool: IToolDefinition<TInput, TOutput>,
  ): void;
  unregister(toolId: string): boolean;
  getTool<TInput = unknown, TOutput = unknown>(
    toolId: string,
  ): IToolDefinition<TInput, TOutput> | undefined;
  hasTool(toolId: string): boolean;
  listTools(category?: ToolCategory): ToolMetadata[];
  findToolsByCategory(category: ToolCategory): ToolMetadata[];
  validateToolInput(toolId: string, input: unknown): Promise<boolean>;
  clear(): void;
}

export type HookCallback<TInput = unknown, TOutput = unknown> = (
  context: IExecutionContext<TInput, TOutput>,
) => Promise<void> | void;

export interface IExecutionHooks<TInput = unknown, TOutput = unknown> {
  on(hook: HookType, callback: HookCallback<TInput, TOutput>): void;
  off(hook: HookType, callback: HookCallback<TInput, TOutput>): void;
  trigger(
    hook: HookType,
    context: IExecutionContext<TInput, TOutput>,
  ): Promise<void>;
  clear(): void;
}

export interface IExecutionPipeline<TInput = unknown, TOutput = unknown> {
  addStep(
    name: string,
    stepFn: (
      context: IExecutionContext<TInput, TOutput>,
    ) => Promise<void> | void,
  ): IExecutionPipeline<TInput, TOutput>;
  run(
    context: IExecutionContext<TInput, TOutput>,
  ): Promise<IExecutionResult<TOutput>>;
}

export interface IExecutionService {
  executeTool<TInput = unknown, TOutput = unknown>(
    toolId: string,
    payload: TInput,
    options?: ExecutionOptions,
  ): Promise<IExecutionResult<TOutput>>;
  cancelExecution(executionId: string, reason?: string): boolean;
  getRegistry(): IToolRegistry;
}
