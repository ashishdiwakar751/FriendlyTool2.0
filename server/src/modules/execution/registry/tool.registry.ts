/**
 * Tool Execution Foundation - Tool Registry
 * Registry Pattern implementation for managing tool registration, discovery, and validation.
 */

import {
  IToolRegistry,
  IToolDefinition,
} from '../interfaces/execution.interface.js';
import {
  ToolMetadata,
  ToolCategory,
  ExecutionError,
  ExecutionErrorCode,
} from '../types/execution.types.js';

export class ToolRegistry implements IToolRegistry {
  private static instance: ToolRegistry;
  private readonly tools: Map<string, IToolDefinition<unknown, unknown>> =
    new Map();

  /**
   * Singleton instance retriever for global registry access
   */
  public static getInstance(): ToolRegistry {
    if (!ToolRegistry.instance) {
      ToolRegistry.instance = new ToolRegistry();
    }
    return ToolRegistry.instance;
  }

  /**
   * Register a tool definition in the registry
   */
  public register<TInput = unknown, TOutput = unknown>(
    tool: IToolDefinition<TInput, TOutput>,
  ): void {
    if (!tool || !tool.metadata || !tool.metadata.id) {
      throw new ExecutionError(
        'Invalid tool definition: Missing tool metadata or ID.',
        ExecutionErrorCode.INVALID_INPUT,
      );
    }

    const { id } = tool.metadata;
    if (this.tools.has(id)) {
      throw new ExecutionError(
        `Tool with ID "${id}" is already registered.`,
        ExecutionErrorCode.INVALID_INPUT,
        false,
        { toolId: id },
      );
    }

    this.tools.set(
      id,
      tool as unknown as IToolDefinition<unknown, unknown>,
    );
  }

  /**
   * Unregister a tool by ID
   */
  public unregister(toolId: string): boolean {
    return this.tools.delete(toolId);
  }

  /**
   * Retrieve a tool definition by ID
   */
  public getTool<TInput = unknown, TOutput = unknown>(
    toolId: string,
  ): IToolDefinition<TInput, TOutput> | undefined {
    return this.tools.get(toolId) as
      | IToolDefinition<TInput, TOutput>
      | undefined;
  }

  /**
   * Check if a tool exists in the registry
   */
  public hasTool(toolId: string): boolean {
    return this.tools.has(toolId);
  }

  /**
   * List all registered tools' metadata, optionally filtered by category
   */
  public listTools(category?: ToolCategory): ToolMetadata[] {
    const metadataList: ToolMetadata[] = [];

    for (const tool of this.tools.values()) {
      if (!category || tool.metadata.category === category) {
        metadataList.push({ ...tool.metadata });
      }
    }

    return metadataList;
  }

  /**
   * Find tool metadata by category
   */
  public findToolsByCategory(category: ToolCategory): ToolMetadata[] {
    return this.listTools(category);
  }

  /**
   * Validate tool input against the registered tool's validation logic
   */
  public async validateToolInput(
    toolId: string,
    input: unknown,
  ): Promise<boolean> {
    const tool = this.getTool(toolId);

    if (!tool) {
      throw new ExecutionError(
        `Cannot validate input: Tool "${toolId}" not found in registry.`,
        ExecutionErrorCode.TOOL_NOT_FOUND,
        false,
        { toolId },
      );
    }

    try {
      return await tool.validateInput(input);
    } catch (err) {
      throw new ExecutionError(
        `Input validation failed for tool "${toolId}": ${(err as Error).message}`,
        ExecutionErrorCode.INVALID_INPUT,
        false,
        { toolId, input },
        err as Error,
      );
    }
  }

  /**
   * Clear all registered tools
   */
  public clear(): void {
    this.tools.clear();
  }
}
