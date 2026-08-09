/**
 * Admin Settings Management - Repository
 * Database queries ONLY. Reads and writes Settings, FeatureFlags, Configuration, Audit/History collections.
 * Phase 9.8 — Admin Settings
 */

import mongoose from 'mongoose';
import { Settings, ActivityLog } from '../../../models/index.js';
import type { ISettingsRepository } from './settings.interface.js';
import type {
  EnvironmentConfigSafe,
  FeatureFlagItem,
  FullAdminSettings,
  MaintenanceModeDTO,
  MaintenanceModeSettings,
  SettingsAuditLogEntry,
  SettingsSection,
  UpdateSettingsDTO,
} from './settings.types.js';

export class SettingsRepository implements ISettingsRepository {
  /**
   * Helper to build safe environment config without exposing sensitive data
   */
  private buildSafeEnvironment(): EnvironmentConfigSafe {
    const mem = process.memoryUsage();
    const dbState = mongoose.connection.readyState;
    const dbStatus = dbState === 1 ? 'connected' : dbState === 2 ? 'connecting' : 'disconnected';

    return {
      nodeEnv: process.env.NODE_ENV || 'development',
      serverTime: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      platformOS: process.platform,
      nodeVersion: process.version,
      memoryUsageMb: {
        rss: Math.round(mem.rss / 1024 / 1024),
        heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
        heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
      },
      databaseStatus: dbStatus,
      redisStatus: process.env.REDIS_URL ? 'connected' : 'disabled',
      activeServices: [
        'AuthenticationEngine',
        'StorageEngine',
        'DownloadEngine',
        'ExecutionEngine',
        'PdfModule',
        'ImageModule',
        'AiModule',
      ],
    };
  }

