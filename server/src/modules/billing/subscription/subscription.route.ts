/**
 * Phase 11.4 — Subscription Engine
 * Express Router Definitions
 * Declares all HTTP endpoints for Phase 11.4 Subscription Engine.
 */

import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import { defaultSubscriptionController } from './subscription.controller.js';

const router = Router();

/**
 * @route   POST /api/v1/billing/subscription
 * @desc    Create a new subscription
 * @access  Private (Authenticated users)
 */
router.post('/', authenticate, defaultSubscriptionController.createSubscription);

/**
 * @route   PATCH /api/v1/billing/subscription/:id/upgrade
 * @desc    Upgrade subscription plan
 * @access  Private (Authenticated users)
 */
router.patch('/:id/upgrade', authenticate, defaultSubscriptionController.upgradeSubscription);

/**
 * @route   PATCH /api/v1/billing/subscription/:id/downgrade
 * @desc    Downgrade subscription plan
 * @access  Private (Authenticated users)
 */
router.patch('/:id/downgrade', authenticate, defaultSubscriptionController.downgradeSubscription);

/**
 * @route   PATCH /api/v1/billing/subscription/:id/cancel
 * @desc    Cancel subscription
 * @access  Private (Authenticated users)
 */
router.patch('/:id/cancel', authenticate, defaultSubscriptionController.cancelSubscription);

/**
 * @route   PATCH /api/v1/billing/subscription/:id/resume
 * @desc    Resume a scheduled-for-cancellation subscription
 * @access  Private (Authenticated users)
 */
router.patch('/:id/resume', authenticate, defaultSubscriptionController.resumeSubscription);

/**
 * @route   PATCH /api/v1/billing/subscription/:id/renew
 * @desc    Renew subscription
 * @access  Private (Authenticated users)
 */
router.patch('/:id/renew', authenticate, defaultSubscriptionController.renewSubscription);

/**
 * @route   POST /api/v1/billing/subscription/:id/coupon
 * @desc    Apply coupon to subscription
 * @access  Private (Authenticated users)
 */
router.post('/:id/coupon', authenticate, defaultSubscriptionController.applyCoupon);

/**
 * @route   GET /api/v1/billing/subscription/:id
 * @desc    Get subscription details
 * @access  Private (Authenticated users)
 */
router.get('/:id', authenticate, defaultSubscriptionController.getSubscriptionById);

/**
 * @route   GET /api/v1/billing/subscription/:id/usage
 * @desc    Get subscription resource usage metrics
 * @access  Private (Authenticated users)
 */
router.get('/:id/usage', authenticate, defaultSubscriptionController.getSubscriptionUsage);

export default router;
export { router as subscriptionRouter };
