/**
 * Admin Settings Management - Controller
 * Express controller for handling Admin Settings endpoints:
 * - GET /api/v1/admin/settings
 * - GET /api/v1/admin/settings/:section
 * - PATCH /api/v1/admin/settings
 * - PATCH /api/v1/admin/settings/:section
 * - POST /api/v1/admin/settings/export
 * - POST /api/v1/admin/settings/import
 * - POST /api/v1/admin/settings/maintenance
 * Phase 9.8 — Admin Settings
 */

import type { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { SettingsService, defaultSettingsService } from './settings.service.js';
import type { ISettingsController } from './settings.interface.js';
import type { ExportSettingsFormat, MaintenanceModeDTO, SettingsSection, UpdateSettingsDTO } from './settings.types.js';

export class SettingsController implements ISettingsController {
  private readonly service: SettingsService;

  constructor(service: SettingsService = defaultSettingsService) {
    this.service = service;
  }

  /**
   * Helper: Extracts admin context from Express Request object
   */
  private getAdminContext(req: Request): { id?: string; email?: string; ip?: string } {
    const user = (req as any).user;
    return {
      id: user?.id || user?._id?.toString(),
      email: user?.email,
      ip: req.ip || (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress,
    };
  }

  /**
   * GET /api/v1/admin/settings
   * Returns current admin settings, feature flags, and system limits (secrets stripped).
   */
  public getAllSettings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.service.getAllSettings();

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Admin settings retrieved successfully', result)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/admin/settings/:section
   * Returns settings for a specific section (e.g. security, pdfTool, maintenance).
   */
  public getSection = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const section = req.params.section as SettingsSection;
      const data = await this.service.getSection(section);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, `Settings section "${section}" retrieved successfully`, {
          section,
          data,
        })
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/admin/settings
   * Updates multiple settings sections or full settings document.
   */
  public updateAllSettings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto: UpdateSettingsDTO = req.body;
      const adminUser = this.getAdminContext(req);

      const updated = await this.service.updateAllSettings(dto, adminUser);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Admin settings updated successfully', {
          updatedSettings: updated,
        })
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/v1/admin/settings/:section
   * Updates a specific settings section.
   */
  public updateSection = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const section = req.params.section as SettingsSection;
      const sectionData = req.body;
      const adminUser = this.getAdminContext(req);

      const updatedData = await this.service.updateSection(section, sectionData, adminUser);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, `Settings section "${section}" updated successfully`, {
          section,
          updatedData,
        })
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/admin/settings/export
   * Exports admin configuration (secrets stripped) in JSON or YAML format with export URL.
   */
  public exportSettings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const format = (req.body.format || req.query.format || 'json') as ExportSettingsFormat;
      const adminUser = this.getAdminContext(req);

      const exportResult = await this.service.exportSettings(format, adminUser);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Admin settings exported successfully', exportResult)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/admin/settings/import
   * Imports admin configuration payload with safe merging & validation.
   */
  public importSettings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const importPayload = req.body;
      const adminUser = this.getAdminContext(req);

      const importResult = await this.service.importSettings(importPayload, adminUser);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Admin settings imported successfully', importResult)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/admin/settings/maintenance
   * Toggles or updates maintenance mode status.
   */
  public toggleMaintenanceMode = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto: MaintenanceModeDTO = req.body;
      const adminUser = this.getAdminContext(req);

      const maintenance = await this.service.toggleMaintenanceMode(dto, adminUser);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          `Maintenance mode ${maintenance.enabled ? 'enabled' : 'disabled'} successfully`,
          { maintenance }
        )
      );
    } catch (error) {
      next(error);
    }
  };
}

export const defaultSettingsController = new SettingsController();
