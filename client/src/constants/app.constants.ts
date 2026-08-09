import type { AppConfig, CacheConfig, StorageConfig, ThemeMode } from '../types/app.types.js';

export const APP_NAME = 'FriendlyTool';
export const DEFAULT_API_BASE_URL = (import.meta.env.VITE_API_URL as string) || '/api/v1';
export const DEFAULT_TIMEOUT_MS = 30000;
export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'ft_access_token',
  REFRESH_TOKEN: 'ft_refresh_token',
  USER_DATA: 'ft_user_data',
  THEME_MODE: 'ft_theme_mode',
  PREFERENCES: 'ft_preferences',
  CACHE_PREFIX: 'ft_cache_',
} as const;

export const DEFAULT_CACHE_CONFIG: CacheConfig = {
  defaultTtlMs: 5 * 60 * 1000, // 5 minutes
  maxEntries: 200,
  strategy: 'memory',
};

export const DEFAULT_STORAGE_CONFIG: StorageConfig = {
  prefix: 'friendlytool_',
  defaultType: 'local',
};

export const DEFAULT_THEME: ThemeMode = 'system';

export const DEFAULT_APP_CONFIG: AppConfig = {
  appName: APP_NAME,
  apiBaseUrl: DEFAULT_API_BASE_URL,
  environment: import.meta.env.MODE as AppConfig['environment'],
  timeout: DEFAULT_TIMEOUT_MS,
  version: '1.0.0',
  cache: DEFAULT_CACHE_CONFIG,
  storage: DEFAULT_STORAGE_CONFIG,
  defaultTheme: DEFAULT_THEME,
};

export const HTTP_STATUS_CODES = {
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network request failed. Please check your internet connection.',
  TIMEOUT_ERROR: 'Request timed out. Please try again.',
  UNAUTHORIZED: 'Session expired or unauthorized. Please log in again.',
  FORBIDDEN: 'You do not have permission to perform this action.',
  NOT_FOUND: 'Requested resource was not found.',
  SERVER_ERROR: 'An internal server error occurred. Please try again later.',
  VALIDATION_ERROR: 'Input validation failed. Please check your data.',
  STORAGE_QUOTA_EXCEEDED: 'Local storage quota exceeded.',
} as const;

export const USER_ROLES = {
  GUEST: 'guest',
  USER: 'user',
  ADMIN: 'admin',
  SUPERADMIN: 'superadmin',
} as const;

export const PERMISSIONS = {
  MANAGE_USERS: 'admin:users:manage',
  VIEW_ANALYTICS: 'admin:analytics:view',
  MANAGE_BILLING: 'billing:manage',
  USE_PDF_TOOLS: 'tools:pdf:use',
  USE_IMAGE_TOOLS: 'tools:image:use',
  USE_AI_TOOLS: 'tools:ai:use',
} as const;
