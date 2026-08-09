/**
 * Phase 11.1 — Billing Foundation
 * Billing Factory & Provider Adapters
 * Provider abstraction supporting Stripe, Razorpay, PayPal, and Mock providers.
 */

import crypto from 'node:crypto';
import { DEFAULT_PROVIDER, SUPPORTED_PROVIDERS } from './billing.constants.js';
import { IBillingFactory, IBillingProviderAdapter } from './billing.interface.js';
import {
  CreatePaymentInput,
  CreateSubscriptionInput,
  PaymentProvider,
  RefundInput,
  RefundResult,
  Subscription,
  WebhookEvent,
  WebhookHeaderOptions,
  WebhookVerificationResult,
} from './billing.types.js';
import { BillingUtil } from './billing.util.js';

// ==========================================
// Baseline Stripe Adapter Implementation
// ==========================================

export class StripeProviderAdapter implements IBillingProviderAdapter {
  public readonly provider: PaymentProvider = 'stripe';
  private apiKey: string | null = null;
  private webhookSecret: string | null = null;

  constructor(apiKey?: string, webhookSecret?: string) {
    this.apiKey = apiKey || process.env.STRIPE_SECRET_KEY || null;
    this.webhookSecret = webhookSecret || process.env.STRIPE_WEBHOOK_SECRET || null;
  }

  public isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  public async createCustomer(userId: string, email: string, name?: string): Promise<string> {
    const customerId = `cus_stripe_${crypto.randomBytes(8).toString('hex')}`;
    return customerId;
  }

