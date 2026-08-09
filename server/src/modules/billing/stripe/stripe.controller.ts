/**
 * Phase 11.3 — Stripe Integration
 * Stripe Controller
 * Express controller handling Stripe payment endpoints:
 * - POST /api/v1/billing/stripe/payment-intent
 * - POST /api/v1/billing/stripe/checkout
 * - POST /api/v1/billing/stripe/customer
 * - POST /api/v1/billing/stripe/subscription
 * - DELETE /api/v1/billing/stripe/subscription/:id
 * - POST /api/v1/billing/stripe/refund
 * - GET /api/v1/billing/stripe/payment/:id
 * - GET /api/v1/billing/stripe/invoice/:id
 * - POST /api/v1/billing/stripe/webhook
 *
 * NEVER exposes secret keys, internal configuration, or webhook secrets.
 */

import type { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { defaultStripeService, StripeService } from './stripe.service.js';
import type { IStripeController } from './stripe.interface.js';
import type {
  StripeCheckoutSessionInput,
  StripeCustomerInput,
  StripePaymentIntentInput,
  StripeRefundInput,
  StripeSubscriptionInput,
} from './stripe.types.js';

export class StripeController implements IStripeController {
  private readonly service: StripeService;

  constructor(service: StripeService = defaultStripeService) {
    this.service = service;
  }

  /**
   * Helper to safely retrieve user ID from request authentication context
   */
  private getUserId(req: Request): string {
    const user = (req as unknown as { user?: { id?: string; _id?: string } }).user;
    return user?.id || user?._id || 'guest';
  }

  /**
   * POST /api/v1/billing/stripe/payment-intent
   * Create Stripe Payment Intent
   */
  public createPaymentIntent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const { amount, currency, customerId, paymentMethodId, description, receiptEmail, metadata, setupFutureUsage } = req.body;

      const input: StripePaymentIntentInput = {
        amount: Number(amount),
        currency,
        customerId,
        paymentMethodId,
        description,
        receiptEmail,
        metadata,
        setupFutureUsage,
        userId,
      };

      const result = await this.service.createPaymentIntent(input);

      res.status(HTTP_STATUS.CREATED).json(
        new ApiResponse(
          HTTP_STATUS.CREATED,
          'Stripe payment intent created successfully',
          result.publicDTO
        )
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/billing/stripe/checkout
   * Create Stripe Checkout Session
   */
  public createCheckoutSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const { customerId, customerEmail, successUrl, cancelUrl, lineItems, mode, metadata } = req.body;

      const input: StripeCheckoutSessionInput = {
        customerId,
        customerEmail,
        successUrl,
        cancelUrl,
        lineItems,
        mode,
        metadata,
        userId,
      };

      const result = await this.service.createCheckoutSession(input);

      res.status(HTTP_STATUS.CREATED).json(
        new ApiResponse(
          HTTP_STATUS.CREATED,
          'Stripe checkout session created successfully',
          result
        )
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/billing/stripe/customer
   * Create Stripe Customer
   */
  public createCustomer = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const { email, name, phone, paymentMethodId, metadata } = req.body;

      const input: StripeCustomerInput = {
        email,
        name,
        phone,
        paymentMethodId,
        metadata,
        userId,
      };

      const result = await this.service.createCustomer(input);

      res.status(HTTP_STATUS.CREATED).json(
        new ApiResponse(
          HTTP_STATUS.CREATED,
          'Stripe customer created successfully',
          result
        )
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/billing/stripe/subscription
   * Create Stripe Subscription
   */
  public createSubscription = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const { customerId, priceId, paymentMethodId, couponCode, trialDays, metadata } = req.body;

      const input: StripeSubscriptionInput = {
        customerId,
        priceId,
        paymentMethodId,
        couponCode,
        trialDays: trialDays ? Number(trialDays) : undefined,
        metadata,
        userId,
      };

      const result = await this.service.createSubscription(input);

      res.status(HTTP_STATUS.CREATED).json(
        new ApiResponse(
          HTTP_STATUS.CREATED,
          'Stripe subscription created successfully',
          result
        )
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * DELETE /api/v1/billing/stripe/subscription/:id
   * Cancel Stripe Subscription
   */
  public cancelSubscription = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const { id } = req.params;

      const result = await this.service.cancelSubscription(id, userId);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Stripe subscription canceled successfully',
          result
        )
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/billing/stripe/refund
   * Issue Refund for Stripe Payment Intent
   */
  public createRefund = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const { paymentIntentId, amount, reason, metadata } = req.body;

      const input: StripeRefundInput = {
        paymentIntentId,
        amount: amount ? Number(amount) : undefined,
        reason,
        metadata,
        userId,
      };

      const result = await this.service.createRefund(input);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Stripe refund processed successfully',
          result
        )
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/billing/stripe/payment/:id
   * Fetch Normalized Payment Intent Details
   */
  public getPayment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;

      const result = await this.service.retrievePayment(id);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Stripe payment details retrieved successfully',
          result
        )
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/billing/stripe/invoice/:id
   * Fetch Stripe Invoice Details
   */
  public getInvoice = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;

      const result = await this.service.retrieveInvoice(id);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Stripe invoice details retrieved successfully',
          result
        )
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/billing/stripe/webhook
   * Webhook Payload Verification and Processing
   */
  public handleWebhook = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const signature = (req.headers['stripe-signature'] as string) || '';
      const rawBody = (req as unknown as { rawBody?: string | Buffer }).rawBody || JSON.stringify(req.body);

      const result = await this.service.processWebhook(rawBody, signature);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Stripe webhook processed successfully',
          result
        )
      );
    } catch (error) {
      next(error);
    }
  };
}

export const defaultStripeController = new StripeController();
