import { DEFAULT_APP_CONFIG } from '../constants/app.constants.js';
import { appFactory, AppFactory } from '../factory/app.factory.js';
import type { IAppFoundationService } from '../interfaces/app.interface.js';
import type {
  ApiResponse,
  AppConfig,
  DownloadOptions,
  FilterParams,
  LoadingState,
  PaginatedMeta,
  PaginationParams,
  Permission,
  QueryParams,
  RequestConfig,
  SortParams,
  StorageType,
  ThemeMode,
  ToastMessage,
  UploadOptions,
  UserRole,
} from '../types/app.types.js';
import {
  buildQueryParams,
  formatPagination,
  formatSort,
  generateId,
  hasPermission,
  hasRole,
} from '../utils/app.util.js';
import { validateData, validateOrThrow } from '../validators/app-validator.js';

export class AppFoundationService implements IAppFoundationService {
  private static instance: AppFoundationService;
  private factory: AppFactory;
  private config: AppConfig;
  private initialized = false;

  // Abstraction state listeners
  private loadingListeners = new Set<(state: LoadingState) => void>();
  private toastListeners = new Set<(toast: ToastMessage) => void>();
  private activeLoaders = new Map<string, string>();

  constructor(factory: AppFactory = appFactory, config: AppConfig = DEFAULT_APP_CONFIG) {
    this.factory = factory;
    this.config = { ...config };
  }

  public static getInstance(): AppFoundationService {
    if (!AppFoundationService.instance) {
      AppFoundationService.instance = new AppFoundationService();
    }
    return AppFoundationService.instance;
  }

  // ==========================================
  // MANDATORY FOUNDATION METHODS
  // ==========================================

  /**
   * Initializes the application foundation.
   */
  public async initialize(customConfig?: Partial<AppConfig>): Promise<void> {
    if (this.initialized && !customConfig) {
      return;
    }

    if (customConfig) {
      this.config = {
        ...this.config,
        ...customConfig,
        cache: { ...this.config.cache, ...(customConfig.cache || {}) },
        storage: { ...this.config.storage, ...(customConfig.storage || {}) },
      };
    }

    // Apply default theme
    this.factory.getThemeProvider().setTheme(this.config.defaultTheme);
    this.initialized = true;
  }

