/**
 * Phase 11.3 — Stripe Integration
 * Express Routes definition for Stripe endpoints:
 * - POST /api/v1/billing/stripe/payment-intent
 * - POST /api/v1/billing/stripe/checkout
 * - POST /api/v1/billing/stripe/customer
 * - POST /api/v1/billing/stripe/subscription
 * - DELETE /api/v1/billing/stripe/subscription/:id
 * - POST /api/v1/billing/stripe/refund
 * - GET /api/v1/billing/stripe/payment/:id
 * - GET /api/v1/billing/stripe/invoice/:id
 * - POST /api/v1/billing/stripe/webhook
 */

import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import { defaultStripeController } from './stripe.controller.js';

const router = Router();

/**
 * @route   POST /api/v1/billing/stripe/payment-intent
 * @desc    Create a new Stripe Payment Intent
 * @access  Private (Authenticated users)
 */
router.post('/payment-intent', authenticate, defaultStripeController.createPaymentIntent);

/**
 * @route   POST /api/v1/billing/stripe/checkout
 * @desc    Create a new Stripe Checkout Session
 * @access  Private (Authenticated users)
 */
router.post('/checkout', authenticate, defaultStripeController.createCheckoutSession);

/**
 * @route   POST /api/v1/billing/stripe/customer
 * @desc    Create a new Stripe Customer
 * @access  Private (Authenticated users)
 */
router.post('/customer', authenticate, defaultStripeController.createCustomer);

/**
 * @route   POST /api/v1/billing/stripe/subscription
 * @desc    Create a new Stripe Subscription
 * @access  Private (Authenticated users)
 */
router.post('/subscription', authenticate, defaultStripeController.createSubscription);

/**
 * @route   DELETE /api/v1/billing/stripe/subscription/:id
 * @desc    Cancel an existing Stripe Subscription
 * @access  Private (Authenticated users)
 */
router.delete('/subscription/:id', authenticate, defaultStripeController.cancelSubscription);

/**
 * @route   POST /api/v1/billing/stripe/refund
 * @desc    Issue a full or partial refund for a Stripe Payment Intent
 * @access  Private (Authenticated users)
 */
router.post('/refund', authenticate, defaultStripeController.createRefund);

/**
 * @route   GET /api/v1/billing/stripe/payment/:id
 * @desc    Fetch normalized Stripe payment details by Payment Intent ID
 * @access  Private (Authenticated users)
 */
router.get('/payment/:id', authenticate, defaultStripeController.getPayment);

/**
 * @route   GET /api/v1/billing/stripe/invoice/:id
 * @desc    Fetch normalized Stripe invoice details by Invoice ID
 * @access  Private (Authenticated users)
 */
router.get('/invoice/:id', authenticate, defaultStripeController.getInvoice);

/**
 * @route   POST /api/v1/billing/stripe/webhook
 * @desc    Stripe Webhook listener (verified via Stripe-Signature header)
 * @access  Public (Signature verification enforced inside controller/service)
 */
router.post('/webhook', defaultStripeController.handleWebhook);

export default router;