  /**
   * Default settings fallback object
   */
  private getDefaultSettings(): FullAdminSettings {
    return {
      platform: {
        siteName: 'FriendlyTool',
        tagline: 'All-in-One Document & Image Processing Platform',
        logoUrl: '/assets/logo.svg',
        faviconUrl: '/favicon.ico',
        supportEmail: 'support@friendlytool.com',
        contactEmail: 'contact@friendlytool.com',
        defaultLanguage: 'en',
        defaultTimezone: 'UTC',
        defaultTheme: 'system',
      },
      general: {
        allowRegistration: true,
        allowGoogleLogin: true,
        maxUsersLimit: 100000,
        termsUrl: '/terms',
        privacyUrl: '/privacy',
        copyrightNotice: '© 2026 FriendlyTool. All rights reserved.',
      },
      security: {
        corsOrigins: ['http://localhost:3000', 'https://friendlytool.com'],
        csrfProtectionEnabled: true,
        sslForced: true,
        contentSecurityPolicyEnabled: true,
        ipBlacklist: [],
        ipWhitelist: [],
      },
      authentication: {
        mfaRequired: false,
        mfaProviders: ['totp'],
        passwordlessEnabled: false,
        googleOAuthEnabled: true,
        githubOAuthEnabled: false,
        microsoftOAuthEnabled: false,
      },
      passwordPolicy: {
        minLength: 8,
        requireUppercase: true,
        requireLowercase: true,
        requireNumbers: true,
        requireSymbols: false,
        expirationDays: 90,
        preventReuseCount: 3,
      },
      jwt: {
        tokenExpiryMinutes: 60,
        refreshTokenExpiryDays: 30,
        issuer: 'friendlytool-auth',
        audience: 'friendlytool-app',
      },
      session: {
        maxConcurrentSessions: 5,
        idleTimeoutMinutes: 30,
        rememberMeDays: 14,
        secureCookies: true,
      },
      fileUpload: {
        maxUploadSize: 52428800, // 50MB
        allowedFileTypes: ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain'],
        maxDailyUploads: 100,
        virusScanningEnabled: true,
        duplicateCheckEnabled: true,
      },
      storage: {
        provider: 'local',
        bucketName: 'uploads-bucket',
        autoPurgeDays: 30,
        compressionEnabled: true,
      },
      pdfTool: {
        maxPdfPageCount: 500,
        maxPdfSizeBytes: 52428800,
        ocrEnabled: true,
        ghostscriptPathConfigured: true,
        popplerPathConfigured: true,
      },
      imageTool: {
        maxImageDimensionPx: 4096,
        allowedFormats: ['png', 'jpg', 'webp', 'gif'],
        lossyCompressionQuality: 80,
        sharpEngineEnabled: true,
      },
      ocr: {
        enabled: true,
        defaultLanguage: 'eng',
        supportedLanguages: ['eng', 'spa', 'fra', 'deu'],
        engine: 'tesseract',
      },
      ai: {
        enabled: true,
        defaultModel: 'gemini-1.5-flash',
        maxTokensPerRequest: 4096,
        temperature: 0.7,
        summarizationEnabled: true,
        translationEnabled: true,
        chatEnabled: true,
      },
      notification: {
        emailNotificationsEnabled: true,
        systemAlertsEnabled: true,
        webhookAlertsEnabled: false,
        slackAlertsEnabled: false,
      },
      email: {
        smtpHost: 'smtp.sendgrid.net',
        smtpPort: 587,
        smtpSenderEmail: 'noreply@friendlytool.com',
        smtpSenderName: 'FriendlyTool System',
        smtpTlsEnabled: true,
      },
      logging: {
        logLevel: 'info',
        logRetentionDays: 30,
        includeAuditLogs: true,
        exportEnabled: true,
      },
      rateLimit: {
        apiRateLimitPerMinute: 120,
        authRateLimitPerMinute: 20,
        fileUploadRateLimitPerMinute: 30,
        aiRateLimitPerMinute: 15,
      },
      maintenance: {
        enabled: false,
        message: 'System undergoing scheduled maintenance. Please check back soon.',
        allowedIps: [],
        allowedRoles: ['admin', 'superadmin'],
        scheduledStartTime: null,
        scheduledEndTime: null,
      },
      featureFlags: [
        {
          key: 'ai_summarization',
          name: 'AI Summarization Engine',
          description: 'Enable document summarization tool',
          enabled: true,
          targetRoles: ['user', 'admin'],
          percentageRollout: 100,
        },
        {
          key: 'ocr_extraction',
          name: 'OCR Text Extraction',
          description: 'Enable OCR processing for images and PDFs',
          enabled: true,
          targetRoles: ['user', 'admin'],
          percentageRollout: 100,
        },
        {
          key: 'dark_mode',
          name: 'Dark Mode UI',
          description: 'Allow toggling UI themes',
          enabled: true,
          targetRoles: ['user', 'admin'],
          percentageRollout: 100,
        },
      ],
      backup: {
        autoBackupEnabled: true,
        frequency: 'daily',
        retentionCount: 7,
        lastBackupTimestamp: new Date().toISOString(),
        destination: 'local_storage',
      },
      systemLimits: {
        maxMemoryMb: 2048,
        maxConcurrentJobs: 10,
        jobTimeoutSeconds: 300,
        maxFileRetentionDays: 30,
      },
      environment: this.buildSafeEnvironment(),
      updatedAt: new Date().toISOString(),
      version: 1,
    };
  }

  /**
   * Reads full admin settings from DB or returns safe defaults
   */
  public async getSettings(): Promise<FullAdminSettings> {
    const doc = await Settings.findOne({ isDeleted: { $ne: true } }).lean();
    const defaults = this.getDefaultSettings();

    if (!doc) {
      return defaults;
    }

    return {
      ...defaults,
      platform: { ...defaults.platform, ...((doc as any).platform || {}) },
      general: {
        ...defaults.general,
        siteName: doc.siteName || defaults.platform.siteName,
        allowRegistration: doc.allowRegistration ?? defaults.general.allowRegistration,
        allowGoogleLogin: doc.allowGoogleLogin ?? defaults.general.allowGoogleLogin,
        ...((doc as any).general || {}),
      },
      security: { ...defaults.security, ...((doc as any).security || {}) },
      authentication: { ...defaults.authentication, ...((doc as any).authentication || {}) },
      passwordPolicy: { ...defaults.passwordPolicy, ...((doc as any).passwordPolicy || {}) },
      jwt: { ...defaults.jwt, ...((doc as any).jwt || {}) },
      session: { ...defaults.session, ...((doc as any).session || {}) },
      fileUpload: {
        ...defaults.fileUpload,
        maxUploadSize: doc.maxUploadSize || defaults.fileUpload.maxUploadSize,
        allowedFileTypes: doc.allowedFileTypes || defaults.fileUpload.allowedFileTypes,
        maxDailyUploads: doc.maxDailyUploads || defaults.fileUpload.maxDailyUploads,
        ...((doc as any).fileUpload || {}),
      },
      storage: { ...defaults.storage, ...((doc as any).storage || {}) },
      pdfTool: { ...defaults.pdfTool, ...((doc as any).pdfTool || {}) },
      imageTool: { ...defaults.imageTool, ...((doc as any).imageTool || {}) },
      ocr: { ...defaults.ocr, ...((doc as any).ocr || {}) },
      ai: { ...defaults.ai, ...((doc as any).ai || {}) },
      notification: { ...defaults.notification, ...((doc as any).notification || {}) },
      email: { ...defaults.email, ...((doc as any).email || {}) },
      logging: { ...defaults.logging, ...((doc as any).logging || {}) },
      rateLimit: { ...defaults.rateLimit, ...((doc as any).rateLimit || {}) },
      maintenance: {
        ...defaults.maintenance,
        enabled: doc.maintenanceMode ?? defaults.maintenance.enabled,
        message: doc.maintenanceMessage || defaults.maintenance.message,
        ...((doc as any).maintenance || {}),
      },
      featureFlags: (doc as any).featureFlags || defaults.featureFlags,
      backup: { ...defaults.backup, ...((doc as any).backup || {}) },
      systemLimits: { ...defaults.systemLimits, ...((doc as any).systemLimits || {}) },
      environment: this.buildSafeEnvironment(),
      updatedAt: (doc as any).updatedAt ? new Date((doc as any).updatedAt).toISOString() : defaults.updatedAt,
      version: ((doc as any).version || 1) + 1,
    };
  }

