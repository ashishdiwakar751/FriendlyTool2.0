import type { ThemeMode } from '../../types/app.types.js';

export type ProfileTab =
  | 'overview'
  | 'personal'
  | 'security'
  | 'preferences'
  | 'connected'
  | 'apikeys'
  | 'usage'
  | 'downloads'
  | 'sessions'
  | 'notifications'
  | 'billing'
  | 'storage';

export type PlanTier = 'Free' | 'Pro' | 'Enterprise';

export type AccountStatus = 'active' | 'unverified' | 'suspended';

export interface UserProfileData {
  id: string;
  name: string;
  username: string;
  email: string;
  isEmailVerified: boolean;
  phone?: string;
  bio?: string;
  location?: string;
  website?: string;
  avatarUrl?: string;
  role: string;
  status: AccountStatus;
  planTier: PlanTier;
  twoFactorEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UpdatePersonalInfoPayload {
  name: string;
  username: string;
  phone?: string;
  bio?: string;
  location?: string;
  website?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface UserPreferencesData {
  themeMode: ThemeMode;
  language: 'en' | 'es' | 'fr' | 'de' | 'zh' | 'ja';
  autoSave: boolean;
  defaultOutputFormat: string;
  compactView: boolean;
  enableAnimations: boolean;
  soundEffects: boolean;
}

export type OAuthProvider = 'google' | 'github' | 'microsoft' | 'apple';

export interface ConnectedAccountItem {
  id: string;
  provider: OAuthProvider;
  email: string;
  displayName: string;
  avatarUrl?: string;
  connectedAt: string;
  status: 'connected' | 'disconnected';
  scopes: string[];
}

export type ApiKeyScope = 'read' | 'write' | 'tools' | 'admin';

export interface ApiKeyItem {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt?: string;
  expiresAt?: string;
  status: 'active' | 'revoked';
  scopes: ApiKeyScope[];
}

export interface CreateApiKeyPayload {
  name: string;
  scopes: ApiKeyScope[];
}

export interface CreateApiKeyResult {
  keyItem: ApiKeyItem;
  secretKey: string;
}

export type ToolCategory = 'pdf' | 'image' | 'ocr' | 'ai' | 'other';

export interface UsageHistoryItem {
  id: string;
  toolName: string;
  category: ToolCategory;
  action: string;
  timestamp: string;
  status: 'success' | 'warning' | 'error';
  ipAddress: string;
  device: string;
  executionTimeMs?: number;
}

export interface DownloadHistoryItem {
  id: string;
  fileName: string;
  fileSize: number;
  toolUsed: string;
  downloadUrl: string;
  createdAt: string;
  expiresAt: string;
  fileType: string;
}

export interface ActiveSessionItem {
  id: string;
  deviceName: string;
  browser: string;
  os: string;
  ipAddress: string;
  location: string;
  isCurrent: boolean;
  lastActiveAt: string;
  createdAt: string;
}

export interface NotificationPreferencesData {
  emailSecurityAlerts: boolean;
  emailToolCompletion: boolean;
  emailWeeklySummary: boolean;
  emailMarketing: boolean;
  webPushEnabled: boolean;
  soundEnabled: boolean;
  digestFrequency: 'instant' | 'daily' | 'weekly';
}

export interface BillingSummaryData {
  currentPlan: PlanTier;
  billingCycle: 'monthly' | 'yearly';
  nextBillingDate: string;
  amount: number;
  status: 'active' | 'canceled' | 'past_due';
  aiCreditsUsed: number;
  aiCreditsLimit: number;
  dailyConversionsUsed: number;
  dailyConversionsLimit: number;
  maxFileSizeMB: number;
  invoices: Array<{
    id: string;
    date: string;
    amount: number;
    status: 'paid' | 'pending' | 'failed';
    pdfUrl?: string;
  }>;
}

export interface StorageCategoryBreakdown {
  category: string;
  bytesUsed: number;
  count: number;
  color: string;
  percentage: number;
}

export interface StorageOverviewData {
  usedBytes: number;
  totalBytes: number;
  percentage: number;
  breakdown: StorageCategoryBreakdown[];
  tempFilesBytes: number;
}

export interface DeleteAccountPayload {
  confirmationText: string;
  password?: string;
  reason?: string;
}

export interface ProfileState {
  user: UserProfileData | null;
  preferences: UserPreferencesData | null;
  connectedAccounts: ConnectedAccountItem[];
  apiKeys: ApiKeyItem[];
  sessions: ActiveSessionItem[];
  notifications: NotificationPreferencesData | null;
  billing: BillingSummaryData | null;
  storage: StorageOverviewData | null;
  activeTab: ProfileTab;
  isLoading: boolean;
  error: string | null;
}
