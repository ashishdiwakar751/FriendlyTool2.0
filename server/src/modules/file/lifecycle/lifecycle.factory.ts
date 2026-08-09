import { IStorageProvider } from '../storage/storage.interface.js';
import { ILifecycleFactory, ILifecycleScheduler, ILifecycleService } from './lifecycle.interface.js';
import { FileLifecycleScheduler } from './lifecycle.scheduler.js';
import { FileLifecycleService } from './lifecycle.service.js';
import { RetentionPolicy, SchedulerConfig } from './lifecycle.types.js';

/**
 * Lifecycle Factory managing instantiation, dependency injection, and singleton access
 * for FileLifecycleService and FileLifecycleScheduler.
 */
export class FileLifecycleFactory implements ILifecycleFactory {
  private static instance: FileLifecycleFactory;
  private defaultService?: ILifecycleService;
  private defaultScheduler?: ILifecycleScheduler;

  private constructor() {}

  /**
   * Get singleton instance of FileLifecycleFactory
   */
  public static getInstance(): FileLifecycleFactory {
    if (!FileLifecycleFactory.instance) {
      FileLifecycleFactory.instance = new FileLifecycleFactory();
    }
    return FileLifecycleFactory.instance;
  }

  /**
   * Instantiate or retrieve configured FileLifecycleService instance
   */
  public createService(
    customStorageProvider?: IStorageProvider,
    customRetention?: Partial<RetentionPolicy>
  ): ILifecycleService {
    if (!customStorageProvider && !customRetention && this.defaultService) {
      return this.defaultService;
    }

    const service = new FileLifecycleService(customStorageProvider, customRetention);

    if (!customStorageProvider && !customRetention) {
      this.defaultService = service;
    }

    return service;
  }

  /**
   * Instantiate or retrieve configured FileLifecycleScheduler instance
   */
  public createScheduler(
    service?: ILifecycleService,
    config?: SchedulerConfig
  ): ILifecycleScheduler {
    if (!service && !config && this.defaultScheduler) {
      return this.defaultScheduler;
    }

    const targetService = service || this.createService();
    const scheduler = new FileLifecycleScheduler(targetService, config);

    if (!service && !config) {
      this.defaultScheduler = scheduler;
    }

    return scheduler;
  }
}

/**
 * Convenient default export for quick access to lifecycle factory singleton instance
 */
export const fileLifecycleFactory = FileLifecycleFactory.getInstance();

/**
 * Default singleton instance of FileLifecycleService
 */
export const fileLifecycleService = fileLifecycleFactory.createService();

/**
 * Default singleton instance of FileLifecycleScheduler
 */
export const fileLifecycleScheduler = fileLifecycleFactory.createScheduler(fileLifecycleService);
