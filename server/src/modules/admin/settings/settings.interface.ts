/**
 * Admin Settings Management - Interfaces
 * Contracts for Repository, Service, and Controller in Admin Settings module.
 * Phase 9.8 — Admin Settings
 */

import type { Request, Response, NextFunction } from 'express';
import type {
  EnvironmentConfigSafe,
  ExportSettingsFormat,
  FeatureFlagItem,
  FullAdminSettings,
  MaintenanceModeDTO,
  MaintenanceModeSettings,
  SettingsAuditLogEntry,
  SettingsExportResult,
  SettingsImportResult,
  SettingsSection,
  SystemLimitsSettings,
  UpdateSettingsDTO,
} from './settings.types.js';

export interface ISettingsRepository {
  getSettings(): Promise<FullAdminSettings>;
  getSection<T = unknown>(section: SettingsSection): Promise<T>;
  updateSettings(dto: UpdateSettingsDTO): Promise<FullAdminSettings>;
  updateSection<T = unknown>(section: SettingsSection, data: Partial<T>): Promise<T>;
  getFeatureFlags(): Promise<FeatureFlagItem[]>;
  updateFeatureFlag(key: string, updates: Partial<FeatureFlagItem>): Promise<FeatureFlagItem>;
  setMaintenanceMode(dto: MaintenanceModeDTO): Promise<MaintenanceModeSettings>;
  logAudit(entry: Omit<SettingsAuditLogEntry, 'timestamp'>): Promise<void>;
  getAuditHistory(limit?: number): Promise<SettingsAuditLogEntry[]>;
}

export interface ISettingsService {
  getAllSettings(): Promise<{
    settings: FullAdminSettings;
    featureFlags: FeatureFlagItem[];
    systemLimits: SystemLimitsSettings;
  }>;
  getSection(section: SettingsSection): Promise<unknown>;
  updateAllSettings(
    dto: UpdateSettingsDTO,
    adminUser?: { id?: string; email?: string; ip?: string }
  ): Promise<FullAdminSettings>;
  updateSection(
    section: SettingsSection,
    data: unknown,
    adminUser?: { id?: string; email?: string; ip?: string }
  ): Promise<unknown>;
  toggleMaintenanceMode(
    dto: MaintenanceModeDTO,
    adminUser?: { id?: string; email?: string; ip?: string }
  ): Promise<MaintenanceModeSettings>;
  exportSettings(
    format: ExportSettingsFormat,
    adminUser?: { id?: string; email?: string; ip?: string }
  ): Promise<SettingsExportResult>;
  importSettings(
    importPayload: unknown,
    adminUser?: { id?: string; email?: string; ip?: string }
  ): Promise<SettingsImportResult>;
  getFeatureFlags(): Promise<FeatureFlagItem[]>;
  getSystemLimits(): Promise<SystemLimitsSettings>;
  getSafeEnvironmentConfig(): Promise<EnvironmentConfigSafe>;
}

export interface ISettingsController {
  getAllSettings(req: Request, res: Response, next: NextFunction): Promise<void>;
  getSection(req: Request, res: Response, next: NextFunction): Promise<void>;
  updateAllSettings(req: Request, res: Response, next: NextFunction): Promise<void>;
  updateSection(req: Request, res: Response, next: NextFunction): Promise<void>;
  exportSettings(req: Request, res: Response, next: NextFunction): Promise<void>;
  importSettings(req: Request, res: Response, next: NextFunction): Promise<void>;
  toggleMaintenanceMode(req: Request, res: Response, next: NextFunction): Promise<void>;
}
