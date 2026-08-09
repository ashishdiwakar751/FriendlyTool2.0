import type {
  PaginatedMeta,
  PaginationParams,
  Permission,
  QueryParams,
  SortOrder,
  UserRole,
} from '../types/app.types.js';

/**
 * Builds a URL query string from a QueryParams object.
 */
export function buildQueryParams(params?: QueryParams): string {
  if (!params || Object.keys(params).length === 0) {
    return '';
  }

  const queryParts: string[] = [];

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }

    if (Array.isArray(value)) {
      value.forEach((val) => {
        if (val !== undefined && val !== null && val !== '') {
          queryParts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(val))}`);
        }
      });
    } else if (typeof value === 'object') {
      queryParts.push(`${encodeURIComponent(key)}=${encodeURIComponent(JSON.stringify(value))}`);
    } else {
      queryParts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }

  return queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
}

/**
 * Formats pagination parameters and total count into PaginatedMeta.
 */
export function formatPagination(page: number, limit: number, total: number): PaginatedMeta {
  const safePage = Math.max(1, page || 1);
  const safeLimit = Math.max(1, limit || 10);
  const safeTotal = Math.max(0, total || 0);
  const totalPages = Math.ceil(safeTotal / safeLimit) || 1;

  return {
    page: safePage,
    limit: safeLimit,
    total: safeTotal,
    totalPages,
    hasNextPage: safePage < totalPages,
    hasPrevPage: safePage > 1,
  };
}

/**
 * Formats field and order into a standardized sort query string format.
 */
export function formatSort(field: string, order: SortOrder = 'asc'): string {
  if (!field) return '';
  return order === 'desc' ? `-${field}` : field;
}

/**
 * Safely parses a JWT token payload without throwing.
 */
export function parseJwt<T = Record<string, unknown>>(token: string): T | null {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${(`00${c.charCodeAt(0).toString(16)}`).slice(-2)}`)
        .join('')
    );
    return JSON.parse(jsonPayload) as T;
  } catch {
    return null;
  }
}

/**
 * Evaluates whether user permissions satisfy required permissions.
 */
export function hasPermission(
  userPermissions: Permission[] = [],
  requiredPermission: Permission | Permission[]
): boolean {
  if (!requiredPermission) return true;
  const requiredList = Array.isArray(requiredPermission) ? requiredPermission : [requiredPermission];
  if (requiredList.length === 0) return true;

  if (userPermissions.includes('*') || userPermissions.includes('admin:*')) {
    return true;
  }

  return requiredList.every((req) => userPermissions.includes(req));
}

/**
 * Evaluates whether user role satisfies required role.
 */
export function hasRole(userRole: UserRole | string, requiredRoles: UserRole | UserRole[]): boolean {
  if (!requiredRoles) return true;
  const requiredList = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
  if (requiredList.length === 0) return true;

  if (userRole === 'superadmin') return true;
  return requiredList.includes(userRole as UserRole);
}

/**
 * Safely parses JSON string with fallback.
 */
export function safeJsonParse<T>(jsonString: string | null | undefined, fallback: T): T {
  if (!jsonString) return fallback;
  try {
    return JSON.parse(jsonString) as T;
  } catch {
    return fallback;
  }
}

/**
 * Safely converts value to JSON string.
 */
export function safeJsonStringify(val: unknown): string {
  try {
    return JSON.stringify(val);
  } catch {
    return '';
  }
}

/**
 * Generates a unique client-side random identifier.
 */
export function generateId(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`;
}

/**
 * Promisified delay function.
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Sanitizes a filename to remove dangerous or invalid filesystem characters.
 */
export function sanitizeFilename(filename: string): string {
  if (!filename) return 'file';
  return filename.replace(/[/\\?%*:|"<>]/g, '_').trim();
}

/**
 * Formats bytes into a human readable file size string.
 */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
