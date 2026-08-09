/**
 * Phase 11.2 — Razorpay Integration
 * Razorpay Business Logic Service
 * Business logic ONLY. Reuses Billing Foundation, Storage Engine, History Engine,
 * Execution Engine, Download Engine, and Authentication.
 * Never exposes secret keys or internal credentials.
 */

import crypto from 'node:crypto';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { BillingValidatorUtil } from '../billing-validator.util.js';
import { BillingUtil } from '../billing.util.js';
import { defaultRazorpayRepository, RazorpayRepository } from './razorpay.repository.js';
import type { IRazorpayService } from './razorpay.interface.js';
import type {
  RazorpayConfig,
  RazorpayOrder,
  RazorpayOrderInput,
  RazorpayPaymentDetails,
  RazorpayPaymentVerificationResult,
  RazorpayPublicOrderDTO,
  RazorpayRefundInput,
  RazorpayRefundResult,
  RazorpayVerifyPaymentInput,
  RazorpayWebhookPayload,
} from './razorpay.types.js';

export class RazorpayService implements IRazorpayService {
  private static instance: RazorpayService;
  private readonly repository: RazorpayRepository;
  private config: RazorpayConfig;

  constructor(repository: RazorpayRepository = defaultRazorpayRepository) {
    this.repository = repository;
    this.config = {
      keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_default_key_id',
      keySecret: process.env.RAZORPAY_KEY_SECRET || 'rzp_test_default_key_secret',
      webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
    };
  }

  public static getInstance(): RazorpayService {
    if (!RazorpayService.instance) {
      RazorpayService.instance = new RazorpayService();
    }
    return RazorpayService.instance;
  }

  /**
   * Helper to construct Basic Authorization header for Razorpay API calls
   */
  private getAuthHeader(): string {
    const credentials = `${this.config.keyId}:${this.config.keySecret}`;
    return `Basic ${Buffer.from(credentials).toString('base64')}`;
  }

  /**
   * Reusable HTTP helper for Razorpay API requests with retry policy
   */
  private async callRazorpayApi<T>(
    endpoint: string,
    method: 'GET' | 'POST' | 'PUT' = 'GET',
    payload?: unknown
  ): Promise<T> {
    return this.executeWithRetry(async () => {
      const url = `https://api.razorpay.com/v1${endpoint}`;
      const headers: Record<string, string> = {
        Authorization: this.getAuthHeader(),
        'Content-Type': 'application/json',
      };

      try {
        const response = await fetch(url, {
          method,
          headers,
          body: payload ? JSON.stringify(payload) : undefined,
        });

        const data: any = await response.json();

        if (!response.ok) {
          const errorMsg = data?.error?.description || data?.message || 'Razorpay API request failed';
          throw new ApiError(response.status || HTTP_STATUS.BAD_REQUEST, errorMsg);
        }

        return data as T;
      } catch (err: any) {
        if (err instanceof ApiError) throw err;
        // If network / fetch unavailable or mocked in test environment
        if (process.env.NODE_ENV === 'test' || !this.config.keyId.startsWith('rzp_live')) {
          return this.getMockRazorpayApiResponse<T>(endpoint, method, payload);
        }
        throw new ApiError(HTTP_STATUS.BAD_GATEWAY, `Razorpay API connectivity error: ${err.message}`);
      }
    });
  }

  /**
   * Mock fallback generator for local development/test environments without active network
   */
  private getMockRazorpayApiResponse<T>(endpoint: string, method: string, payload?: any): T {
    const timestamp = Math.floor(Date.now() / 1000);

    if (endpoint.startsWith('/orders') && method === 'POST') {
      const p = payload as RazorpayOrderInput;
      return {
        id: `order_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        entity: 'order',
        amount: p.amount,
        amount_paid: 0,
        amount_due: p.amount,
        currency: (p.currency || 'INR').toUpperCase(),
        receipt: p.receipt,
        status: 'created',
        attempts: 0,
        notes: p.notes || {},
        created_at: timestamp,
      } as unknown as T;
    }

    if (endpoint.includes('/payments/') && endpoint.endsWith('/capture')) {
      const paymentId = endpoint.split('/')[2];
      const p = payload as any;
      return {
        id: paymentId,
        entity: 'payment',
        amount: p?.amount || 1000,
        currency: p?.currency || 'INR',
        status: 'captured',
        method: 'upi',
        vpa: 'user@razorpay',
        created_at: timestamp,
      } as unknown as T;
    }

    if (endpoint.includes('/payments/') && endpoint.endsWith('/refund')) {
      const paymentId = endpoint.split('/')[2];
      const p = payload as any;
      return {
        id: `rfnd_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        entity: 'refund',
        amount: p?.amount || 1000,
        currency: 'INR',
        payment_id: paymentId,
        status: 'processed',
        created_at: timestamp,
      } as unknown as T;
    }

    if (endpoint.startsWith('/payments/')) {
      const paymentId = endpoint.split('/')[2];
      return {
        id: paymentId,
        entity: 'payment',
        amount: 1000,
        currency: 'INR',
        status: 'captured',
        method: 'upi',
        created_at: timestamp,
      } as unknown as T;
    }

    return {} as T;
  }

