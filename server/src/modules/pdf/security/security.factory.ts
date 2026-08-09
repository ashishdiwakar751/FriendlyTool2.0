/**
 * PDF Security Engine Factory
 */

import { IPDFSecurityEngine } from './security.interface.js';

export class PDFSecurityEngineFactory {
  private static instance: PDFSecurityEngineFactory;
  private engines: Map<string, IPDFSecurityEngine> = new Map();
  private defaultEngineName = 'pdf-lib';

  private constructor() {}

  /**
   * Get singleton factory instance
   */
  public static getInstance(): PDFSecurityEngineFactory {
    if (!PDFSecurityEngineFactory.instance) {
      PDFSecurityEngineFactory.instance = new PDFSecurityEngineFactory();
    }
    return PDFSecurityEngineFactory.instance;
  }

  /**
   * Register a security engine provider (pdf-lib, qpdf, Ghostscript, Commercial, etc.)
   */
  public registerEngine(name: string, engine: IPDFSecurityEngine): void {
    this.engines.set(name.toLowerCase(), engine);
  }

  /**
   * Retrieve a registered engine by provider name or default engine
   */
  public getEngine(providerName?: string): IPDFSecurityEngine {
    const targetName = (providerName || this.defaultEngineName).toLowerCase();
    const engine = this.engines.get(targetName);

    if (!engine) {
      throw new Error(`Security engine provider '${targetName}' is not registered`);
    }

    return engine;
  }

  /**
   * Set default security engine provider
   */
  public setDefaultEngine(name: string): void {
    const targetName = name.toLowerCase();
    if (!this.engines.has(targetName)) {
      throw new Error(`Cannot set default engine: '${name}' is not registered`);
    }
    this.defaultEngineName = targetName;
  }

  /**
   * List all registered security engine providers
   */
  public getRegisteredEngines(): string[] {
    return Array.from(this.engines.keys());
  }

  /**
   * Clear all registered engines (mainly for testing)
   */
  public clearEngines(): void {
    this.engines.clear();
  }
}
