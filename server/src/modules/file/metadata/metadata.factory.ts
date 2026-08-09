import { IMetadataService } from './metadata.interface.js';
import { FileMetadataService } from './metadata.service.js';

/**
 * FileMetadataFactory encapsulates instantiation and access to the FileMetadataService engine.
 */
export class FileMetadataFactory {
  private static instance: IMetadataService | null = null;

  /**
   * Get singleton instance of FileMetadataService
   */
  public static getInstance(): IMetadataService {
    if (!FileMetadataFactory.instance) {
      FileMetadataFactory.instance = new FileMetadataService();
    }
    return FileMetadataFactory.instance;
  }

  /**
   * Create a fresh instance of FileMetadataService
   */
  public static createService(): IMetadataService {
    return new FileMetadataService();
  }

  /**
   * Reset static singleton instance (useful for testing)
   */
  public static resetInstance(): void {
    FileMetadataFactory.instance = null;
  }
}