  /**
   * Reads a single section from DB
   */
  public async getSection<T = unknown>(section: SettingsSection): Promise<T> {
    const full = await this.getSettings();
    return (full[section as keyof FullAdminSettings] as unknown as T) || ({} as T);
  }

  /**
   * Updates full settings or multiple sections in DB
   */
  public async updateSettings(dto: UpdateSettingsDTO): Promise<FullAdminSettings> {
    const current = await this.getSettings();
    const updated: FullAdminSettings = {
      ...current,
      ...dto,
      platform: { ...current.platform, ...(dto.platform || {}) },
      general: { ...current.general, ...(dto.general || {}) },
      security: { ...current.security, ...(dto.security || {}) },
      authentication: { ...current.authentication, ...(dto.authentication || {}) },
      passwordPolicy: { ...current.passwordPolicy, ...(dto.passwordPolicy || {}) },
      jwt: { ...current.jwt, ...(dto.jwt || {}) },
      session: { ...current.session, ...(dto.session || {}) },
      fileUpload: { ...current.fileUpload, ...(dto.fileUpload || {}) },
      storage: { ...current.storage, ...(dto.storage || {}) },
      pdfTool: { ...current.pdfTool, ...(dto.pdfTool || {}) },
      imageTool: { ...current.imageTool, ...(dto.imageTool || {}) },
      ocr: { ...current.ocr, ...(dto.ocr || {}) },
      ai: { ...current.ai, ...(dto.ai || {}) },
      notification: { ...current.notification, ...(dto.notification || {}) },
      email: { ...current.email, ...(dto.email || {}) },
      logging: { ...current.logging, ...(dto.logging || {}) },
      rateLimit: { ...current.rateLimit, ...(dto.rateLimit || {}) },
      maintenance: { ...current.maintenance, ...(dto.maintenance || {}) },
      featureFlags: dto.featureFlags || current.featureFlags,
      backup: { ...current.backup, ...(dto.backup || {}) },
      systemLimits: { ...current.systemLimits, ...(dto.systemLimits || {}) },
      updatedAt: new Date().toISOString(),
      version: current.version + 1,
    };

    // Upsert into Settings collection
    await Settings.findOneAndUpdate(
      { isDeleted: { $ne: true } },
      {
        $set: {
          siteName: updated.platform.siteName,
          maintenanceMode: updated.maintenance.enabled,
          maintenanceMessage: updated.maintenance.message,
          maxUploadSize: updated.fileUpload.maxUploadSize,
          allowedFileTypes: updated.fileUpload.allowedFileTypes,
          contactEmail: updated.platform.contactEmail,
          supportEmail: updated.platform.supportEmail,
          defaultTimezone: updated.platform.defaultTimezone,
          defaultLanguage: updated.platform.defaultLanguage,
          defaultTheme: updated.platform.defaultTheme,
          maxDailyUploads: updated.fileUpload.maxDailyUploads,
          allowRegistration: updated.general.allowRegistration,
          allowGoogleLogin: updated.general.allowGoogleLogin,
          platform: updated.platform,
          general: updated.general,
          security: updated.security,
          authentication: updated.authentication,
          passwordPolicy: updated.passwordPolicy,
          jwt: updated.jwt,
          session: updated.session,
          fileUpload: updated.fileUpload,
          storage: updated.storage,
          pdfTool: updated.pdfTool,
          imageTool: updated.imageTool,
          ocr: updated.ocr,
          ai: updated.ai,
          notification: updated.notification,
          email: updated.email,
          logging: updated.logging,
          rateLimit: updated.rateLimit,
          maintenance: updated.maintenance,
          featureFlags: updated.featureFlags,
          backup: updated.backup,
          systemLimits: updated.systemLimits,
          version: updated.version,
        },
      },
      { upsert: true, new: true }
    );

    return updated;
  }

