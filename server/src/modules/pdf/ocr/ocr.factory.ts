/**
 * OCR Engine Singleton Factory
 */

import { OCR_ERROR_MESSAGES, SUPPORTED_OCR_ENGINES } from './ocr.constants.js';
import { IOCREngine } from './ocr.interface.js';
import { OCREngine } from './ocr.types.js';

export class OCRFactory {
  private static instance: OCRFactory;
  private engines: Map<OCREngine, IOCREngine> = new Map();

  private constructor() {
    // Singleton pattern
  }

  /**
   * Retrieves the singleton instance of OCRFactory
   */
  public static getInstance(): OCRFactory {
    if (!OCRFactory.instance) {
      OCRFactory.instance = new OCRFactory();
    }
    return OCRFactory.instance;
  }

  /**
   * Registers a new OCR engine provider dynamically
   */
  public registerEngine(engine: IOCREngine): void {
    if (!engine || typeof engine.getName !== 'function') {
      throw new Error('Invalid OCR engine provider registration.');
    }
    const engineName = engine.getName();
    this.engines.set(engineName, engine);
  }

  /**
   * Unregisters an OCR engine provider
   */
  public unregisterEngine(engineName: OCREngine): boolean {
    return this.engines.delete(engineName);
  }

  /**
   * Retrieves an OCR engine provider by type
   */
  public getEngine(engineType: OCREngine): IOCREngine {
    const engine = this.engines.get(engineType);
    if (!engine) {
      throw new Error(`${OCR_ERROR_MESSAGES.INVALID_ENGINE} Engine: ${engineType}`);
    }
    return engine;
  }

  /**
   * Checks if an OCR engine provider is registered
   */
  public hasEngine(engineType: OCREngine): boolean {
    return this.engines.has(engineType);
  }

  /**
   * Returns a list of engine types currently registered in the factory
   */
  public getRegisteredEngines(): OCREngine[] {
    return Array.from(this.engines.keys());
  }

  /**
   * Returns a list of all supported engine types for future providers
   */
  public getSupportedEngines(): readonly OCREngine[] {
    return SUPPORTED_OCR_ENGINES;
  }

  /**
   * Clears all registered engines (useful for reset or testing)
   */
  public clearEngines(): void {
    this.engines.clear();
  }
}
