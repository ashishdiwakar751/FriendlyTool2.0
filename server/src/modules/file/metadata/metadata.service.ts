import { IMetadataService } from './metadata.interface.js';
import {
  CreateMetadataInput,
  FileMetadata,
  UpdateMetadataInput,
  ValidationResult,
} from './metadata.types.js';
import {
  cloneMetadata,
  extractMetadata,
  generateMetadata,
  mergeMetadata,
  normalizeMetadata,
  updateMetadata,
  validateMetadata,
} from './metadata.util.js';

/**
 * FileMetadataService provides high-level operations for creating, updating,
 * validating, normalizing, extracting, merging, and cloning file metadata.
 */
export class FileMetadataService implements IMetadataService {
  /**
   * Generates a new standardized FileMetadata instance
   * @param input Creation DTO payload
   */
  public generate(input: CreateMetadataInput): FileMetadata {
    return generateMetadata(input);
  }

  /**
   * Immutably updates an existing FileMetadata instance with patch parameters
   * @param current Current metadata instance
   * @param update Patch parameters
   */
  public update(
    current: FileMetadata,
    update: UpdateMetadataInput
  ): FileMetadata {
    return updateMetadata(current, update);
  }

  /**
   * Validates metadata structure and property value boundaries
   * @param metadata Target metadata to validate
   */
  public validate(metadata: FileMetadata): ValidationResult {
    return validateMetadata(metadata);
  }

  /**
   * Normalizes extensions, MIME types, default paths, and placeholders
   * @param metadata Target metadata to normalize
   */
  public normalize(metadata: FileMetadata): FileMetadata {
    return normalizeMetadata(metadata);
  }

  /**
   * Extracts recognized metadata attributes from arbitrary raw key-value objects
   * @param raw Input key-value payload
   */
  public extract(raw: Record<string, any>): Partial<FileMetadata> {
    return extractMetadata(raw);
  }

  /**
   * Merges partial metadata updates or extensions into target metadata
   * @param target Base metadata instance
   * @param source Metadata overrides
   */
  public merge(
    target: FileMetadata,
    source: Partial<FileMetadata>
  ): FileMetadata {
    return mergeMetadata(target, source);
  }

  /**
   * Performs an immutable deep copy of metadata
   * @param metadata Target metadata instance
   */
  public clone(metadata: FileMetadata): FileMetadata {
    return cloneMetadata(metadata);
  }
}
