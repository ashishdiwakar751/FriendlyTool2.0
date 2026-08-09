import type {
  ApiResponse,
  AppConfig,
  CacheStrategy,
  DownloadOptions,
  HttpMethod,
  PaginatedResponse,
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

export interface IApiProvider {
  request<T = unknown>(config: RequestConfig): Promise<ApiResponse<T>>;
  upload<T = unknown>(url: string, file: File | Blob | FormData, options?: UploadOptions): Promise<ApiResponse<T>>;
  download(url: string, filename?: string, options?: DownloadOptions): Promise<Blob>;
}

export interface IStorageProvider {
  getItem<T = unknown>(key: string, type?: StorageType): T | null;
  setItem<T = unknown>(key: string, value: T, type?: StorageType, ttlMs?: number): void;
  removeItem(key: string, type?: StorageType): void;
  clear(type?: StorageType): void;
}

export interface ICacheProvider {
  get<T = unknown>(key: string): T | null;
  set<T = unknown>(key: string, value: T, ttlMs?: number): void;
  has(key: string): boolean;
  delete(key: string): boolean;
  clear(): void;
}

export interface IThemeProvider {
  getTheme(): ThemeMode;
  setTheme(theme: ThemeMode): void;
  toggleTheme(): ThemeMode;
  subscribe(listener: (theme: ThemeMode) => void): () => void;
}

export interface IAppConfigManager {
  getConfig(): AppConfig;
  updateConfig(partialConfig: Partial<AppConfig>): AppConfig;
}

export interface IPermissionEvaluator {
  hasPermission(userPermissions: Permission[], requiredPermission: Permission | Permission[]): boolean;
  hasRole(userRole: UserRole, requiredRoles: UserRole | UserRole[]): boolean;
}

export interface IAppFactory {
  getApiProvider(): IApiProvider;
  getStorageProvider(): IStorageProvider;
  getCacheProvider(): ICacheProvider;
  getThemeProvider(): IThemeProvider;
  registerApiProvider(provider: IApiProvider): void;
  registerStorageProvider(provider: IStorageProvider): void;
  registerCacheProvider(provider: ICacheProvider): void;
  registerThemeProvider(provider: IThemeProvider): void;
}

export interface IAppFoundationService {
  initialize(config?: Partial<AppConfig>): Promise<void>;
  request<T = unknown>(config: RequestConfig): Promise<ApiResponse<T>>;
  upload<T = unknown>(url: string, file: File | Blob | FormData, options?: UploadOptions): Promise<ApiResponse<T>>;
  download(url: string, filename?: string, options?: DownloadOptions): Promise<Blob>;
  cache<T = unknown>(key: string, value?: T, ttlMs?: number): T | null | void;
  storage<T = unknown>(key: string, value?: T, type?: StorageType, ttlMs?: number): T | null | void;
  cleanup(): void;
}
