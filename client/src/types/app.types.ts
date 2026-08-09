export type EnvironmentMode = 'development' | 'staging' | 'production' | 'test';

export type ThemeMode = 'light' | 'dark' | 'system';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

export type StorageType = 'local' | 'session' | 'memory' | 'cookie';

export type CacheStrategy = 'memory' | 'local_storage' | 'session_storage' | 'network_first' | 'cache_first';

export type UserRole = 'guest' | 'user' | 'admin' | 'superadmin';

export type Permission = string;

export type ToastType = 'info' | 'success' | 'warning' | 'error';

export interface ApiResponse<T = unknown> {
  statusCode: number;
  success: boolean;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
  errors?: string[];
  timestamp?: string;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T = unknown> {
  statusCode: number;
  success: boolean;
  message: string;
  data: T[];
  pagination: PaginatedMeta;
}

export type SortOrder = 'asc' | 'desc';

export interface SortParams {
  sortBy: string;
  sortOrder: SortOrder;
}

export interface FilterParams {
  search?: string;
  filters?: Record<string, string | number | boolean | Array<string | number> | undefined | null>;
}

export interface QueryParams extends Partial<PaginationParams>, Partial<SortParams>, Partial<FilterParams> {
  [key: string]: unknown;
}

export type UploadProgressCallback = (progress: number, loaded: number, total: number) => void;

export type DownloadProgressCallback = (progress: number, loaded: number, total: number) => void;

export interface UploadOptions {
  headers?: Record<string, string>;
  onProgress?: UploadProgressCallback;
  timeout?: number;
  fieldName?: string;
  extraData?: Record<string, string | Blob>;
}

export interface DownloadOptions {
  headers?: Record<string, string>;
  onProgress?: DownloadProgressCallback;
  timeout?: number;
  autoSave?: boolean;
}

export interface RequestConfig {
  url: string;
  method?: HttpMethod;
  headers?: Record<string, string>;
  params?: QueryParams;
  data?: unknown;
  timeout?: number;
  withCredentials?: boolean;
  cachePolicy?: CacheStrategy;
  ttlMs?: number;
  signal?: AbortSignal;
}

export interface CacheEntry<T = unknown> {
  key: string;
  data: T;
  timestamp: number;
  ttlMs: number;
  expiresAt: number;
}

export interface CacheConfig {
  defaultTtlMs: number;
  maxEntries: number;
  strategy: CacheStrategy;
}

export interface StorageConfig {
  prefix: string;
  defaultType: StorageType;
}

export interface AppConfig {
  appName: string;
  apiBaseUrl: string;
  environment: EnvironmentMode;
  timeout: number;
  version: string;
  cache: CacheConfig;
  storage: StorageConfig;
  defaultTheme: ThemeMode;
}

export interface LoadingState {
  isLoading: boolean;
  key?: string;
  message?: string;
}

export interface ToastMessage {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

export interface ErrorPayload {
  statusCode: number;
  message: string;
  code?: string;
  details?: unknown;
}
