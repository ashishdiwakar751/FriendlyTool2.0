import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(10),
});

export const sortSchema = z.object({
  sortBy: z.string().min(1),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

export const filterSchema = z.object({
  search: z.string().optional(),
  filters: z.record(z.unknown()).optional(),
});

export const requestConfigSchema = z.object({
  url: z.string().min(1, 'URL is required'),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']).optional(),
  headers: z.record(z.string()).optional(),
  params: z.record(z.unknown()).optional(),
  data: z.unknown().optional(),
  timeout: z.number().positive().optional(),
  withCredentials: z.boolean().optional(),
  cachePolicy: z.enum(['memory', 'local_storage', 'session_storage', 'network_first', 'cache_first']).optional(),
  ttlMs: z.number().nonnegative().optional(),
});

export const fileUploadSchema = z.object({
  maxSizeBytes: z.number().positive().default(50 * 1024 * 1024), // 50MB
  allowedMimeTypes: z.array(z.string()).optional(),
});

export const appConfigSchema = z.object({
  appName: z.string().min(1),
  apiBaseUrl: z.string().min(1),
  environment: z.enum(['development', 'staging', 'production', 'test']),
  timeout: z.number().positive(),
  version: z.string().min(1),
  cache: z.object({
    defaultTtlMs: z.number().nonnegative(),
    maxEntries: z.number().positive(),
    strategy: z.enum(['memory', 'local_storage', 'session_storage', 'network_first', 'cache_first']),
  }),
  storage: z.object({
    prefix: z.string(),
    defaultType: z.enum(['local', 'session', 'memory', 'cookie']),
  }),
  defaultTheme: z.enum(['light', 'dark', 'system']),
});

/**
 * Validates data against a Zod schema returning a structured result object without throwing.
 */
export function validateData<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: boolean; data?: T; errors?: string[] } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  const errors = result.error.errors.map((err) => `${err.path.join('.')}: ${err.message}`);
  return { success: false, errors };
}

/**
 * Validates data against a Zod schema, returning validated data or throwing a clean Error.
 */
export function validateOrThrow<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const errorMessages = result.error.errors.map((err) => `${err.path.join('.')}: ${err.message}`).join(', ');
    throw new Error(`Validation Error: ${errorMessages}`);
  }
  return result.data;
}