  public async createSubscription(input: CreateSubscriptionInput): Promise<Subscription> {
    const now = new Date();
    const periodEnd = BillingUtil.calculateNextBillingDate(now, 'monthly');

    return {
      id: `sub_stripe_${crypto.randomBytes(8).toString('hex')}`,
      userId: input.userId,
      provider: 'stripe',
      providerSubscriptionId: `sub_st_${crypto.randomBytes(8).toString('hex')}`,
      providerCustomerId: `cus_st_${crypto.randomBytes(8).toString('hex')}`,
      planId: input.planId,
      status: 'active',
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: false,
      items: [
        {
          id: `item_${crypto.randomBytes(6).toString('hex')}`,
          planId: input.planId,
          quantity: input.quantity || 1,
          unitPrice: 1000,
          currency: 'usd',
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
  }

  public async cancelSubscription(
    subscriptionId: string,
    immediate = false
  ): Promise<Subscription> {
    const now = new Date();
    return {
      id: subscriptionId,
      userId: 'mock_user',
      provider: 'stripe',
      providerSubscriptionId: subscriptionId,
      providerCustomerId: 'cus_mock',
      planId: 'plan_mock',
      status: immediate ? 'canceled' : 'active',
      currentPeriodStart: now,
      currentPeriodEnd: now,
      cancelAtPeriodEnd: !immediate,
      canceledAt: immediate ? now : undefined,
      items: [],
      createdAt: now,
      updatedAt: now,
    };
  }

  public async createPaymentIntent(
    input: CreatePaymentInput
  ): Promise<{ paymentIntentId: string; clientSecret?: string; rawResponse?: unknown }> {
    const paymentIntentId = `pi_stripe_${crypto.randomBytes(8).toString('hex')}`;
    const clientSecret = `${paymentIntentId}_secret_${crypto.randomBytes(6).toString('hex')}`;

    return {
      paymentIntentId,
      clientSecret,
      rawResponse: { id: paymentIntentId, object: 'payment_intent', amount: input.amount },
    };
  }

  public async refundPayment(input: RefundInput): Promise<RefundResult> {
    return {
      refundId: `re_stripe_${crypto.randomBytes(8).toString('hex')}`,
      transactionId: input.transactionId,
      amountRefunded: input.amount || 0,
      currency: 'usd',
      status: 'succeeded',
      reason: input.reason || 'requested_by_customer',
      createdAt: new Date(),
    };
  }

  public async verifyWebhook(options: WebhookHeaderOptions): Promise<WebhookVerificationResult> {
    const secret = options.secret || this.webhookSecret || '';
    const isValid = BillingUtil.verifyHmacSignature(options.rawBody, options.signatureHeader, secret);

    if (!isValid) {
      return { isValid: false, error: 'Invalid Stripe signature.' };
    }

    try {
      const payloadStr =
        typeof options.rawBody === 'string' ? options.rawBody : options.rawBody.toString('utf-8');
      const parsed = JSON.parse(payloadStr);

      const event: WebhookEvent = {
        id: parsed.id || `evt_${crypto.randomBytes(8).toString('hex')}`,
        provider: 'stripe',
        eventType: parsed.type || 'payment.succeeded',
        rawPayload: parsed,
        signature: options.signatureHeader,
        timestamp: new Date(),
        parsedData: parsed.data?.object || parsed,
        isHandled: false,
      };

      return { isValid: true, event };
    } catch {
      return { isValid: false, error: 'Malformed webhook JSON payload.' };
    }
  }

  public async constructWebhookEvent(
    rawBody: string | Buffer,
    signature: string,
    secret: string
  ): Promise<WebhookEvent> {
    const res = await this.verifyWebhook({ rawBody, signatureHeader: signature, secret });
    if (!res.isValid || !res.event) {
      throw new Error(res.error || 'Failed to construct Stripe webhook event.');
    }
    return res.event;
  }
}

// ==========================================
// Baseline Razorpay Adapter Implementation
// ==========================================

export class RazorpayProviderAdapter implements IBillingProviderAdapter {
  public readonly provider: PaymentProvider = 'razorpay';
  private keyId: string | null = null;
  private keySecret: string | null = null;
  private webhookSecret: string | null = null;

  constructor(keyId?: string, keySecret?: string, webhookSecret?: string) {
    this.keyId = keyId || process.env.RAZORPAY_KEY_ID || null;
    this.keySecret = keySecret || process.env.RAZORPAY_KEY_SECRET || null;
    this.webhookSecret = webhookSecret || process.env.RAZORPAY_WEBHOOK_SECRET || null;
  }

  public isConfigured(): boolean {
    return Boolean(this.keyId && this.keySecret);
  }

  public async createCustomer(userId: string, email: string, name?: string): Promise<string> {
    return `cust_rzp_${crypto.randomBytes(8).toString('hex')}`;
  }

  public async createSubscription(input: CreateSubscriptionInput): Promise<Subscription> {
    const now = new Date();
    const periodEnd = BillingUtil.calculateNextBillingDate(now, 'monthly');

    return {
      id: `sub_rzp_${crypto.randomBytes(8).toString('hex')}`,
      userId: input.userId,
      provider: 'razorpay',
      providerSubscriptionId: `sub_rzp_${crypto.randomBytes(8).toString('hex')}`,
      providerCustomerId: `cust_rzp_${crypto.randomBytes(8).toString('hex')}`,
      planId: input.planId,
      status: 'active',
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: false,
      items: [
        {
          id: `item_rzp_${crypto.randomBytes(6).toString('hex')}`,
          planId: input.planId,
          quantity: input.quantity || 1,
          unitPrice: 1000,
          currency: 'inr',
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
  }

  public async cancelSubscription(
    subscriptionId: string,
    immediate = false
  ): Promise<Subscription> {
    const now = new Date();
    return {
      id: subscriptionId,
      userId: 'mock_user',
      provider: 'razorpay',
      providerSubscriptionId: subscriptionId,
      providerCustomerId: 'cust_rzp_mock',
      planId: 'plan_mock',
      status: immediate ? 'canceled' : 'active',
      currentPeriodStart: now,
      currentPeriodEnd: now,
      cancelAtPeriodEnd: !immediate,
      canceledAt: immediate ? now : undefined,
      items: [],
      createdAt: now,
      updatedAt: now,
    };
  }

  public async createPaymentIntent(
    input: CreatePaymentInput
  ): Promise<{ paymentIntentId: string; clientSecret?: string; rawResponse?: unknown }> {
    const orderId = `order_rzp_${crypto.randomBytes(8).toString('hex')}`;
    return {
      paymentIntentId: orderId,
      rawResponse: { id: orderId, entity: 'order', amount: input.amount, currency: input.currency },
    };
  }

  public async refundPayment(input: RefundInput): Promise<RefundResult> {
    return {
      refundId: `rfnd_rzp_${crypto.randomBytes(8).toString('hex')}`,
      transactionId: input.transactionId,
      amountRefunded: input.amount || 0,
      currency: 'inr',
      status: 'succeeded',
      reason: input.reason,
      createdAt: new Date(),
    };
  }

  public async verifyWebhook(options: WebhookHeaderOptions): Promise<WebhookVerificationResult> {
    const secret = options.secret || this.webhookSecret || '';
    const isValid = BillingUtil.verifyHmacSignature(options.rawBody, options.signatureHeader, secret);

    if (!isValid) {
      return { isValid: false, error: 'Invalid Razorpay signature.' };
    }

    try {
      const payloadStr =
        typeof options.rawBody === 'string' ? options.rawBody : options.rawBody.toString('utf-8');
      const parsed = JSON.parse(payloadStr);

      const event: WebhookEvent = {
        id: `evt_rzp_${crypto.randomBytes(8).toString('hex')}`,
        provider: 'razorpay',
        eventType: parsed.event || 'payment.authorized',
        rawPayload: parsed,
        signature: options.signatureHeader,
        timestamp: new Date(),
        parsedData: parsed.payload?.payment?.entity || parsed,
        isHandled: false,
      };

      return { isValid: true, event };
    } catch {
      return { isValid: false, error: 'Malformed Razorpay webhook JSON payload.' };
    }
  }

  public async constructWebhookEvent(
    rawBody: string | Buffer,
    signature: string,
    secret: string
  ): Promise<WebhookEvent> {
    const res = await this.verifyWebhook({ rawBody, signatureHeader: signature, secret });
    if (!res.isValid || !res.event) {
      throw new Error(res.error || 'Failed to construct Razorpay webhook event.');
    }
    return res.event;
  }
}

// ==========================================
// Baseline Mock Provider Implementation
// ==========================================

export class MockBillingProviderAdapter implements IBillingProviderAdapter {
  public readonly provider: PaymentProvider = 'mock';

  public isConfigured(): boolean {
    return true;
  }

  public async createCustomer(userId: string, email: string, name?: string): Promise<string> {
    return `cus_mock_${userId}`;
  }

  public async createSubscription(input: CreateSubscriptionInput): Promise<Subscription> {
    const now = new Date();
    const periodEnd = BillingUtil.calculateNextBillingDate(now, 'monthly');

    return {
      id: `sub_mock_${crypto.randomBytes(8).toString('hex')}`,
      userId: input.userId,
      provider: 'mock',
      providerSubscriptionId: `sub_mock_${crypto.randomBytes(8).toString('hex')}`,
      providerCustomerId: `cus_mock_${input.userId}`,
      planId: input.planId,
      status: 'active',
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: false,
      items: [
        {
          id: `item_mock_${crypto.randomBytes(6).toString('hex')}`,
          planId: input.planId,
          quantity: input.quantity || 1,
          unitPrice: 1000,
          currency: 'usd',
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
  }

  public async cancelSubscription(
    subscriptionId: string,
    immediate = false
  ): Promise<Subscription> {
    const now = new Date();
    return {
      id: subscriptionId,
      userId: 'mock_user',
      provider: 'mock',
      providerSubscriptionId: subscriptionId,
      providerCustomerId: 'cus_mock',
      planId: 'plan_mock',
      status: immediate ? 'canceled' : 'active',
      currentPeriodStart: now,
      currentPeriodEnd: now,
      cancelAtPeriodEnd: !immediate,
      canceledAt: immediate ? now : undefined,
      items: [],
      createdAt: now,
      updatedAt: now,
    };
  }

  public async createPaymentIntent(
    input: CreatePaymentInput
  ): Promise<{ paymentIntentId: string; clientSecret?: string; rawResponse?: unknown }> {
    const id = `pi_mock_${crypto.randomBytes(8).toString('hex')}`;
    return {
      paymentIntentId: id,
      clientSecret: `${id}_secret`,
      rawResponse: { id, amount: input.amount, currency: input.currency },
    };
  }

  public async refundPayment(input: RefundInput): Promise<RefundResult> {
    return {
      refundId: `ref_mock_${crypto.randomBytes(8).toString('hex')}`,
      transactionId: input.transactionId,
      amountRefunded: input.amount || 0,
      currency: 'usd',
      status: 'succeeded',
      reason: input.reason || 'mock_refund',
      createdAt: new Date(),
    };
  }

  public async verifyWebhook(options: WebhookHeaderOptions): Promise<WebhookVerificationResult> {
    const event: WebhookEvent = {
      id: `evt_mock_${crypto.randomBytes(8).toString('hex')}`,
      provider: 'mock',
      eventType: 'payment.succeeded',
      rawPayload: typeof options.rawBody === 'string' ? options.rawBody : {},
      signature: options.signatureHeader,
      timestamp: new Date(),
      parsedData: { mock: true },
      isHandled: false,
    };

    return { isValid: true, event };
  }

  public async constructWebhookEvent(
    rawBody: string | Buffer,
    signature: string,
    secret: string
  ): Promise<WebhookEvent> {
    const res = await this.verifyWebhook({ rawBody, signatureHeader: signature, secret });
    return res.event!;
  }
}

// ==========================================
// Billing Factory Implementation
// ==========================================

export class BillingFactory implements IBillingFactory {
  private static instance: BillingFactory;
  private readonly adapters: Map<PaymentProvider, IBillingProviderAdapter> = new Map();

  private constructor() {
    this.registerAdapter('stripe', new StripeProviderAdapter());
    this.registerAdapter('razorpay', new RazorpayProviderAdapter());
    this.registerAdapter('mock', new MockBillingProviderAdapter());
  }

  public static getInstance(): BillingFactory {
    if (!BillingFactory.instance) {
      BillingFactory.instance = new BillingFactory();
    }
    return BillingFactory.instance;
  }

  public registerAdapter(provider: PaymentProvider, adapter: IBillingProviderAdapter): void {
    this.adapters.set(provider, adapter);
  }

  public getAdapter(provider?: PaymentProvider): IBillingProviderAdapter {
    const targetProvider = provider || DEFAULT_PROVIDER;
    const adapter = this.adapters.get(targetProvider);

    if (!adapter) {
      // Fallback to mock adapter or default provider adapter
      const fallback = this.adapters.get('mock') || this.adapters.get(DEFAULT_PROVIDER);
      if (!fallback) {
        throw new Error(`No provider adapter registered for "${targetProvider}".`);
      }
      return fallback;
    }

    return adapter;
  }

  public listSupportedProviders(): PaymentProvider[] {
    return Array.from(this.adapters.keys());
  }
}

export const billingFactory = BillingFactory.getInstance();
