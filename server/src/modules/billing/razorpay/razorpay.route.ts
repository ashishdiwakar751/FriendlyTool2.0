/**
 * Phase 11.2 — Razorpay Integration
 * Express Routes definition for Razorpay endpoints:
 * - POST /api/v1/billing/razorpay/order
 * - POST /api/v1/billing/razorpay/verify
 * - POST /api/v1/billing/razorpay/refund
 * - GET /api/v1/billing/razorpay/payment/:id
 * - POST /api/v1/billing/razorpay/webhook
 */

import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import { defaultRazorpayController } from './razorpay.controller.js';

const router = Router();

/**
 * @route   POST /api/v1/billing/razorpay/order
 * @desc    Create a new Razorpay payment order
 * @access  Private (Authenticated users)
 */
router.post('/order', authenticate, defaultRazorpayController.createOrder);

/**
 * @route   POST /api/v1/billing/razorpay/verify
 * @desc    Verify Razorpay payment signature
 * @access  Private (Authenticated users)
 */
router.post('/verify', authenticate, defaultRazorpayController.verifyPayment);

/**
 * @route   POST /api/v1/billing/razorpay/refund
 * @desc    Issue a full or partial refund for a Razorpay payment
 * @access  Private (Authenticated users)
 */
router.post('/refund', authenticate, defaultRazorpayController.refundPayment);

/**
 * @route   GET /api/v1/billing/razorpay/payment/:id
 * @desc    Fetch normalized Razorpay payment details
 * @access  Private (Authenticated users)
 */
router.get('/payment/:id', authenticate, defaultRazorpayController.getPayment);

/**
 * @route   POST /api/v1/billing/razorpay/webhook
 * @desc    Razorpay Webhook listener (verified via HMAC SHA256 signature)
 * @access  Public (Signature verification enforced inside controller)
 */
router.post('/webhook', defaultRazorpayController.handleWebhook);

export default router;
