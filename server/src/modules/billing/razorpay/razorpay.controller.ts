/**
 * Phase 11.2 — Razorpay Integration
 * Razorpay Controller
 * Express controller handling Razorpay payment endpoints:
 * - POST /api/v1/billing/razorpay/order
 * - POST /api/v1/billing/razorpay/verify
 * - POST /api/v1/billing/razorpay/refund
 * - GET /api/v1/billing/razorpay/payment/:id
 * - POST /api/v1/billing/razorpay/webhook
 *
 * NEVER exposes secret keys, internal configuration, or webhook secrets.
 */

import type { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiResponse } from '../../../utils/ApiResponse.js';
import { defaultRazorpayService, RazorpayService } from './razorpay.service.js';
import type { IRazorpayController } from './razorpay.interface.js';
import type { RazorpayOrderInput, RazorpayRefundInput, RazorpayVerifyPaymentInput } from './razorpay.types.js';

export class RazorpayController implements IRazorpayController {
  private readonly service: RazorpayService;

  constructor(service: RazorpayService = defaultRazorpayService) {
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
   * POST /api/v1/billing/razorpay/order
   * Create Razorpay Payment Order
   */
  public createOrder = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const { amount, currency, receipt, notes, description, lineItems } = req.body;

      const orderInput: RazorpayOrderInput = {
        amount: Number(amount),
        currency,
        receipt: receipt || `rcpt_${Date.now()}`,
        notes,
        description,
        lineItems,
        userId,
      };

      const result = await this.service.createOrder(orderInput);

      res.status(HTTP_STATUS.CREATED).json(
        new ApiResponse(
          HTTP_STATUS.CREATED,
          'Razorpay order created successfully',
          result.publicOrder
        )
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/billing/razorpay/verify
   * Verify Razorpay Payment Signature
   */
  public verifyPayment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature, invoiceId } = req.body;

      const verifyInput: RazorpayVerifyPaymentInput = {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        userId,
        invoiceId,
      };

      const result = await this.service.verifyPaymentSignature(verifyInput);

      const statusCode = result.isVerified ? HTTP_STATUS.OK : HTTP_STATUS.BAD_REQUEST;
      const message = result.isVerified
        ? 'Payment signature verified successfully'
        : 'Payment signature verification failed';

      res.status(statusCode).json(new ApiResponse(statusCode, message, result));
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/billing/razorpay/refund
   * Issue Full or Partial Refund
   */
  public refundPayment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = this.getUserId(req);
      const { paymentId, amount, reason, notes } = req.body;

      const refundInput: RazorpayRefundInput = {
        paymentId,
        amount: amount ? Number(amount) : undefined,
        reason,
        notes,
        userId,
      };

      const result = await this.service.refundPayment(refundInput);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Razorpay refund processed successfully', result)
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/v1/billing/razorpay/payment/:id
   * Fetch Normalized Payment Details by Payment ID
   */
  public getPayment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;

      const paymentDetails = await this.service.fetchPaymentDetails(id);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(
          HTTP_STATUS.OK,
          'Razorpay payment details retrieved successfully',
          paymentDetails
        )
      );
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/v1/billing/razorpay/webhook
   * Webhook Payload Verification and Processing
   */
  public handleWebhook = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const signature = (req.headers['x-razorpay-signature'] as string) || '';
      const rawBody = (req as unknown as { rawBody?: string | Buffer }).rawBody || JSON.stringify(req.body);

      const result = await this.service.processWebhook(rawBody, signature);

      res.status(HTTP_STATUS.OK).json(
        new ApiResponse(HTTP_STATUS.OK, 'Razorpay webhook processed successfully', result)
      );
    } catch (error) {
      next(error);
    }
  };
}

export const defaultRazorpayController = new RazorpayController();
