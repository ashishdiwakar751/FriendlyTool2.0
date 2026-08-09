/**
 * PDF Foundation Core Service
 * Generic reusable PDF service.
 * Contains NO specific tool logic (Merge, Split, Compress, Rotate, Watermark).
 * Only generic foundation lifecycle routines.
 */

import fs from 'fs';
import { IPDFService, IPDFValidator, IPDFMetadataExtractor } from '../interfaces/pdf.interface.js';
import {
  PDFDocument,
  PDFMetadata,
  PDFExecutionOptions,
  PDFErrorCode,
  PDFError,
} from '../types/pdf.types.js';
import { PDFValidatorUtil } from '../utils/pdf-validator.util.js';
import { PDFMetadataUtil } from '../utils/pdf-metadata.util.js';
import { PDFUtil } from '../utils/pdf.util.js';
import { DEFAULT_PDF_TIMEOUT_MS } from '../constants/pdf.constants.js';

export class PDFService implements IPDFService {
  private static instance: PDFService;
  private readonly validator: IPDFValidator;
  private readonly metadataExtractor: IPDFMetadataExtractor;

  constructor(
    validator?: IPDFValidator,
    metadataExtractor?: IPDFMetadataExtractor,
  ) {
    this.validator = validator || new PDFValidatorUtil();
    this.metadataExtractor = metadataExtractor || new PDFMetadataUtil();
  }

  public static getInstance(): PDFService {
    if (!PDFService.instance) {
      PDFService.instance = new PDFService();
    }
    return PDFService.instance;
  }

  /**
   * Generic load document details into standardized PDFDocument model
   */
  public async loadDocument(input: string | Buffer): Promise<PDFDocument> {
    const validationResult = await this.validate(input);
    if (!validationResult.isValid) {
      throw new PDFError(
        `Failed to load PDF document: ${validationResult.errors.join(', ')}`,
        validationResult.errors[0] || PDFErrorCode.INVALID_FILE,
      );
    }

    const metadata = await this.extractMetadata(input);
    const sizeInBytes = Buffer.isBuffer(input)
      ? input.length
      : fs.statSync(input).size;

    const filename = typeof input === 'string'
      ? PDFUtil.sanitizeFilename(input)
      : PDFUtil.generateSafePdfName();

    const pages = Array.from({ length: metadata.pageCount }, (_, i) => ({
      pageNumber: i + 1,
      dimensions: metadata.pageSize || { width: 612, height: 792 },
      rotation: 0,
      isEncrypted: metadata.isEncrypted,
    }));

    return {
      id: PDFUtil.generateUUID(),
      filename,
      sizeInBytes,
      metadata,
      pages,
      buffer: Buffer.isBuffer(input) ? input : undefined,
      filePath: typeof input === 'string' ? input : undefined,
      loadedAt: new Date(),
    };
  }

  /**
   * Generic validation routine
   */
  public async validate(
    input: string | Buffer,
    sizeInBytes?: number,
  ): Promise<{ isValid: boolean; errors: PDFErrorCode[] }> {
    return this.validator.validateAll(input, sizeInBytes);
  }

  /**
   * Generic metadata extraction
   */
  public async extractMetadata(input: string | Buffer): Promise<PDFMetadata> {
    return this.metadataExtractor.extract(input);
  }

  /**
   * Memory estimation for execution planning
   */
  public estimateMemory(pageCount: number, avgPageSizeKb?: number): number {
    return PDFUtil.estimatePdfMemory(pageCount, avgPageSizeKb);
  }

  /**
   * Prepare options and defaults before operation execution
   */
  public async prepareExecution(
    options: PDFExecutionOptions,
  ): Promise<PDFExecutionOptions> {
    if (!options.inputFiles || options.inputFiles.length === 0) {
      throw new PDFError(
        'At least one input file or buffer is required for execution.',
        PDFErrorCode.INVALID_FILE,
      );
    }

    for (const file of options.inputFiles) {
      const validation = await this.validate(file);
      if (!validation.isValid) {
        throw new PDFError(
          `Input validation failed for operation ${options.operation}: ${validation.errors.join(', ')}`,
          validation.errors[0] || PDFErrorCode.INVALID_FILE,
        );
      }
    }

    return {
      ...options,
      timeoutMs: options.timeoutMs || DEFAULT_PDF_TIMEOUT_MS,
      maxMemoryMb: options.maxMemoryMb || 512,
      outputPath: options.outputPath
        ? PDFUtil.sanitizeFilename(options.outputPath)
        : undefined,
    };
  }

  /**
   * Clean up temporary working files safely
   */
  public async cleanup(filePaths: string[]): Promise<void> {
    for (const filePath of filePaths) {
      try {
        if (filePath && fs.existsSync(filePath)) {
          await fs.promises.unlink(filePath);
        }
      } catch (err) {
        console.error(`[PDFService] Cleanup failed for file ${filePath}:`, err);
      }
    }
  }
}
