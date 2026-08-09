/**
 * Image Processing Engine Singleton Factory
 */

import { IMAGE_ERROR_MESSAGES, SUPPORTED_IMAGE_ENGINES } from './image.constants.js';
import { IImageEngine } from './image.interface.js';
import { ImageEngineProvider } from './image.types.js';

export class ImageFactory {
  private static instance: ImageFactory;
  private engines: Map<ImageEngineProvider, IImageEngine> = new Map();

  private constructor() {
    // Singleton pattern initialization
  }

  /**
   * Retrieves the singleton instance of ImageFactory
   */
  public static getInstance(): ImageFactory {
    if (!ImageFactory.instance) {
      ImageFactory.instance = new ImageFactory();
    }
    return ImageFactory.instance;
  }

  /**
   * Registers a new image engine provider dynamically
   */
  public registerEngine(engine: IImageEngine): void {
    if (!engine || typeof engine.getName !== 'function') {
      throw new Error('Invalid Image engine provider registration.');
    }
    const engineName = engine.getName();
    this.engines.set(engineName, engine);
  }

  /**
   * Unregisters an image engine provider
   */
  public unregisterEngine(engineName: ImageEngineProvider): boolean {
    return this.engines.delete(engineName);
  }

  /**
   * Retrieves a registered image engine provider by name
   */
  public getEngine(engineType: ImageEngineProvider): IImageEngine {
    const engine = this.engines.get(engineType);
    if (!engine) {
      throw new Error(`${IMAGE_ERROR_MESSAGES.ENGINE_NOT_FOUND} Engine: ${engineType}`);
    }
    return engine;
  }

  /**
   * Checks if an image engine provider is registered
   */
  public hasEngine(engineType: ImageEngineProvider): boolean {
    return this.engines.has(engineType);
  }

  /**
   * Returns a list of engine types currently registered in the factory
   */
  public getRegisteredEngines(): ImageEngineProvider[] {
    return Array.from(this.engines.keys());
  }

  /**
   * Returns a list of all supported engine types for future providers
   */
  public getSupportedEngines(): readonly ImageEngineProvider[] {
    return SUPPORTED_IMAGE_ENGINES;
  }

  /**
   * Clears all registered engines
   */
  public clearEngines(): void {
    this.engines.clear();
  }
}
