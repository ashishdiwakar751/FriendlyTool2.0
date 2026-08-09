import {
  CreateMetadataInput,
  FileMetadata,
  UpdateMetadataInput,
  ValidationResult,
} from './metadata.types.js';

/**
 * Validator contract for File Metadata
 */
export interface IMetadataValidator {
  /**
   * Validates metadata structure and field constraints
   * @param metadata Target metadata to validate
   */
  validate(metadata: FileMetadata): ValidationResult;
}

/**
 * Extractor contract for parsing raw input data into metadata fragments
 */
export interface IMetadataExtractor {
  /**
   * Extracts partial metadata from raw file parameters or partial objects
   * @param raw Input source object or file details
   */
  extract(raw: Record<string, any>): Partial<FileMetadata>;
}

/**
 * Core engine interface specifying operations for Metadata Engine
 */
export interface IMetadataEngine {
  /**
   * Generates a fully initialized FileMetadata instance
   * @param input Minimal create options
   */
  generate(input: CreateMetadataInput): FileMetadata;

  /**
   * Immutably updates metadata with new values
   * @param current Current metadata instance
   * @param update Update payload
   */
  update(current: FileMetadata, update: UpdateMetadataInput): FileMetadata;

  /**
   * Validates file metadata completeness and attribute integrity
   * @param metadata Target metadata instance
   */
  validate(metadata: FileMetadata): ValidationResult;

  /**
   * Normalizes paths, extensions, MIME types, and default domain structures
   * @param metadata Target metadata instance
   */
  normalize(metadata: FileMetadata): FileMetadata;

  /**
   * Extracts clean metadata attributes from arbitrary raw input objects
   * @param raw Raw input object or request file payload
   */
  extract(raw: Record<string, any>): Partial<FileMetadata>;

  /**
   * Deep merges base and domain-specific metadata objects safely
   * @param target Base metadata instance
   * @param source Partial metadata overrides or additions
   */
  merge(target: FileMetadata, source: Partial<FileMetadata>): FileMetadata;

  /**
   * Performs an immutable deep clone of a metadata object
   * @param metadata Target metadata instance
   */
  clone(metadata: FileMetadata): FileMetadata;
}

/**
 * High-level Service interface for file metadata operations
 */
export interface IMetadataService extends IMetadataEngine {}