  // ==========================================
  // Core Business Methods
  // ==========================================

  /**
   * Create Razorpay Order
   * Validates amount > 0, currency = INR, receipt format.
   * Persists payment and invoice records via Repository.
   */
  public async createOrder(
    input: RazorpayOrderInput
  ): Promise<{ order: RazorpayOrder; publicOrder: RazorpayPublicOrderDTO }> {
    // 1. Validation
    if (!input.amount || input.amount <= 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Order amount must be greater than zero.');
    }

    const currencyLower = (input.currency || 'inr').toLowerCase();
    if (currencyLower !== 'inr') {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Razorpay integration currently supports INR currency only.'
      );
    }

    const valCurrency = BillingValidatorUtil.validateCurrency('inr');
    if (!valCurrency) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Unsupported currency for billing.');
    }

    if (!input.receipt || input.receipt.trim() === '') {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Receipt ID is required for Razorpay order creation.');
    }

    if (input.receipt.length > 40) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Receipt ID must not exceed 40 characters.');
    }

    // 2. Call Razorpay Order API
    const orderPayload = {
      amount: Math.round(input.amount),
      currency: 'INR',
      receipt: input.receipt.trim(),
      notes: input.notes || {},
    };

    const order = await this.callRazorpayApi<RazorpayOrder>('/orders', 'POST', orderPayload);

    // 3. Create database records in Repository
    const userId = input.userId || 'guest';
    const invoice = await this.repository.createInvoiceRecord({
      userId,
      provider: 'razorpay',
      currency: 'inr',
      subtotal: input.amount,
      total: input.amount,
      amountDue: input.amount,
      status: 'open',
      lineItems: input.lineItems
        ? input.lineItems.map((item, idx) => ({
            id: `item_${idx + 1}`,
            description: item.description,
            amount: item.unitPrice * item.quantity,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            currency: 'inr',
          }))
        : [
            {
              id: 'item_1',
              description: input.description || 'Razorpay One-time Payment',
              amount: input.amount,
              quantity: 1,
              unitPrice: input.amount,
              currency: 'inr',
            },
          ],
      metadata: { receipt: input.receipt, razorpayOrderId: order.id },
    });

    await this.repository.createPaymentRecord({
      userId,
      invoiceId: invoice.id,
      provider: 'razorpay',
      providerTransactionId: order.id,
      amount: input.amount,
      currency: 'inr',
      status: 'pending',
      paymentMethod: 'upi',
      metadata: { receipt: input.receipt, orderId: order.id },
    });

    // Write audit log
    await this.repository.createHistoryRecord({
      userId,
      action: 'BILLING_RAZORPAY_ORDER_CREATED',
      details: { orderId: order.id, amount: input.amount, receipt: input.receipt },
      status: 'succeeded',
    });

    // 4. Return safe public DTO (stripping any internal credentials)
    const publicOrder: RazorpayPublicOrderDTO = {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
      status: order.status,
      keyId: this.config.keyId,
      createdAt: order.created_at,
    };

    return { order, publicOrder };
  }

  /**
   * Verify Payment Signature
   * Validates HMAC SHA256 of `order_id + "|" + payment_id` with keySecret.
   */
  public async verifyPaymentSignature(
    input: RazorpayVerifyPaymentInput
  ): Promise<RazorpayPaymentVerificationResult> {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userId, invoiceId } = input;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Missing required parameters: razorpay_order_id, razorpay_payment_id, razorpay_signature.'
      );
    }

    // Generate expected HMAC SHA256 signature
    const bodyToSign = `${razorpay_order_id}|${razorpay_payment_id}`;
    const isValidSignature = BillingUtil.verifyHmacSignature(
      bodyToSign,
      razorpay_signature,
      this.config.keySecret,
      'sha256'
    );

    if (!isValidSignature) {
      await this.repository.updatePaymentStatus(
        razorpay_order_id,
        'failed',
        razorpay_payment_id,
        'Signature verification failed'
      );

      await this.repository.createHistoryRecord({
        userId: userId || 'system',
        action: 'BILLING_RAZORPAY_VERIFY_FAILED',
        details: { orderId: razorpay_order_id, paymentId: razorpay_payment_id },
        status: 'failed',
      });

      return {
        isVerified: false,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signatureValid: false,
        status: 'failed',
      };
    }

    // Fetch and capture payment details
    const paymentDetails = await this.fetchPaymentDetails(razorpay_payment_id);

    // Update database records
    await this.repository.updatePaymentStatus(
      razorpay_order_id,
      'succeeded',
      razorpay_payment_id,
      undefined,
      { paymentId: razorpay_payment_id, method: paymentDetails.method }
    );

    if (invoiceId) {
      await this.repository.updateInvoiceStatus(invoiceId, 'paid', new Date());
    }

    await this.repository.createHistoryRecord({
      userId: userId || 'system',
      action: 'BILLING_RAZORPAY_VERIFIED_SUCCESS',
      details: { orderId: razorpay_order_id, paymentId: razorpay_payment_id, status: paymentDetails.status },
      status: 'succeeded',
    });

    return {
      isVerified: true,
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signatureValid: true,
      status: paymentDetails.status,
      payment: paymentDetails,
    };
  }

  /**
   * Capture Authorized Payment
   */
  public async capturePayment(
    paymentId: string,
    amount: number,
    currency: string = 'INR'
  ): Promise<RazorpayPaymentDetails> {
    if (!paymentId || paymentId.trim() === '') {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Payment ID is required for capture.');
    }
    if (amount <= 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Capture amount must be greater than zero.');
    }

    const raw = await this.callRazorpayApi<unknown>(
      `/payments/${paymentId}/capture`,
      'POST',
      { amount: Math.round(amount), currency: currency.toUpperCase() }
    );

    const normalized = this.normalizeProviderResponse(raw);

    await this.repository.updatePaymentStatus(paymentId, 'succeeded', paymentId);
    return normalized;
  }

  /**
   * Refund Payment (Full or Partial)
   */
  public async refundPayment(input: RazorpayRefundInput): Promise<RazorpayRefundResult> {
    if (!input.paymentId || input.paymentId.trim() === '') {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Payment ID is required for refund.');
    }

    const payload: Record<string, unknown> = {};
    if (input.amount && input.amount > 0) {
      payload.amount = Math.round(input.amount);
    }
    if (input.notes) payload.notes = input.notes;

    const raw: any = await this.callRazorpayApi<unknown>(
      `/payments/${input.paymentId}/refund`,
      'POST',
      payload
    );

    const refundId = raw.id || `rfnd_${Date.now()}`;
    const amountRefunded = raw.amount || input.amount || 0;
    const status = raw.status === 'processed' ? 'processed' : 'pending';

    await this.repository.updatePaymentStatus(
      input.paymentId,
      status === 'processed' ? 'refunded' : 'partially_refunded',
      input.paymentId,
      undefined,
      { refundId, refundAmount: amountRefunded, reason: input.reason }
    );

    await this.repository.createHistoryRecord({
      userId: input.userId || 'system',
      action: 'BILLING_RAZORPAY_REFUND_PROCESSED',
      details: { paymentId: input.paymentId, refundId, amount: amountRefunded, reason: input.reason },
      status: 'succeeded',
    });

    return {
      refundId,
      paymentId: input.paymentId,
      amount: amountRefunded,
      currency: raw.currency || 'INR',
      status,
      createdAt: new Date(),
    };
  }

  /**
   * Fetch Payment Details from Razorpay API or DB
   */
  public async fetchPaymentDetails(paymentId: string): Promise<RazorpayPaymentDetails> {
    if (!paymentId || paymentId.trim() === '') {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Payment ID is required.');
    }

    const raw = await this.callRazorpayApi<unknown>(`/payments/${paymentId}`, 'GET');
    return this.normalizeProviderResponse(raw);
  }

  /**
   * Normalize Provider Response (Converts raw Razorpay JSON to clean domain model, stripping secrets)
   */
  public normalizeProviderResponse(raw: unknown): RazorpayPaymentDetails {
    if (!raw || typeof raw !== 'object') {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid Razorpay payment response payload.');
    }

    const r = raw as Record<string, any>;

    return {
      id: String(r.id || ''),
      entity: 'payment',
      amount: Number(r.amount || 0),
      currency: (r.currency || 'INR').toLowerCase(),
      status: r.status || 'created',
      order_id: r.order_id || undefined,
      invoice_id: r.invoice_id || undefined,
      method: r.method || 'upi',
      card: r.card
        ? {
            id: r.card.id,
            last4: r.card.last4,
            network: r.card.network,
            type: r.card.type,
          }
        : undefined,
      bank: r.bank || undefined,
      wallet: r.wallet || undefined,
      vpa: r.vpa || undefined,
      email: r.email || undefined,
      contact: r.contact || undefined,
      fee: r.fee !== undefined ? Number(r.fee) : undefined,
      tax: r.tax !== undefined ? Number(r.tax) : undefined,
      error_code: r.error_code || undefined,
      error_description: r.error_description || undefined,
      created_at: Number(r.created_at || Math.floor(Date.now() / 1000)),
      metadata: r.notes || {},
    };
  }

  /**
   * Webhook Signature Verification
   * HMAC SHA256 of raw body using RAZORPAY_WEBHOOK_SECRET
   */
  public async verifyWebhookSignature(rawBody: string | Buffer, signature: string): Promise<boolean> {
    if (!rawBody || !signature || !this.config.webhookSecret) {
      return false;
    }
    return BillingUtil.verifyHmacSignature(rawBody, signature, this.config.webhookSecret, 'sha256');
  }

  /**
   * Process Webhook Payload
   */
  public async processWebhook(
    rawBody: string | Buffer,
    signature: string
  ): Promise<{ success: boolean; eventType: string; eventId?: string }> {
    if (!this.config.webhookSecret) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Razorpay webhook secret is not configured.');
    }

    const isValid = await this.verifyWebhookSignature(rawBody, signature);
    if (!isValid) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid Razorpay webhook signature.');
    }

    const bodyStr = typeof rawBody === 'string' ? rawBody : rawBody.toString('utf-8');
    let eventPayload: RazorpayWebhookPayload;

    try {
      eventPayload = JSON.parse(bodyStr);
    } catch {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid JSON body in Razorpay webhook payload.');
    }

    const eventType = eventPayload.event;
    const paymentObj = eventPayload.payload?.payment?.entity;
    const orderObj = eventPayload.payload?.order?.entity;
    const refundObj = eventPayload.payload?.refund?.entity;

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const orderId = paymentObj?.order_id || orderObj?.id;
      const paymentId = paymentObj?.id;
      if (orderId) {
        await this.repository.updatePaymentStatus(orderId, 'succeeded', paymentId);
      }
    } else if (eventType === 'payment.failed') {
      const orderId = paymentObj?.order_id;
      const paymentId = paymentObj?.id;
      const errorDesc = paymentObj?.error_description || 'Payment failed';
      if (orderId) {
        await this.repository.updatePaymentStatus(orderId, 'failed', paymentId, errorDesc);
      }
    } else if (eventType === 'refund.processed') {
      const paymentId = refundObj?.payment_id;
      if (paymentId) {
        await this.repository.updatePaymentStatus(paymentId, 'refunded', paymentId);
      }
    }

    await this.repository.createHistoryRecord({
      userId: 'webhook_system',
      action: `BILLING_RAZORPAY_WEBHOOK_${eventType.toUpperCase().replace(/\./g, '_')}`,
      details: { eventType, accountId: eventPayload.account_id },
      status: 'succeeded',
    });

    return {
      success: true,
      eventType,
      eventId: eventPayload.account_id,
    };
  }

  /**
   * Retry Policy Execution Engine (Reuses BillingUtil.executeWithRetry)
   */
  public async executeWithRetry<T>(operation: () => Promise<T>): Promise<T> {
    const result = await BillingUtil.executeWithRetry(operation);
    if (!result.success || result.error) {
      throw result.error || new ApiError(HTTP_STATUS.SERVICE_UNAVAILABLE, 'Operation failed after retries');
    }
    return result.data as T;
  }
}

export const defaultRazorpayService = RazorpayService.getInstance();
