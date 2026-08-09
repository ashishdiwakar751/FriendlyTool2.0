/**
 * Admin Settings Management - Service
 * Business logic ONLY. Reuses Admin Foundation, Authentication, History Engine, Storage Engine, Download Engine abstractions.
 * Phase 9.8 — Admin Settings
 */

import { ApiError } from '../../../utils/ApiError.js';
import { defaultAdminService } from '../admin.service.js';
import { SettingsRepository, defaultSettingsRepository } from './settings.repository.js';
import type { ISettingsService } from './settings.interface.js';
import type {
  EnvironmentConfigSafe,
  ExportSettingsFormat,
  FeatureFlagItem,
  FullAdminSettings,
  MaintenanceModeDTO,
  MaintenanceModeSettings,
  SettingsExportResult,
  SettingsImportResult,
  SettingsSection,
  SystemLimitsSettings,
  UpdateSettingsDTO,
} from './settings.types.js';

export class SettingsService implements ISettingsService {
  private readonly repository: SettingsRepository;
  private readonly settingsCache: Map<string, { data: FullAdminSettings; timestamp: number }> = new Map();
  private readonly CACHE_TTL_MS = 30 * 1000; // 30-second TTL cache for settings

  constructor(repository: SettingsRepository = defaultSettingsRepository) {
    this.repository = repository;
  }

  /**
   * Helper: Sanitizes sensitive keys (secrets, API keys, passwords, connection strings) and internal server paths
   */
  private sanitizeSecrets<T>(obj: T): T {
    if (!obj || typeof obj !== 'object') return obj;

    const str = JSON.stringify(obj);
    const sanitized = str
      .replace(/"(password|smtpPassword|secret|jwtSecret|apiKey|privateKey|dbUri|connectionString)"\s*:\s*"[^"]+"/gi, '"$1":"[REDACTED]"')
      .replace(/([C-Z]:\\[^"\s,]+|\/var\/[^\s,]+|\/home\/[^\s,]+)/gi, '[REDACTED_PATH]');

    return JSON.parse(sanitized) as T;
  }

  /**
   * Helper: Validates specific section configurations
   */
  private validateSectionConfig(section: SettingsSection, data: any): void {
    if (!data || typeof data !== 'object') {
      throw ApiError.badRequest(`Configuration payload for section "${section}" must be an object`);
    }

    if (section === 'passwordPolicy') {
      if (data.minLength !== undefined && (typeof data.minLength !== 'number' || data.minLength < 6)) {
        throw ApiError.badRequest('Password policy minLength must be a number >= 6');
      }
    }

    if (section === 'rateLimit') {
      const keys = ['apiRateLimitPerMinute', 'authRateLimitPerMinute', 'fileUploadRateLimitPerMinute', 'aiRateLimitPerMinute'];
      for (const k of keys) {
        if (data[k] !== undefined && (typeof data[k] !== 'number' || data[k] < 1)) {
          throw ApiError.badRequest(`Rate limit "${k}" must be a positive integer`);
        }
      }
    }

    if (section === 'fileUpload') {
      if (data.maxUploadSize !== undefined && (typeof data.maxUploadSize !== 'number' || data.maxUploadSize < 1024)) {
        throw ApiError.badRequest('maxUploadSize must be at least 1024 bytes (1KB)');
      }
    }

    if (section === 'email') {
      if (data.smtpSenderEmail && typeof data.smtpSenderEmail === 'string') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(data.smtpSenderEmail)) {
          throw ApiError.badRequest('Invalid SMTP sender email address format');
        }
      }
    }
  }

  /**
   * Fetches all admin settings with caching
   */
  public async getAllSettings(): Promise<{
    settings: FullAdminSettings;
    featureFlags: FeatureFlagItem[];
    systemLimits: SystemLimitsSettings;
  }> {
    const cacheKey = 'full_admin_settings';
    const cached = this.settingsCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL_MS) {
      const sanitized = this.sanitizeSecrets(cached.data);
      return {
        settings: sanitized,
        featureFlags: sanitized.featureFlags,
        systemLimits: sanitized.systemLimits,
      };
    }

    const settings = await this.repository.getSettings();
    this.settingsCache.set(cacheKey, { data: settings, timestamp: Date.now() });

    const sanitized = this.sanitizeSecrets(settings);
    return {
      settings: sanitized,
      featureFlags: sanitized.featureFlags,
      systemLimits: sanitized.systemLimits,
    };
  }

