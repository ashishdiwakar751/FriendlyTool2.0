import { CloudinaryStorageProvider } from './cloudinary.storage.js';
import { LocalStorageProvider } from './local.storage.js';
import { IStorageProvider } from './storage.interface.js';
import { StorageConfig, StorageType } from './storage.types.js';

/**
 * Storage Factory managing instantiation, provider caching, and dynamic driver resolution.
 * Supports Local and Cloudinary drivers with clear extension points for future AWS S3 and GCS drivers.
 */
export class StorageFactory {
  private static instance: StorageFactory;
  private readonly providers: Map<StorageType, IStorageProvider> = new Map();
  private defaultProviderType: StorageType;
  private config?: StorageConfig;

  private constructor(config?: StorageConfig) {
    this.config = config;
    const envDefault = (process.env.STORAGE_PROVIDER as StorageType) || StorageType.LOCAL;
    this.defaultProviderType = config?.defaultProvider || envDefault;
  }

  /**
   * Get singleton instance of StorageFactory
   */
  public static getInstance(config?: StorageConfig): StorageFactory {
    if (!StorageFactory.instance) {
      StorageFactory.instance = new StorageFactory(config);
    } else if (config) {
      StorageFactory.instance.configure(config);
    }
    return StorageFactory.instance;
  }

  public static getProvider(type?: StorageType): IStorageProvider {
    return StorageFactory.getInstance().getProvider(type);
  }

  public static getEngine(type?: StorageType): IStorageProvider {
    return StorageFactory.getInstance().getProvider(type);
  }

  public static getStorageEngine(type?: StorageType): IStorageProvider {
    return StorageFactory.getInstance().getProvider(type);
  }

  public static getStorageProvider(type?: StorageType): IStorageProvider {
    return StorageFactory.getInstance().getProvider(type);
  }

  /**
   * Reconfigure factory options
   */
  public configure(config: StorageConfig): void {
    this.config = config;
    if (config.defaultProvider) {
      this.defaultProviderType = config.defaultProvider;
    }
  }

  /**
   * Get storage provider by type or retrieve default configured provider
   */
  public getProvider(type?: StorageType): IStorageProvider {
    const providerType = type || this.defaultProviderType;

    if (this.providers.has(providerType)) {
      return this.providers.get(providerType)!;
    }

    const provider = this.createProvider(providerType);
    this.providers.set(providerType, provider);
    return provider;
  }

  /**
   * Get current default configured storage provider
   */
  public getDefaultProvider(): IStorageProvider {
    return this.getProvider(this.defaultProviderType);
  }

  /**
   * Set default storage provider type
   */
  public setDefaultProvider(type: StorageType): void {
    this.defaultProviderType = type;
  }

  /**
   * Register a custom or extended storage provider implementation
   */
  public registerProvider(type: StorageType, provider: IStorageProvider): void {
    this.providers.set(type, provider);
  }

  /**
   * Create instance for requested storage driver
   */
  private createProvider(type: StorageType): IStorageProvider {
    switch (type) {
      case StorageType.LOCAL:
        return new LocalStorageProvider(this.config?.local);

      case StorageType.CLOUDINARY:
        return new CloudinaryStorageProvider(this.config?.cloudinary);

      case StorageType.S3:
        throw new Error(
          `Storage provider '${StorageType.S3}' is configured for future support. Create and register S3StorageProvider implementing IStorageProvider.`
        );

      case StorageType.GCS:
        throw new Error(
          `Storage provider '${StorageType.GCS}' is configured for future support. Create and register GCSStorageProvider implementing IStorageProvider.`
        );

      default:
        throw new Error(`Unsupported storage provider type: '${type}'`);
    }
  }
}

/**
 * Convenient default export for quick access to storage engine factory
 */
export const storageFactory = StorageFactory.getInstance();
