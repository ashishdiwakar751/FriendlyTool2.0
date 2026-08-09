import { DEFAULT_APP_CONFIG, DEFAULT_CACHE_CONFIG, DEFAULT_THEME } from '../constants/app.constants.js';
import type {
  IApiProvider,
  ICacheProvider,
  IAppFactory,
  IStorageProvider,
  IThemeProvider,
} from '../interfaces/app.interface.js';
import type {
  ApiResponse,
  CacheEntry,
  DownloadOptions,
  RequestConfig,
  StorageType,
  ThemeMode,
  UploadOptions,
} from '../types/app.types.js';
import { buildQueryParams, safeJsonParse, safeJsonStringify } from '../utils/app.util.js';

/**
 * Default Fetch-based API Provider
 */
export class DefaultApiProvider implements IApiProvider {
  private baseUrl: string;
  private isRefreshing = false;

  constructor(baseUrl: string = DEFAULT_APP_CONFIG.apiBaseUrl) {
    this.baseUrl = baseUrl;
  }

  public async request<T = unknown>(config: RequestConfig): Promise<ApiResponse<T>> {
    const fullUrl = this.buildUrl(config.url, config.params);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(config.headers || {}),
    };

    const fetchOptions: RequestInit = {
      method: config.method || 'GET',
      headers,
      signal: config.signal,
    };

    if (config.withCredentials) {
      fetchOptions.credentials = 'include';
    }

    if (config.data !== undefined && config.method !== 'GET' && config.method !== 'HEAD') {
      fetchOptions.body = typeof config.data === 'string' ? config.data : JSON.stringify(config.data);
    }

    let response = await fetch(fullUrl, fetchOptions);

    // Automatic token refresh interceptor on HTTP 401 Unauthorized
    if (
      response.status === 401 &&
      !config.url.includes('/auth/refresh') &&
      !config.url.includes('/auth/login') &&
      !config.url.includes('/auth/register')
    ) {
      if (!this.isRefreshing) {
        this.isRefreshing = true;
        try {
          const refreshRes = await fetch(this.buildUrl('/auth/refresh'), {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
          });

          if (refreshRes.ok) {
            const refreshData = await refreshRes.json();
            if (refreshData?.data?.accessToken) {
              headers['Authorization'] = `Bearer ${refreshData.data.accessToken}`;
              fetchOptions.headers = headers;
              response = await fetch(fullUrl, fetchOptions);
            }
          }
        } catch {
          // Token refresh attempt failed
        } finally {
          this.isRefreshing = false;
        }
      }
    }

    if (!response.ok) {
      let errorMessage = `HTTP Error ${response.status}: ${response.statusText}`;
      let errorData: unknown = null;
      try {
        errorData = await response.json();
        if (typeof errorData === 'object' && errorData !== null && 'message' in errorData) {
          errorMessage = String((errorData as { message: string }).message);
        }
      } catch {
        // ignore parse error
      }
      throw new Error(errorMessage);
    }

    const responseData = (await response.json()) as ApiResponse<T>;
    return responseData;
  }

  public async upload<T = unknown>(
    url: string,
    file: File | Blob | FormData,
    options?: UploadOptions
  ): Promise<ApiResponse<T>> {
    const fullUrl = this.buildUrl(url);
    const headers: Record<string, string> = { ...(options?.headers || {}) };

    let body: FormData;
    if (file instanceof FormData) {
      body = file;
    } else {
      body = new FormData();
      const fieldName = options?.fieldName || 'file';
      body.append(fieldName, file);
      if (options?.extraData) {
        for (const [k, v] of Object.entries(options.extraData)) {
          body.append(k, v);
        }
      }
    }

    const response = await fetch(fullUrl, {
      method: 'POST',
      headers,
      body,
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Upload failed (${response.status})`);
    }

    return (await response.json()) as ApiResponse<T>;
  }

  public async download(url: string, filename?: string, options?: DownloadOptions): Promise<Blob> {
    const fullUrl = this.buildUrl(url);
    const response = await fetch(fullUrl, {
      method: 'GET',
      headers: options?.headers || {},
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Download failed (${response.status})`);
    }

    const blob = await response.blob();

    if (options?.autoSave && typeof window !== 'undefined') {
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = filename || 'downloaded-file';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    }

    return blob;
  }

  private buildUrl(path: string, params?: Record<string, unknown>): string {
    if (path.startsWith('http')) {
      return `${path}${buildQueryParams(params)}`;
    }
    const cleanBase = this.baseUrl.replace(/\/$/, '');
    let normalizedPath = path.startsWith('/') ? path : `/${path}`;
    if (cleanBase) {
      if (normalizedPath.startsWith(cleanBase)) {
        normalizedPath = normalizedPath.substring(cleanBase.length);
      } else if (cleanBase.startsWith('/api') && normalizedPath.startsWith('/api/')) {
        normalizedPath = normalizedPath.replace(/^\/api(\/v\d+)?/, '');
      }
    }
    if (!normalizedPath.startsWith('/')) {
      normalizedPath = `/${normalizedPath}`;
    }
    return `${cleanBase}${normalizedPath}${buildQueryParams(params)}`;
  }
}

/**
 * Default Multi-Tier Storage Provider (Local / Session / Memory)
 */
export class DefaultStorageProvider implements IStorageProvider {
  private memoryStorage = new Map<string, string>();
  private prefix: string;

  constructor(prefix: string = DEFAULT_APP_CONFIG.storage.prefix) {
    this.prefix = prefix;
  }