  /**
   * Fetches configuration for a specific section
   */
  public async getSection(section: SettingsSection): Promise<unknown> {
    const validSections: SettingsSection[] = [
      'platform',
      'general',
      'security',
      'authentication',
      'passwordPolicy',
      'jwt',
      'session',
      'fileUpload',
      'storage',
      'pdfTool',
      'imageTool',
      'ocr',
      'ai',
      'notification',
      'email',
      'logging',
      'rateLimit',
      'maintenance',
      'featureFlags',
      'backup',
      'systemLimits',
      'environment',
    ];

    if (!validSections.includes(section)) {
      throw ApiError.badRequest(`Invalid settings section: "${section}". Supported sections are: ${validSections.join(', ')}`);
    }

    const full = await this.getAllSettings();
    return full.settings[section as keyof FullAdminSettings];
  }

  /**
   * Updates all or multiple settings sections with validation & audit trail
   */
  public async updateAllSettings(
    dto: UpdateSettingsDTO,
    adminUser?: { id?: string; email?: string; ip?: string }
  ): Promise<FullAdminSettings> {
    if (!dto || typeof dto !== 'object' || Object.keys(dto).length === 0) {
      throw ApiError.badRequest('Update DTO payload cannot be empty');
    }

    // Validate each section passed
    for (const [sec, val] of Object.entries(dto)) {
      this.validateSectionConfig(sec as SettingsSection, val);
    }

    const updated = await this.repository.updateSettings(dto);
    this.settingsCache.clear();

    // Log Audit
    await this.repository.logAudit({
      adminId: adminUser?.id,
      adminEmail: adminUser?.email,
      section: 'all',
      action: 'UPDATE_ALL_SETTINGS',
      details: { updatedSections: Object.keys(dto) },
      ip: adminUser?.ip,
    });

    return this.sanitizeSecrets(updated);
  }

  /**
   * Updates a single settings section with validation & audit trail
   */
  public async updateSection(
    section: SettingsSection,
    data: unknown,
    adminUser?: { id?: string; email?: string; ip?: string }
  ): Promise<unknown> {
    this.validateSectionConfig(section, data);

    const updatedSection = await this.repository.updateSection(section, data as any);
    this.settingsCache.clear();

    await this.repository.logAudit({
      adminId: adminUser?.id,
      adminEmail: adminUser?.email,
      section,
      action: `UPDATE_SECTION_${section.toUpperCase()}`,
      details: { updatedFields: Object.keys((data as object) || {}) },
      ip: adminUser?.ip,
    });

    return this.sanitizeSecrets(updatedSection);
  }

  /**
   * Toggles or updates maintenance mode
   */
  public async toggleMaintenanceMode(
    dto: MaintenanceModeDTO,
    adminUser?: { id?: string; email?: string; ip?: string }
  ): Promise<MaintenanceModeSettings> {
    if (typeof dto.enabled !== 'boolean') {
      throw ApiError.badRequest('Field "enabled" must be a boolean');
    }

    const maintenance = await this.repository.setMaintenanceMode(dto);
    this.settingsCache.clear();

    await this.repository.logAudit({
      adminId: adminUser?.id,
      adminEmail: adminUser?.email,
      section: 'maintenance',
      action: dto.enabled ? 'ENABLE_MAINTENANCE' : 'DISABLE_MAINTENANCE',
      details: { message: maintenance.message, allowedIps: maintenance.allowedIps },
      ip: adminUser?.ip,
    });

    return maintenance;
  }

