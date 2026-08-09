import type { ReactNode } from 'react';
import type {
  UserProfileData,
  UpdatePersonalInfoPayload,
  ChangePasswordPayload,
  UserPreferencesData,
  ConnectedAccountItem,
  ApiKeyItem,
  CreateApiKeyPayload,
  CreateApiKeyResult,
  UsageHistoryItem,
  DownloadHistoryItem,
  ActiveSessionItem,
  NotificationPreferencesData,
  BillingSummaryData,
  StorageOverviewData,
  DeleteAccountPayload,
  ProfileTab,
} from './profile.types.js';

export interface IProfileService {
  getProfile(): Promise<UserProfileData>;
  updateProfile(payload: UpdatePersonalInfoPayload): Promise<UserProfileData>;
  uploadAvatar(file: File): Promise<{ avatarUrl: string }>;
  sendEmailVerification(): Promise<{ success: boolean; message: string }>;
  changePassword(payload: ChangePasswordPayload): Promise<{ success: boolean; message: string }>;
  toggle2FA(enable: boolean): Promise<{ success: boolean; qrCodeUrl?: string; secret?: string }>;
  getPreferences(): Promise<UserPreferencesData>;
  updatePreferences(preferences: Partial<UserPreferencesData>): Promise<UserPreferencesData>;
  getConnectedAccounts(): Promise<ConnectedAccountItem[]>;
  disconnectAccount(id: string): Promise<ConnectedAccountItem[]>;
  connectAccount(provider: string): Promise<{ redirectUrl?: string; connected: boolean }>;
  getApiKeys(): Promise<ApiKeyItem[]>;
  createApiKey(payload: CreateApiKeyPayload): Promise<CreateApiKeyResult>;
  revokeApiKey(id: string): Promise<ApiKeyItem[]>;
  getUsageHistory(params?: { search?: string; category?: string; page?: number }): Promise<{ items: UsageHistoryItem[]; total: number }>;
  getDownloadHistory(params?: { search?: string; page?: number }): Promise<{ items: DownloadHistoryItem[]; total: number }>;
  deleteDownloadItem(id: string): Promise<boolean>;
  clearDownloadHistory(): Promise<boolean>;
  getActiveSessions(): Promise<ActiveSessionItem[]>;
  revokeSession(sessionId: string): Promise<ActiveSessionItem[]>;
  revokeAllOtherSessions(): Promise<{ success: boolean; revokedCount: number }>;
  getNotificationPreferences(): Promise<NotificationPreferencesData>;
  updateNotificationPreferences(prefs: Partial<NotificationPreferencesData>): Promise<NotificationPreferencesData>;
  getBillingSummary(): Promise<BillingSummaryData>;
  getStorageOverview(): Promise<StorageOverviewData>;
  cleanStorageTempFiles(): Promise<{ freedBytes: number }>;
  deleteAccount(payload: DeleteAccountPayload): Promise<{ success: boolean }>;
}

export interface ProfileLayoutProps {
  children: ReactNode;
  activeTab: ProfileTab;
  onSelectTab: (tab: ProfileTab) => void;
  user: UserProfileData | null;
}

export interface ProfileHeaderProps {
  user: UserProfileData | null;
  storage: StorageOverviewData | null;
  onAvatarUpload?: (file: File) => void;
  onVerifyEmail?: () => void;
  isLoading?: boolean;
}

export interface ProfileOverviewProps {
  user: UserProfileData | null;
  storage: StorageOverviewData | null;
  billing: BillingSummaryData | null;
  sessions: ActiveSessionItem[];
  apiKeys: ApiKeyItem[];
  onNavigateTab: (tab: ProfileTab) => void;
  isLoading?: boolean;
}

export interface PersonalInfoProps {
  user: UserProfileData | null;
  onUpdateProfile: (payload: UpdatePersonalInfoPayload) => Promise<void>;
  onAvatarUpload: (file: File) => Promise<void>;
  onSendVerification: () => Promise<void>;
  isLoading?: boolean;
}

export interface SecuritySettingsProps {
  user: UserProfileData | null;
  onChangePassword: (payload: ChangePasswordPayload) => Promise<void>;
  onToggle2FA: (enable: boolean) => Promise<{ qrCodeUrl?: string; secret?: string }>;
  isLoading?: boolean;
}

export interface PreferencesProps {
  preferences: UserPreferencesData | null;
  onUpdatePreferences: (prefs: Partial<UserPreferencesData>) => Promise<void>;
  isLoading?: boolean;
}

export interface ConnectedAccountsProps {
  accounts: ConnectedAccountItem[];
  onDisconnect: (id: string) => Promise<void>;
  onConnect: (provider: string) => Promise<void>;
  isLoading?: boolean;
}

export interface ApiKeysProps {
  apiKeys: ApiKeyItem[];
  onCreateKey: (payload: CreateApiKeyPayload) => Promise<CreateApiKeyResult>;
  onRevokeKey: (id: string) => Promise<void>;
  isLoading?: boolean;
}

export interface UsageHistoryProps {
  onFetchHistory?: (params?: { search?: string; category?: string; page?: number }) => Promise<{ items: UsageHistoryItem[]; total: number }>;
  isLoading?: boolean;
}

export interface DownloadsProps {
  onFetchDownloads?: (params?: { search?: string; page?: number }) => Promise<{ items: DownloadHistoryItem[]; total: number }>;
  onDeleteDownload?: (id: string) => Promise<void>;
  onClearHistory?: () => Promise<void>;
  isLoading?: boolean;
}

export interface SessionsProps {
  sessions: ActiveSessionItem[];
  onRevokeSession: (id: string) => Promise<void>;
  onRevokeAllOther: () => Promise<void>;
  isLoading?: boolean;
}

export interface NotificationSettingsProps {
  notifications: NotificationPreferencesData | null;
  onUpdateNotifications: (prefs: Partial<NotificationPreferencesData>) => Promise<void>;
  isLoading?: boolean;
}

export interface BillingOverviewProps {
  billing: BillingSummaryData | null;
  onUpgrade?: () => void;
  isLoading?: boolean;
}

export interface StorageOverviewProps {
  storage: StorageOverviewData | null;
  onCleanTempFiles: () => Promise<void>;
  isLoading?: boolean;
}

export interface DeleteAccountDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmDelete: (payload: DeleteAccountPayload) => Promise<void>;
  userEmail?: string;
}
