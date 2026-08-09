/**
 * Phase 11.1 — Billing Foundation
 * Billing Interfaces
 * Contracts for Billing Provider Adapters, Factory, and Service abstraction.
 */

import {
  BillingPlan,
  CalculateProrationInput,
  CalculateTaxInput,
  Coupon,
  CouponValidationResult,
  CreateInvoiceInput,
  CreatePaymentInput,
  CreateSubscriptionInput,
  Discount,
  Invoice,
  PaymentProvider,
  ProrationResult,
  RefundInput,
  RefundResult,
  RetryConfig,
  RetryPolicyResult,
  Subscription,
  SupportedCurrency,
  TaxCalculationResult,
  ValidateCouponInput,
  WebhookEvent,
  WebhookHeaderOptions,
  WebhookVerificationResult,
} from './billing.types.js';

/**
 * Contract for individual Billing Provider Adapters (Stripe, Razorpay, Mock, etc.)
 */
export interface IBillingProviderAdapter {
  readonly provider: PaymentProvider;
  isConfigured(): boolean;
  createCustomer(userId: string, email: string, name?: string): Promise<string>;
  createSubscription(input: CreateSubscriptionInput): Promise<Subscription>;
  cancelSubscription(subscriptionId: string, immediate?: boolean): Promise<Subscription>;
  createPaymentIntent(
    input: CreatePaymentInput
  ): Promise<{ paymentIntentId: string; clientSecret?: string; rawResponse?: unknown }>;
  refundPayment(input: RefundInput): Promise<RefundResult>;
  verifyWebhook(options: WebhookHeaderOptions): Promise<WebhookVerificationResult>;
  constructWebhookEvent(
    rawBody: string | Buffer,
    signature: string,
    secret: string
  ): Promise<WebhookEvent>;
}

/**
 * Contract for Billing Factory managing provider instances
 */
export interface IBillingFactory {
  getAdapter(provider?: PaymentProvider): IBillingProviderAdapter;
  registerAdapter(provider: PaymentProvider, adapter: IBillingProviderAdapter): void;
  listSupportedProviders(): PaymentProvider[];
}

/**
 * Contract for Reusable Billing Foundation Service
 */
export interface IBillingService {
  calculatePlanTotals(
    plan: BillingPlan,
    coupon?: Coupon,
    taxRatePercentage?: number
  ): { subtotal: number; discount: number; tax: number; total: number };

  calculateProration(input: CalculateProrationInput): ProrationResult;
  calculateNextBillingDate(startDate: Date, interval: string): Date;

  calculateInvoiceTotals(
    lineItems: Array<{ unitPrice: number; quantity: number }>,
    coupon?: Coupon,
    taxRatePercentage?: number
  ): { subtotal: number; discountAmount: number; taxAmount: number; total: number };

  validateCoupon(input: ValidateCouponInput, coupon: Coupon): CouponValidationResult;
  calculateDiscount(amount: number, coupon: Coupon): Discount;

  calculateTax(input: CalculateTaxInput): TaxCalculationResult;

  formatCurrencyAmount(amount: number, currency: SupportedCurrency): string;
  convertCurrencyAmount(
    amount: number,
    from: SupportedCurrency,
    to: SupportedCurrency,
    exchangeRates?: Record<string, number>
  ): number;

  parseWebhookEvent(
    rawBody: string | Buffer,
    signature: string,
    secret: string,
    provider: PaymentProvider
  ): Promise<WebhookEvent>;

  executeWithRetry<T>(
    operation: () => Promise<T>,
    customRetryConfig?: Partial<RetryConfig>
  ): Promise<RetryPolicyResult<T>>;
}
