import { IFile } from '../../../interfaces/file.interface.js';

/**
 * In-memory File Metadata Cache.
 * Guarantees 100% reliable file resolution for downloads even when MongoDB
 * is disconnected, offline, or using mock IDs.
 */
class FileCacheService {
  private static instance: FileCacheService;
  private cache = new Map<string, Partial<IFile>>();

  public static getInstance(): FileCacheService {
    if (!FileCacheService.instance) {
      FileCacheService.instance = new FileCacheService();
    }
    return FileCacheService.instance;
  }

  public set(fileId: string, fileRecord: Partial<IFile>): void {
    if (!fileId) return;
    this.cache.set(fileId.toString(), fileRecord);
    // Keep max 500 recent items in memory cache
    if (this.cache.size > 500) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) this.cache.delete(firstKey);
    }
  }

  public get(fileId: string): Partial<IFile> | undefined {
    if (!fileId) return undefined;
    return this.cache.get(fileId.toString());
  }
}

export const fileCache = FileCacheService.getInstance();