  /**
   * Universal HTTP Request helper with API abstraction & optional caching.
   */
  public async request<T = unknown>(config: RequestConfig): Promise<ApiResponse<T>> {
    const apiProvider = this.factory.getApiProvider();
    const cacheProvider = this.factory.getCacheProvider();

    const cacheKey = config.cachePolicy ? `req_${config.method || 'GET'}_${config.url}_${JSON.stringify(config.params || {})}` : null;

    if (cacheKey && (config.cachePolicy === 'cache_first' || config.cachePolicy === 'memory')) {
      const cached = cacheProvider.get<ApiResponse<T>>(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const loaderKey = `req_${generateId()}`;
    this.setLoading(true, loaderKey, `Requesting ${config.url}`);

    try {
      const response = await apiProvider.request<T>(config);

      if (cacheKey && response.success) {
        cacheProvider.set(cacheKey, response, config.ttlMs);
      }

      return response;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Request failed';
      this.showToast('error', message);
      throw error;
    } finally {
      this.setLoading(false, loaderKey);
    }
  }

  /**
   * Unified file upload helper.
   */
  public async upload<T = unknown>(
    url: string,
    file: File | Blob | FormData,
    options?: UploadOptions
  ): Promise<ApiResponse<T>> {
    const apiProvider = this.factory.getApiProvider();
    const loaderKey = `upload_${generateId()}`;
    this.setLoading(true, loaderKey, 'Uploading file...');

    try {
      return await apiProvider.upload<T>(url, file, options);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Upload failed';
      this.showToast('error', message);
      throw error;
    } finally {
      this.setLoading(false, loaderKey);
    }
  }

  /**
   * Unified file download helper.
   */
  public async download(url: string, filename?: string, options?: DownloadOptions): Promise<Blob> {
    const apiProvider = this.factory.getApiProvider();
    const loaderKey = `download_${generateId()}`;
    this.setLoading(true, loaderKey, 'Downloading file...');

    try {
      return await apiProvider.download(url, filename, options);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Download failed';
      this.showToast('error', message);
      throw error;
    } finally {
      this.setLoading(false, loaderKey);
    }
  }

  /**
   * Unified cache abstraction helper.
   * If value is passed -> sets cache.
   * If value is undefined -> gets cache.
   */
  public cache<T = unknown>(key: string, value?: T, ttlMs?: number): T | null | void {
    const cacheProvider = this.factory.getCacheProvider();
    if (value !== undefined) {
      cacheProvider.set(key, value, ttlMs);
      return;
    }
    return cacheProvider.get<T>(key);
  }

  /**
   * Unified storage abstraction helper.
   * If value is passed -> sets item.
   * If value is undefined -> gets item.
   */
  public storage<T = unknown>(key: string, value?: T, type: StorageType = 'local', ttlMs?: number): T | null | void {
    const storageProvider = this.factory.getStorageProvider();
    if (value !== undefined) {
      storageProvider.setItem(key, value, type, ttlMs);
      return;
    }
    return storageProvider.getItem<T>(key, type);
  }

  /**
   * Performs foundation cleanup (listeners, cache, loaders).
   */
  public cleanup(): void {
    this.activeLoaders.clear();
    this.loadingListeners.clear();
    this.toastListeners.clear();
    this.factory.getCacheProvider().clear();
  }

  // ==========================================
  // FOUNDATION ABSTRACTION HELPERS
  // ==========================================

  // Configuration Abstraction
  public getConfig(): AppConfig {
    return { ...this.config };
  }

  // Theme Abstraction
  public getTheme(): ThemeMode {
    return this.factory.getThemeProvider().getTheme();
  }

  public setTheme(theme: ThemeMode): void {
    this.factory.getThemeProvider().setTheme(theme);
  }

  public toggleTheme(): ThemeMode {
    return this.factory.getThemeProvider().toggleTheme();
  }

  // Loading Abstraction
  public setLoading(isLoading: boolean, key = 'global', message?: string): void {
    if (isLoading) {
      this.activeLoaders.set(key, message || 'Loading...');
    } else {
      this.activeLoaders.delete(key);
    }
    const state: LoadingState = {
      isLoading: this.activeLoaders.size > 0,
      key,
      message: message || Array.from(this.activeLoaders.values()).pop(),
    };
    this.loadingListeners.forEach((fn) => fn(state));
  }

  public subscribeLoading(listener: (state: LoadingState) => void): () => void {
    this.loadingListeners.add(listener);
    return () => this.loadingListeners.delete(listener);
  }

  // Toast Abstraction
  public showToast(type: ToastMessage['type'], message: string, title?: string, duration = 4000): void {
    const toast: ToastMessage = {
      id: generateId('toast'),
      type,
      message,
      title,
      duration,
    };
    this.toastListeners.forEach((fn) => fn(toast));
  }

  public subscribeToast(listener: (toast: ToastMessage) => void): () => void {
    this.toastListeners.add(listener);
    return () => this.toastListeners.delete(listener);
  }

  // Routing Abstraction Helper
  public buildRoute(path: string, params?: Record<string, string | number>): string {
    let result = path;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        result = result.replace(`:${k}`, encodeURIComponent(String(v)));
      }
    }
    return result;
  }

  // Pagination / Filter / Sort Abstractions
  public createQueryParams(pagination?: PaginationParams, sort?: SortParams, filter?: FilterParams): QueryParams {
    return {
      ...(pagination ? { page: pagination.page, limit: pagination.limit } : {}),
      ...(sort ? { sortBy: sort.sortBy, sortOrder: sort.sortOrder } : {}),
      ...(filter?.search ? { search: filter.search } : {}),
      ...(filter?.filters || {}),
    };
  }

  public formatPaginationMeta(page: number, limit: number, total: number): PaginatedMeta {
    return formatPagination(page, limit, total);
  }

  public formatSortQuery(field: string, order?: 'asc' | 'desc'): string {
    return formatSort(field, order);
  }

  public buildUrlQuery(params?: QueryParams): string {
    return buildQueryParams(params);
  }

  // Permission Abstraction
  public checkPermission(userPermissions: Permission[], required: Permission | Permission[]): boolean {
    return hasPermission(userPermissions, required);
  }

  public checkRole(userRole: UserRole | string, requiredRoles: UserRole | UserRole[]): boolean {
    return hasRole(userRole, requiredRoles);
  }

  // Validation Helpers
  public validate<T>(schema: Parameters<typeof validateData<T>>[0], data: unknown) {
    return validateData<T>(schema, data);
  }

  public validateStrict<T>(schema: Parameters<typeof validateOrThrow<T>>[0], data: unknown): T {
    return validateOrThrow<T>(schema, data);
  }
}

export const appFoundationService = AppFoundationService.getInstance();
