/**
 * Admin Settings Management - Types
 * Data transfer objects, enums, section definitions, and interface structures for Admin Settings.
 * Phase 9.8 — Admin Settings
 */

export type SettingsSection =
  | 'platform'
  | 'general'
  | 'security'
  | 'authentication'
  | 'passwordPolicy'
  | 'jwt'
  | 'session'
  | 'fileUpload'
  | 'storage'
  | 'pdfTool'
  | 'imageTool'
  | 'ocr'
  | 'ai'
  | 'notification'
  | 'email'
  | 'logging'
  | 'rateLimit'
  | 'maintenance'
  | 'featureFlags'
  | 'backup'
  | 'systemLimits'
  | 'environment';

export interface PlatformSettings {
  siteName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  supportEmail: string;
  contactEmail: string;
  defaultLanguage: string;
  defaultTimezone: string;
  defaultTheme: 'light' | 'dark' | 'system';
}

export interface GeneralSettings {
  allowRegistration: boolean;
  allowGoogleLogin: boolean;
  maxUsersLimit: number;
  termsUrl: string;
  privacyUrl: string;
  copyrightNotice: string;
}

export interface SecuritySettings {
  corsOrigins: string[];
  csrfProtectionEnabled: boolean;
  sslForced: boolean;
  contentSecurityPolicyEnabled: boolean;
  ipBlacklist: string[];
  ipWhitelist: string[];
}

export interface AuthenticationSettings {
  mfaRequired: boolean;
  mfaProviders: string[];
  passwordlessEnabled: boolean;
  googleOAuthEnabled: boolean;
  githubOAuthEnabled: boolean;
  microsoftOAuthEnabled: boolean;
}

export interface PasswordPolicySettings {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSymbols: boolean;
  expirationDays: number;
  preventReuseCount: number;
}

export interface JwtSettings {
  tokenExpiryMinutes: number;
  refreshTokenExpiryDays: number;
  issuer: string;
  audience: string;
}

export interface SessionSettings {
  maxConcurrentSessions: number;
  idleTimeoutMinutes: number;
  rememberMeDays: number;
  secureCookies: boolean;
}

export interface FileUploadSettings {
  maxUploadSize: number;
  allowedFileTypes: string[];
  maxDailyUploads: number;
  virusScanningEnabled: boolean;
  duplicateCheckEnabled: boolean;
}

export interface StorageSettings {
  provider: 'local' | 's3' | 'gcs';
  bucketName: string;
  autoPurgeDays: number;
  compressionEnabled: boolean;
}

export interface PdfToolSettings {
  maxPdfPageCount: number;
  maxPdfSizeBytes: number;
  ocrEnabled: boolean;
  ghostscriptPathConfigured: boolean;
  popplerPathConfigured: boolean;
}

export interface ImageToolSettings {
  maxImageDimensionPx: number;
  allowedFormats: string[];
  lossyCompressionQuality: number;
  sharpEngineEnabled: boolean;
}

export interface OcrSettings {
  enabled: boolean;
  defaultLanguage: string;
  supportedLanguages: string[];
  engine: 'tesseract' | 'cloud_vision';
}

export interface AiSettings {
  enabled: boolean;
  defaultModel: string;
  maxTokensPerRequest: number;
  temperature: number;
  summarizationEnabled: boolean;
  translationEnabled: boolean;
  chatEnabled: boolean;
}

export interface NotificationSettings {
  emailNotificationsEnabled: boolean;
  systemAlertsEnabled: boolean;
  webhookAlertsEnabled: boolean;
  slackAlertsEnabled: boolean;
}

export interface EmailSettings {
  smtpHost: string;
  smtpPort: number;
  smtpSenderEmail: string;
  smtpSenderName: string;
  smtpTlsEnabled: boolean;
}

export interface LoggingSettings {
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  logRetentionDays: number;
  includeAuditLogs: boolean;
  exportEnabled: boolean;
}

export interface RateLimitSettings {
  apiRateLimitPerMinute: number;
  authRateLimitPerMinute: number;
  fileUploadRateLimitPerMinute: number;
  aiRateLimitPerMinute: number;
}

export interface MaintenanceModeSettings {
  enabled: boolean;
  message: string;
  allowedIps: string[];
  allowedRoles: string[];
  scheduledStartTime?: string | null;
  scheduledEndTime?: string | null;
}

export interface FeatureFlagItem {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  targetRoles?: string[];
  percentageRollout?: number;
}

export interface BackupSettings {
  autoBackupEnabled: boolean;
  frequency: 'daily' | 'weekly' | 'monthly';
  retentionCount: number;
  lastBackupTimestamp?: string | null;
  destination: string;
}

export interface SystemLimitsSettings {
  maxMemoryMb: number;
  maxConcurrentJobs: number;
  jobTimeoutSeconds: number;
  maxFileRetentionDays: number;
}

export interface EnvironmentConfigSafe {
  nodeEnv: string;
  serverTime: string;
  uptimeSeconds: number;
  platformOS: string;
  nodeVersion: string;
  memoryUsageMb: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
  };
  databaseStatus: 'connected' | 'disconnected' | 'connecting';
  redisStatus: 'connected' | 'disabled' | 'error';
  activeServices: string[];
}

export interface FullAdminSettings {
  platform: PlatformSettings;
  general: GeneralSettings;
  security: SecuritySettings;
  authentication: AuthenticationSettings;
  passwordPolicy: PasswordPolicySettings;
  jwt: JwtSettings;
  session: SessionSettings;
  fileUpload: FileUploadSettings;
  storage: StorageSettings;
  pdfTool: PdfToolSettings;
  imageTool: ImageToolSettings;
  ocr: OcrSettings;
  ai: AiSettings;
  notification: NotificationSettings;
  email: EmailSettings;
  logging: LoggingSettings;
  rateLimit: RateLimitSettings;
  maintenance: MaintenanceModeSettings;
  featureFlags: FeatureFlagItem[];
  backup: BackupSettings;
  systemLimits: SystemLimitsSettings;
  environment: EnvironmentConfigSafe;
  updatedAt: string;
  version: number;
}

export type UpdateSettingsDTO = Partial<{
  [K in keyof Omit<FullAdminSettings, 'updatedAt' | 'version' | 'environment'>]: Partial<FullAdminSettings[K]>;
}>;

export interface MaintenanceModeDTO {
  enabled: boolean;
  message?: string;
  allowedIps?: string[];
}

export type ExportSettingsFormat = 'json' | 'yaml' | 'zip';

export interface SettingsExportResult {
  exportUrl: string;
  filename: string;
  format: ExportSettingsFormat;
  sizeBytes: number;
  createdAt: string;
  checksum: string;
  settings: FullAdminSettings;
}

export interface SettingsImportResult {
  success: boolean;
  importedSections: string[];
  overwrittenKeys: number;
  skippedKeys: number;
  errors?: string[];
  currentSettings: FullAdminSettings;
}

export interface SettingsAuditLogEntry {
  id?: string;
  adminId?: string;
  adminEmail?: string;
  section: string;
  action: string;
  details?: Record<string, unknown>;
  ip?: string;
  timestamp: Date;
}
