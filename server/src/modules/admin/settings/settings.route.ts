/**
 * Admin Settings Management - Routes
 * Router mapping for Admin Settings Management endpoints:
 * GET /api/v1/admin/settings
 * GET /api/v1/admin/settings/:section
 * PATCH /api/v1/admin/settings
 * PATCH /api/v1/admin/settings/:section
 * POST /api/v1/admin/settings/export
 * POST /api/v1/admin/settings/import
 * POST /api/v1/admin/settings/maintenance
 * Phase 9.8 — Admin Settings
 */

import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import { authorizeMinimumRole } from '../../auth/middlewares/role.middleware.js';
import { defaultSettingsController } from './settings.controller.js';

const router = Router();

// Middleware protection: Authentication + Admin Minimum Role required
router.use(authenticate, authorizeMinimumRole('admin'));

/**
 * @route   GET /api/v1/admin/settings
 * @desc    Get all admin settings, feature flags, system limits, safe environment info
 * @access  Private (Admin)
 */
router.get('/', defaultSettingsController.getAllSettings);

/**
 * @route   PATCH /api/v1/admin/settings
 * @desc    Update full admin settings or multiple settings sections
 * @access  Private (Admin)
 */
router.patch('/', defaultSettingsController.updateAllSettings);

/**
 * @route   POST /api/v1/admin/settings/export
 * @desc    Export admin settings safely without secrets
 * @access  Private (Admin)
 */
router.post('/export', defaultSettingsController.exportSettings);

/**
 * @route   POST /api/v1/admin/settings/import
 * @desc    Import admin settings payload with validation
 * @access  Private (Admin)
 */
router.post('/import', defaultSettingsController.importSettings);

/**
 * @route   POST /api/v1/admin/settings/maintenance
 * @desc    Toggle or update system maintenance mode
 * @access  Private (Admin)
 */
router.post('/maintenance', defaultSettingsController.toggleMaintenanceMode);

/**
 * @route   GET /api/v1/admin/settings/:section
 * @desc    Get specific settings section
 * @access  Private (Admin)
 */
router.get('/:section', defaultSettingsController.getSection);

/**
 * @route   PATCH /api/v1/admin/settings/:section
 * @desc    Update specific settings section
 * @access  Private (Admin)
 */
router.patch('/:section', defaultSettingsController.updateSection);

export default router;
