/**
 * Admin Panel UI - Types & Data Models
 * Phase 10.8 — Admin Panel UI
 */

export type AdminRole =
  | 'super_admin'
  | 'admin'
  | 'moderator'
  | 'analyst'
  | 'support'
  | 'auditor';

export type PermissionAction =
  | 'create'
  | 'read'
  | 'update'
  | 'delete'
  | 'manage'
  | 'export'
  | 'execute';

export type ResourceName =
  | 'dashboard'
  | 'users'
  | 'tools'
  | 'files'
  | 'logs'
  | 'feedback'
  | 'settings'
  | 'monitoring';

export type AdminPermission = `${ResourceName}:${PermissionAction}` | 'admin:all';

export type UserStatus = 'active' | 'suspended' | 'unverified' | 'banned';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: UserStatus;
  avatarUrl?: string;
  createdAt: string;
  lastLoginAt?: string;
  permissions?: AdminPermission[];
  storageUsedMB: number;
  toolsUsedCount: number;
  is2FAEnabled: boolean;
}

export interface UserFilterOptions {
  search?: string;
  role?: AdminRole | 'all';
  status?: UserStatus | 'all';
  sortBy?: 'name' | 'email' | 'createdAt' | 'lastLoginAt' | 'storageUsedMB';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  role: AdminRole;
  password?: string;
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  role?: AdminRole;
  status?: UserStatus;
  is2FAEnabled?: boolean;
}

export interface UserRoleUpdatePayload {
  userId: string;
  role: AdminRole;
  customPermissions?: AdminPermission[];
}

// ==========================================
// System Health & Metrics Types
// ==========================================

export type ServiceHealthStatus = 'operational' | 'degraded' | 'outage' | 'maintenance';

export interface ServiceStatusItem {
  id: string;
  name: string;
  category: 'database' | 'storage' | 'ai' | 'api' | 'queue' | 'cache';
  status: ServiceHealthStatus;
  latencyMs: number;
  uptimePercentage: number;
  lastChecked: string;
  details?: string;
}

export interface SystemStatusSummary {
  overallHealth: 'healthy' | 'degraded' | 'critical';
  activeIncidentCount: number;
  services: ServiceStatusItem[];
  cpuUsagePercent: number;
  memoryUsagePercent: number;
  diskUsagePercent: number;
  activeWorkers: number;
}

// ==========================================
// Analytics Metrics
// ==========================================

export interface MetricCardData {
  title: string;
  value: string | number;
  changePercent: number;
  trend: 'up' | 'down' | 'neutral';
  timeframe: string;
  iconName: string;
  color: string;
  description?: string;
}

export interface ToolUsageMetric {
  toolId: string;
  name: string;
  category: 'pdf' | 'image' | 'ai' | 'ocr' | 'summarization' | 'translation';
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  avgDurationMs: number;
  uniqueUsers: number;
  dataProcessedMB: number;
}

export interface StorageUsageMetric {
  date: string;
  totalStorageGB: number;
  pdfStorageGB: number;
  imageStorageGB: number;
  tempStorageGB: number;
}

export interface UserGrowthMetric {
  date: string;
  totalUsers: number;
  newUsers: number;
  activeUsers: number;
}

export interface ProcessingJobMetric {
  timestamp: string;
  queuedJobs: number;
  processingJobs: number;
  completedJobs: number;
  failedJobs: number;
}

export interface AiUsageMetric {
  providerId: 'gemini' | 'openai' | 'anthropic' | 'ollama';
  modelName: string;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  requestCount: number;
  costUSD: number;
}

export interface OcrUsageMetric {
  engine: 'tesseract' | 'google_vision' | 'aws_textract' | 'doc_ai';
  pagesProcessed: number;
  avgAccuracyScore: number;
  avgTimePerPageMs: number;
}

export interface AdminDashboardSummary {
  totalUsers: number;
  activeUsers24h: number;
  storageUsedGB: number;
  totalExecutions24h: number;
  aiTokens24h: number;
  ocrPages24h: number;
  recentActivity: AdminAuditLog[];
  topTools: ToolUsageMetric[];
  systemHealth: SystemStatusSummary;
}

// ==========================================
// Audit Logs
// ==========================================

export type LogSeverity = 'info' | 'warn' | 'error' | 'security';

export interface AdminAuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorEmail: string;
  actorRole: AdminRole;
  action: string;
  resource: ResourceName;
  severity: LogSeverity;
  ipAddress: string;
  userAgent: string;
  details?: Record<string, unknown>;
}

export interface LogFilterOptions {
  search?: string;
  severity?: LogSeverity | 'all';
  resource?: ResourceName | 'all';
  actorEmail?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

// ==========================================
// Feedback Moderation
// ==========================================

export type FeedbackStatus = 'pending' | 'reviewed' | 'resolved' | 'archived';
export type FeedbackCategory = 'bug' | 'feature' | 'ui' | 'performance' | 'general';

export interface FeedbackItem {
  id: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  rating: number;
  category: FeedbackCategory;
  message: string;
  status: FeedbackStatus;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FeedbackFilterOptions {
  search?: string;
  status?: FeedbackStatus | 'all';
  category?: FeedbackCategory | 'all';
  rating?: number | 'all';
  page?: number;
  pageSize?: number;
}

export interface UpdateFeedbackStatusPayload {
  status: FeedbackStatus;
  adminNotes?: string;
}

// ==========================================
// System Settings & Feature Flags
// ==========================================

export interface FeatureFlag {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  category: 'core' | 'ai' | 'pdf' | 'image' | 'admin';
}

export interface MaintenanceModeConfig {
  enabled: boolean;
  message: string;
  allowedIPs: string[];
  estimatedEndTime?: string;
}

export interface SecuritySettingsConfig {
  maxLoginAttempts: number;
  sessionTimeoutMinutes: number;
  require2FAForAdmins: boolean;
  allowedCorsOrigins: string[];
  rateLimitRequestsPerMin: number;
}

export interface EmailSettingsConfig {
  smtpHost: string;
  smtpPort: number;
  senderEmail: string;
  senderName: string;
  enableAlertEmails: boolean;
}

export interface SystemSettings {
  appName: string;
  supportEmail: string;
  maxFileUploadSizeMB: number;
  defaultStorageProvider: 'local' | 'gcs' | 's3' | 'cloudinary';
  maintenance: MaintenanceModeConfig;
  security: SecuritySettingsConfig;
  email: EmailSettingsConfig;
  featureFlags: FeatureFlag[];
}

// ==========================================
// Export Options
// ==========================================

export type ExportFormat = 'csv' | 'excel' | 'pdf' | 'json';

export interface ExportOptions {
  fileName: string;
  format: ExportFormat;
  selectedColumns?: string[];
  dateRange?: {
    start: string;
    end: string;
  };
  includeMetadata?: boolean;
}