  /**
   * Updates a specific settings section in DB
   */
  public async updateSection<T = unknown>(section: SettingsSection, data: Partial<T>): Promise<T> {
    const currentSection = await this.getSection<Record<string, unknown>>(section);
    const updatedSection = { ...currentSection, ...data };

    await this.updateSettings({
      [section]: updatedSection,
    } as UpdateSettingsDTO);

    return updatedSection as unknown as T;
  }

  /**
   * Fetches current feature flags
   */
  public async getFeatureFlags(): Promise<FeatureFlagItem[]> {
    const full = await this.getSettings();
    return full.featureFlags;
  }

  /**
   * Updates a feature flag by key
   */
  public async updateFeatureFlag(key: string, updates: Partial<FeatureFlagItem>): Promise<FeatureFlagItem> {
    const flags = await this.getFeatureFlags();
    const index = flags.findIndex((f) => f.key === key);

    if (index === -1) {
      const newFlag: FeatureFlagItem = {
        key,
        name: updates.name || key,
        description: updates.description || '',
        enabled: updates.enabled ?? false,
        targetRoles: updates.targetRoles || ['admin'],
        percentageRollout: updates.percentageRollout ?? 100,
      };
      flags.push(newFlag);
      await this.updateSettings({ featureFlags: flags });
      return newFlag;
    }

    flags[index] = { ...flags[index], ...updates };
    await this.updateSettings({ featureFlags: flags });
    return flags[index];
  }

  /**
   * Toggles or updates maintenance mode
   */
  public async setMaintenanceMode(dto: MaintenanceModeDTO): Promise<MaintenanceModeSettings> {
    const current = await this.getSection<MaintenanceModeSettings>('maintenance');
    const updated: MaintenanceModeSettings = {
      ...current,
      enabled: dto.enabled,
      message: dto.message !== undefined ? dto.message : current.message,
      allowedIps: dto.allowedIps !== undefined ? dto.allowedIps : current.allowedIps,
    };

    await this.updateSection('maintenance', updated);
    return updated;
  }

  /**
   * Records audit log in ActivityLog collection
   */
  public async logAudit(entry: Omit<SettingsAuditLogEntry, 'timestamp'>): Promise<void> {
    try {
      await ActivityLog.create({
        userId: entry.adminId ? (mongoose.Types.ObjectId.isValid(entry.adminId) ? entry.adminId : null) : null,
        action: `ADMIN_SETTINGS_${entry.action.toUpperCase()}`,
        ip: entry.ip || '127.0.0.1',
        status: 'success',
        details: {
          section: entry.section,
          adminEmail: entry.adminEmail,
          ...entry.details,
        },
      });
    } catch {
      // Ignore logging failures to prevent blocking core operations
    }
  }

  /**
   * Returns recent settings audit history
   */
  public async getAuditHistory(limit = 20): Promise<SettingsAuditLogEntry[]> {
    const logs = await ActivityLog.find({ action: { $regex: /^ADMIN_SETTINGS_/ } })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return logs.map((l) => ({
      id: l._id.toString(),
      adminId: l.userId ? l.userId.toString() : undefined,
      adminEmail: (l.details as any)?.adminEmail,
      section: (l.details as any)?.section || 'general',
      action: l.action.replace('ADMIN_SETTINGS_', ''),
      details: l.details as Record<string, unknown>,
      ip: l.ip,
      timestamp: l.createdAt,
    }));
  }
}

export const defaultSettingsRepository = new SettingsRepository();
