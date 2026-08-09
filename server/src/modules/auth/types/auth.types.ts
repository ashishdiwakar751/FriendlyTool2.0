import { CookieOptions } from 'express';
import { UserRole, UserStatus } from '../../../interfaces/user.interface.js';

export interface JwtAccessTokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  tokenType: 'access';
  iat?: number;
  exp?: number;
}

export interface JwtRefreshTokenPayload {
  userId: string;
  tokenId: string;
  tokenType: 'refresh';
  iat?: number;
  exp?: number;
}

export interface AuthUserPayload {
  id: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  isVerified: boolean;
  isPremium: boolean;
}

export interface CookieConfig {
  name: string;
  options: CookieOptions;
}

export type Permission =
  | 'user:read'
  | 'user:write'
  | 'user:delete'
  | 'admin:read'
  | 'admin:write'
  | 'admin:delete'
  | 'tools:use'
  | 'tools:manage'
  | 'analytics:view'
  | 'settings:manage';

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
      token?: string;
    }
  }
}