  private formatKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  public getItem<T = unknown>(key: string, type: StorageType = 'local'): T | null {
    const fullKey = this.formatKey(key);
    let raw: string | null = null;

    try {
      if (type === 'local' && typeof localStorage !== 'undefined') {
        raw = localStorage.getItem(fullKey);
      } else if (type === 'session' && typeof sessionStorage !== 'undefined') {
        raw = sessionStorage.getItem(fullKey);
      } else {
        raw = this.memoryStorage.get(fullKey) || null;
      }
    } catch {
      raw = this.memoryStorage.get(fullKey) || null;
    }

    return safeJsonParse<T>(raw, null as unknown as T);
  }

  public setItem<T = unknown>(key: string, value: T, type: StorageType = 'local'): void {
    const fullKey = this.formatKey(key);
    const serialized = safeJsonStringify(value);

    try {
      if (type === 'local' && typeof localStorage !== 'undefined') {
        localStorage.setItem(fullKey, serialized);
      } else if (type === 'session' && typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(fullKey, serialized);
      } else {
        this.memoryStorage.set(fullKey, serialized);
      }
    } catch {
      this.memoryStorage.set(fullKey, serialized);
    }
  }

  public removeItem(key: string, type: StorageType = 'local'): void {
    const fullKey = this.formatKey(key);
    try {
      if (type === 'local' && typeof localStorage !== 'undefined') {
        localStorage.removeItem(fullKey);
      } else if (type === 'session' && typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(fullKey);
      }
      this.memoryStorage.delete(fullKey);
    } catch {
      this.memoryStorage.delete(fullKey);
    }
  }

  public clear(type: StorageType = 'local'): void {
    try {
      if (type === 'local' && typeof localStorage !== 'undefined') {
        localStorage.clear();
      } else if (type === 'session' && typeof sessionStorage !== 'undefined') {
        sessionStorage.clear();
      }
      this.memoryStorage.clear();
    } catch {
      this.memoryStorage.clear();
    }
  }
}

/**
 * Default Memory Cache Provider with TTL support
 */
export class DefaultCacheProvider implements ICacheProvider {
  private cacheMap = new Map<string, CacheEntry<unknown>>();
  private defaultTtlMs: number;

  constructor(defaultTtlMs: number = DEFAULT_CACHE_CONFIG.defaultTtlMs) {
    this.defaultTtlMs = defaultTtlMs;
  }

  public get<T = unknown>(key: string): T | null {
    const entry = this.cacheMap.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.cacheMap.delete(key);
      return null;
    }

    return entry.data as T;
  }

  public set<T = unknown>(key: string, value: T, ttlMs?: number): void {
    const effectiveTtl = ttlMs ?? this.defaultTtlMs;
    const now = Date.now();
    const entry: CacheEntry<T> = {
      key,
      data: value,
      timestamp: now,
      ttlMs: effectiveTtl,
      expiresAt: now + effectiveTtl,
    };
    this.cacheMap.set(key, entry as CacheEntry<unknown>);
  }

  public has(key: string): boolean {
    return this.get(key) !== null;
  }

  public delete(key: string): boolean {
    return this.cacheMap.delete(key);
  }

  public clear(): void {
    this.cacheMap.clear();
  }
}

/**
 * Default Theme Provider
 */
export class DefaultThemeProvider implements IThemeProvider {
  private currentTheme: ThemeMode = DEFAULT_THEME;
  private listeners: Set<(theme: ThemeMode) => void> = new Set();

  public getTheme(): ThemeMode {
    return this.currentTheme;
  }

  public setTheme(theme: ThemeMode): void {
    this.currentTheme = theme;
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.setAttribute('data-theme', theme);
      if (theme === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
    this.listeners.forEach((listener) => listener(theme));
  }

  public toggleTheme(): ThemeMode {
    const nextTheme: ThemeMode = this.currentTheme === 'dark' ? 'light' : 'dark';
    this.setTheme(nextTheme);
    return nextTheme;
  }

  public subscribe(listener: (theme: ThemeMode) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

/**
 * AppFactory - Central provider registry and factory singleton
 */
export class AppFactory implements IAppFactory {
  private static instance: AppFactory;

  private apiProvider: IApiProvider = new DefaultApiProvider();
  private storageProvider: IStorageProvider = new DefaultStorageProvider();
  private cacheProvider: ICacheProvider = new DefaultCacheProvider();
  private themeProvider: IThemeProvider = new DefaultThemeProvider();

  public static getInstance(): AppFactory {
    if (!AppFactory.instance) {
      AppFactory.instance = new AppFactory();
    }
    return AppFactory.instance;
  }

  public getApiProvider(): IApiProvider {
    return this.apiProvider;
  }

  public getStorageProvider(): IStorageProvider {
    return this.storageProvider;
  }

  public getCacheProvider(): ICacheProvider {
    return this.cacheProvider;
  }

  public getThemeProvider(): IThemeProvider {
    return this.themeProvider;
  }

  public registerApiProvider(provider: IApiProvider): void {
    this.apiProvider = provider;
  }

  public registerStorageProvider(provider: IStorageProvider): void {
    this.storageProvider = provider;
  }

  public registerCacheProvider(provider: ICacheProvider): void {
    this.cacheProvider = provider;
  }

  public registerThemeProvider(provider: IThemeProvider): void {
    this.themeProvider = provider;
  }
}

export const appFactory = AppFactory.getInstance();