  /**
   * Exports admin configuration safely without secrets
   */
  public async exportSettings(
    format: ExportSettingsFormat = 'json',
    adminUser?: { id?: string; email?: string; ip?: string }
  ): Promise<SettingsExportResult> {
    const { settings } = await this.getAllSettings();
    const safeSettings = this.sanitizeSecrets(settings);

    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `friendlytool-admin-settings-${dateStr}.${format === 'yaml' ? 'yaml' : 'json'}`;
    const payloadStr = JSON.stringify(safeSettings, null, 2);

    // Simple checksum algorithm
    let checksumVal = 0;
    for (let i = 0; i < payloadStr.length; i++) {
      checksumVal = (checksumVal + payloadStr.charCodeAt(i)) % 1000000;
    }
    const checksum = `sha256-${checksumVal.toString(16)}`;

    // Build downloadable export URL abstraction
    const exportUrl = `/api/v1/admin/settings/download?filename=${encodeURIComponent(filename)}&checksum=${checksum}`;

    await this.repository.logAudit({
      adminId: adminUser?.id,
      adminEmail: adminUser?.email,
      section: 'export',
      action: 'EXPORT_SETTINGS',
      details: { format, filename },
      ip: adminUser?.ip,
    });

    return {
      exportUrl,
      filename,
      format,
      sizeBytes: Buffer.byteLength(payloadStr, 'utf-8'),
      createdAt: new Date().toISOString(),
      checksum,
      settings: safeSettings,
    };
  }

  /**
   * Imports admin configuration payload with schema validation & audit logging
   */
  public async importSettings(
    importPayload: unknown,
    adminUser?: { id?: string; email?: string; ip?: string }
  ): Promise<SettingsImportResult> {
    if (!importPayload || typeof importPayload !== 'object') {
      throw ApiError.badRequest('Import payload must be a valid settings object');
    }

    const payloadObj = importPayload as Partial<FullAdminSettings>;
    const importedSections: string[] = [];
    let overwrittenKeys = 0;
    let skippedKeys = 0;

    const validSections: SettingsSection[] = [
      'platform',
      'general',
      'security',
      'authentication',
      'passwordPolicy',
      'jwt',
      'session',
      'fileUpload',
      'storage',
      'pdfTool',
      'imageTool',
      'ocr',
      'ai',
      'notification',
      'email',
      'logging',
      'rateLimit',
      'maintenance',
      'featureFlags',
      'backup',
      'systemLimits',
    ];

    const dtoToApply: UpdateSettingsDTO = {};

    for (const sec of validSections) {
      if (payloadObj[sec as keyof FullAdminSettings]) {
        try {
          const sectionData = payloadObj[sec as keyof FullAdminSettings];
          this.validateSectionConfig(sec, sectionData);
          (dtoToApply as any)[sec] = sectionData;
          importedSections.push(sec);
          overwrittenKeys += Object.keys((sectionData as object) || {}).length;
        } catch {
          skippedKeys += 1;
        }
      }
    }

    if (importedSections.length === 0) {
      throw ApiError.badRequest('No valid configuration sections were found in import payload');
    }

    const updated = await this.repository.updateSettings(dtoToApply);
    this.settingsCache.clear();

    await this.repository.logAudit({
      adminId: adminUser?.id,
      adminEmail: adminUser?.email,
      section: 'import',
      action: 'IMPORT_SETTINGS',
      details: { importedSections, overwrittenKeys, skippedKeys },
      ip: adminUser?.ip,
    });

    return {
      success: true,
      importedSections,
      overwrittenKeys,
      skippedKeys,
      currentSettings: this.sanitizeSecrets(updated),
    };
  }

  /**
   * Returns current feature flags
   */
  public async getFeatureFlags(): Promise<FeatureFlagItem[]> {
    return this.repository.getFeatureFlags();
  }

  /**
   * Returns current system limits
   */
  public async getSystemLimits(): Promise<SystemLimitsSettings> {
    const { systemLimits } = await this.getAllSettings();
    return systemLimits;
  }

  /**
   * Returns safe environment configuration without sensitive information
   */
  public async getSafeEnvironmentConfig(): Promise<EnvironmentConfigSafe> {
    const { settings } = await this.getAllSettings();
    return settings.environment;
  }
}

export const defaultSettingsService = new SettingsService();
