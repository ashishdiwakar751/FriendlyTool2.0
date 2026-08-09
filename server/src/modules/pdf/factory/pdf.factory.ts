/**
 * PDF Factory
 * Singleton factory for creating PDF engines and registering future PDF engine adapters
 * (pdf-lib, PDFKit, Ghostscript, LibreOffice) cleanly without architectural changes.
 */

import { IPDFEngine } from '../interfaces/pdf.interface.js';
import { PDFOperation, PDFError, PDFErrorCode } from '../types/pdf.types.js';

export class PDFFactory {
  private static instance: PDFFactory;
  private readonly engineRegistry: Map<string, IPDFEngine> = new Map();
  private defaultEngineName = 'pdf-lib';

  private constructor() {
    this.registerPlaceholderAdapters();
  }

  public static getInstance(): PDFFactory {
    if (!PDFFactory.instance) {
      PDFFactory.instance = new PDFFactory();
    }
    return PDFFactory.instance;
  }

  /**
   * Register a new or custom PDF engine adapter
   */
  public registerEngine(name: string, engine: IPDFEngine): void {
    this.engineRegistry.set(name.toLowerCase(), engine);
  }

  /**
   * Set the default engine name
   */
  public setDefaultEngine(name: string): void {
    if (!this.engineRegistry.has(name.toLowerCase())) {
      throw new PDFError(
        `Engine "${name}" is not registered.`,
        PDFErrorCode.ENGINE_NOT_FOUND,
      );
    }
    this.defaultEngineName = name.toLowerCase();
  }

  /**
   * Get engine by registered name
   */
  public getEngine(name?: string): IPDFEngine {
    const targetName = name ? name.toLowerCase() : this.defaultEngineName;
    const engine = this.engineRegistry.get(targetName);

    if (!engine) {
      throw new PDFError(
        `PDF Engine "${targetName}" is not registered in PDFFactory.`,
        PDFErrorCode.ENGINE_NOT_FOUND,
      );
    }

    return engine;
  }

  /**
   * Get registered default engine
   */
  public getDefaultEngine(): IPDFEngine {
    return this.getEngine(this.defaultEngineName);
  }

  /**
   * Find an engine registered in the factory that supports the given operation
   */
  public getEngineForOperation(operation: PDFOperation): IPDFEngine {
    for (const engine of this.engineRegistry.values()) {
      if (engine.supportsOperation(operation)) {
        return engine;
      }
    }
    throw new PDFError(
      `No registered PDF engine supports operation: ${operation}`,
      PDFErrorCode.ENGINE_NOT_FOUND,
    );
  }

  /**
   * List all registered engine names
   */
  public getRegisteredEngines(): string[] {
    return Array.from(this.engineRegistry.keys());
  }

  /**
   * Placeholder registration for future engine adapters (pdf-lib, pdfkit, ghostscript, libreoffice)
   */
  private registerPlaceholderAdapters(): void {
    const adapterNames = ['pdf-lib', 'pdfkit', 'ghostscript', 'libreoffice'];
    for (const name of adapterNames) {
      this.engineRegistry.set(name, this.createPlaceholderEngine(name));
    }
  }

  private createPlaceholderEngine(name: string): IPDFEngine {
    return {
      name,
      supportsOperation: () => true,
      execute: async () => {
        throw new PDFError(
          `Engine adapter "${name}" is registered as a foundation slot and pending concrete operation binding in future phases.`,
          PDFErrorCode.ENGINE_NOT_FOUND,
        );
      },
      loadDocument: async () => {
        throw new PDFError(
          `Engine adapter "${name}" loadDocument pending phase implementation.`,
          PDFErrorCode.ENGINE_NOT_FOUND,
        );
      },
      extractMetadata: async () => {
        throw new PDFError(
          `Engine adapter "${name}" extractMetadata pending phase implementation.`,
          PDFErrorCode.ENGINE_NOT_FOUND,
        );
      },
      validate: async () => true,
    };
  }
}
