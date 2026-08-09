import { Document } from 'mongoose';

export type UserRole = 'user' | 'premium' | 'admin' | 'superadmin';
export type UserStatus = 'active' | 'inactive' | 'suspended' | 'pending';
export type UserLanguage = 'en' | 'es' | 'fr' | 'de' | 'hi';
export type UserTheme = 'light' | 'dark' | 'system';
export type LoginProvider = 'local' | 'google';

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  googleId?: string;
  profileImage?: string;
  role: UserRole;
  language: UserLanguage;
  theme: UserTheme;
  isVerified: boolean;
  isPremium: boolean;
  status: UserStatus;
  lastLogin?: Date | null;
  loginProvider: LoginProvider;
  emailVerifiedAt?: Date | null;
  emailVerificationToken?: string | null;
  emailVerificationExpires?: Date | null;
  passwordResetToken?: string | null;
  passwordResetExpires?: Date | null;
  passwordChangedAt?: Date | null;
  failedLoginAttempts: number;
  accountLockedUntil?: Date | null;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
