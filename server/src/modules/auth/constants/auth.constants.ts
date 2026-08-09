import { CookieOptions } from 'express';
import { UserRole } from '../../../interfaces/user.interface.js';
import { Permission } from '../types/auth.types.js';

export const AUTH_CONSTANTS = {
  TOKEN_EXPIRATION: {
    ACCESS_TOKEN: '15m',
    REFRESH_TOKEN: '7d',
    PASSWORD_RESET: '1h',
    EMAIL_VERIFICATION: '24h',
  },
  TOKEN_EXPIRATION_MS: {
    ACCESS_TOKEN: 15 * 60 * 1000,
    REFRESH_TOKEN: 7 * 24 * 60 * 60 * 1000,
    PASSWORD_RESET: 60 * 60 * 1000,
    EMAIL_VERIFICATION: 24 * 60 * 60 * 1000,
  },
  COOKIES: {
    ACCESS_TOKEN_NAME: 'access_token',
    REFRESH_TOKEN_NAME: 'refresh_token',
  },
  BCRYPT_SALT_ROUNDS: 12,
} as const;

export const DEFAULT_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  path: '/',
};

export const ROLE_HIERARCHY: Record<UserRole, number> = {
  superadmin: 4,
  admin: 3,
  premium: 2,
  user: 1,
};

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  superadmin: [
    'user:read',
    'user:write',
    'user:delete',
    'admin:read',
    'admin:write',
    'admin:delete',
    'tools:use',
    'tools:manage',
    'analytics:view',
    'settings:manage',
  ],
  admin: [
    'user:read',
    'user:write',
    'admin:read',
    'tools:use',
    'tools:manage',
    'analytics:view',
    'settings:manage',
  ],
  premium: ['user:read', 'user:write', 'tools:use', 'analytics:view'],
  user: ['user:read', 'user:write', 'tools:use'],
};
