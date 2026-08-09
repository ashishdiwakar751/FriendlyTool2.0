/**
 * PDF Foundation Interfaces
 * Core contracts for PDF processing components.
 */

import {
  PDFOperation,
  PDFExecutionOptions,
  PDFExecutionResult,
  PDFDocument,
  PDFMetadata,
  PDFErrorCode,
} from '../types/pdf.types.js';

export interface IPDFEngine {
  readonly name: string;
  supportsOperation(op: PDFOperation): boolean;
  execute(options: PDFExecutionOptions): Promise<PDFExecutionResult>;
  loadDocument(input: string | Buffer): Promise<PDFDocument>;
  extractMetadata(input: string | Buffer): Promise<PDFMetadata>;
  validate(input: string | Buffer): Promise<boolean>;
}

export interface IPDFValidator {
  validateMimeType(input: string | Buffer): boolean | Promise<boolean>;
  validateMagicNumber(input: string | Buffer): boolean | Promise<boolean>;
  isEncrypted(input: string | Buffer): boolean | Promise<boolean>;
  isCorrupted(input: string | Buffer): boolean | Promise<boolean>;
  validateFileSize(sizeInBytes: number, maxSizeInBytes?: number): boolean;
  validatePageCount(pageCount: number, maxPages?: number): boolean;
  validateAll(
    input: string | Buffer,
    sizeInBytes?: number,
  ): Promise<{ isValid: boolean; errors: PDFErrorCode[] }>;
}

export interface IPDFMetadataExtractor {
  extract(input: string | Buffer): Promise<PDFMetadata>;
}

export interface IPDFOperation {
  readonly operation: PDFOperation;
  validateOptions(options: PDFExecutionOptions): boolean;
  execute(
    options: PDFExecutionOptions,
    engine: IPDFEngine,
  ): Promise<PDFExecutionResult>;
}

export interface IPDFService {
  loadDocument(input: string | Buffer): Promise<PDFDocument>;
  validate(
    input: string | Buffer,
    sizeInBytes?: number,
  ): Promise<{ isValid: boolean; errors: PDFErrorCode[] }>;
  extractMetadata(input: string | Buffer): Promise<PDFMetadata>;
  estimateMemory(pageCount: number, avgPageSizeKb?: number): number;
  prepareExecution(
    options: PDFExecutionOptions,
  ): Promise<PDFExecutionOptions>;
  cleanup(filePaths: string[]): Promise<void>;
}
