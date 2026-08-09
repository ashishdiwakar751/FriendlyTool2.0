/**
 * Phase 11.1 — Billing Foundation
 * Billing Types & Enums
 * Pure TypeScript interfaces, types, and domain models for Billing Foundation.
 */

// ==========================================
// Provider & Currency Types
// ==========================================

export type PaymentProvider = 'stripe' | 'razorpay' | 'paypal' | 'mock';

export type SupportedCurrency = 'usd' | 'eur' | 'gbp' | 'inr' | 'cad' | 'aud' | 'jpy';

export interface CurrencyDetails {
  code: SupportedCurrency;
  symbol: string;
  decimalPlaces: number;
  minAmount: number;
  name: string;
}

export type BillingInterval = 'monthly' | 'yearly' | 'quarterly' | 'weekly' | 'one_time';

// ==========================================
// Plan Domain Models
// ==========================================

export interface PlanFeature {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  limit?: number;
  unit?: string;
}

export interface PlanLimits {
  maxProjects?: number;
  maxStorageBytes?: number;
  maxUsers?: number;
  maxApiRequestsPerMonth?: number;
  [key: string]: number | undefined;
}

export interface BillingPlan {
  id: string;
  name: string;
  code: string;
  description?: string;
  isActive: boolean;
  currency: SupportedCurrency;
  amount: number; // Smallest currency unit (e.g. cents, paise)
  interval: BillingInterval;
  trialDays?: number;
  features: PlanFeature[];
  limits: PlanLimits;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePlanInput {
  name: string;
  code: string;
  description?: string;
  currency: SupportedCurrency;
  amount: number;
  interval: BillingInterval;
  trialDays?: number;
  features?: PlanFeature[];
  limits?: PlanLimits;
  metadata?: Record<string, unknown>;
}

export interface UpdatePlanInput {
  name?: string;
  description?: string;
  isActive?: boolean;
  amount?: number;
  trialDays?: number;
  features?: PlanFeature[];
  limits?: PlanLimits;
  metadata?: Record<string, unknown>;
}

// ==========================================
// Subscription Domain Models
// ==========================================

export type SubscriptionStatus =
  | 'active'
  | 'canceled'
  | 'past_due'
  | 'unpaid'
  | 'trialing'
  | 'paused'
  | 'incomplete';

export interface SubscriptionItem {
  id: string;
  planId: string;
  quantity: number;
  unitPrice: number;
  currency: SupportedCurrency;
}

export interface Subscription {
  id: string;
  userId: string;
  provider: PaymentProvider;
  providerSubscriptionId: string;
  providerCustomerId: string;
  planId: string;
  status: SubscriptionStatus;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  canceledAt?: Date;
  trialStart?: Date;
  trialEnd?: Date;
  items: SubscriptionItem[];
  couponCode?: string;
  taxRateId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateSubscriptionInput {
  userId: string;
  provider: PaymentProvider;
  planId: string;
  paymentMethodId?: string;
  couponCode?: string;
  taxRateId?: string;
  quantity?: number;
  trialDays?: number;
  metadata?: Record<string, unknown>;
}

export interface UpdateSubscriptionInput {
  planId?: string;
  quantity?: number;
  couponCode?: string;
  cancelAtPeriodEnd?: boolean;
  metadata?: Record<string, unknown>;
}

export interface CalculateProrationInput {
  currentPlanAmount: number;
  newPlanAmount: number;
  periodStart: Date;
  periodEnd: Date;
  changeDate?: Date;
}

export interface ProrationResult {
  unusedAmount: number;
  remainingDays: number;
  totalDaysInPeriod: number;
  proratedCredit: number;
  newPlanProratedCharge: number;
  netProratedAmount: number;
}

// ==========================================
// Invoice Domain Models
// ==========================================

export type InvoiceStatus = 'draft' | 'open' | 'paid' | 'uncollectible' | 'void';

export interface InvoiceLineItem {
  id: string;
  description: string;
  amount: number;
  quantity: number;
  unitPrice: number;
  currency: SupportedCurrency;
  metadata?: Record<string, unknown>;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  userId: string;
  subscriptionId?: string;
  provider: PaymentProvider;
  providerInvoiceId?: string;
  status: InvoiceStatus;
  currency: SupportedCurrency;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  amountPaid: number;
  amountDue: number;
  dueDate?: Date;
  paidAt?: Date;
  pdfUrl?: string;
  lineItems: InvoiceLineItem[];
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateInvoiceInput {
  userId: string;
  provider: PaymentProvider;
  subscriptionId?: string;
  currency: SupportedCurrency;
  lineItems: Array<Omit<InvoiceLineItem, 'id'>>;
  couponCode?: string;
  taxRatePercentage?: number;
  dueDate?: Date;
  metadata?: Record<string, unknown>;
}

// ==========================================
// Payment Domain Models
// ==========================================

export type PaymentStatus =
  | 'pending'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'canceled'
  | 'refunded'
  | 'partially_refunded';

export type PaymentMethodType = 'card' | 'bank_transfer' | 'upi' | 'wallet' | 'paypal';

export interface PaymentMethod {
  id: string;
  provider: PaymentProvider;
  providerMethodId: string;
  type: PaymentMethodType;
  isDefault: boolean;
  last4?: string;
  brand?: string;
  expiryMonth?: number;
  expiryYear?: number;
}

export interface PaymentTransaction {
  id: string;
  userId: string;
  invoiceId?: string;
  provider: PaymentProvider;
  providerTransactionId: string;
  amount: number;
  currency: SupportedCurrency;
  status: PaymentStatus;
  paymentMethod: PaymentMethodType;
  failureReason?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

export interface CreatePaymentInput {
  userId: string;
  provider: PaymentProvider;
  amount: number;
  currency: SupportedCurrency;
  invoiceId?: string;
  paymentMethodId?: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

export interface RefundInput {
  transactionId: string;
  amount?: number; // Optional partial refund
  reason?: string;
  metadata?: Record<string, unknown>;
}

export interface RefundResult {
  refundId: string;
  transactionId: string;
  amountRefunded: number;
  currency: SupportedCurrency;
  status: 'succeeded' | 'failed' | 'pending';
  reason?: string;
  createdAt: Date;
}

// ==========================================
// Coupon & Discount Domain Models
// ==========================================

export type CouponType = 'percentage' | 'fixed_amount';

export interface Coupon {
  id: string;
  code: string;
  name: string;
  type: CouponType;
  amountOff?: number;
  percentOff?: number;
  currency?: SupportedCurrency;
  durationMonths?: number;
  maxRedemptions?: number;
  redemptionsCount: number;
  validFrom?: Date;
  validUntil?: Date;
  isActive: boolean;
  createdAt: Date;
}

export interface Discount {
  couponId: string;
  code: string;
  type: CouponType;
  amountOff?: number;
  percentOff?: number;
  calculatedDiscountAmount: number;
}

export interface CreateCouponInput {
  code: string;
  name: string;
  type: CouponType;
  amountOff?: number;
  percentOff?: number;
  currency?: SupportedCurrency;
  durationMonths?: number;
  maxRedemptions?: number;
  validFrom?: Date;
  validUntil?: Date;
}

export interface ValidateCouponInput {
  code: string;
  amount: number;
  currency: SupportedCurrency;
}

export interface CouponValidationResult {
  isValid: boolean;
  coupon?: Coupon;
  discountAmount: number;
  error?: string;
}

// ==========================================
// Tax Domain Models
// ==========================================

export type TaxRateType = 'vat' | 'gst' | 'sales_tax' | 'custom';

export interface TaxRate {
  id: string;
  name: string;
  percentage: number;
  type: TaxRateType;
  countryCode?: string;
  stateCode?: string;
  isInclusive: boolean;
  isActive: boolean;
}

export interface CalculateTaxInput {
  amount: number;
  currency: SupportedCurrency;
  taxRatePercentage: number;
  isInclusive?: boolean;
  countryCode?: string;
  stateCode?: string;
}

export interface TaxCalculationResult {
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
  effectiveRatePercentage: number;
}

// ==========================================
// Webhook Abstraction Models
// ==========================================

export type WebhookEventType =
  | 'payment.succeeded'
  | 'payment.failed'
  | 'subscription.created'
  | 'subscription.updated'
  | 'subscription.canceled'
  | 'invoice.paid'
  | 'invoice.payment_failed'
  | string;

export interface WebhookEvent {
  id: string;
  provider: PaymentProvider;
  eventType: WebhookEventType;
  rawPayload: string | Record<string, unknown>;
  signature: string;
  timestamp: Date;
  parsedData: Record<string, unknown>;
  isHandled: boolean;
}

export interface WebhookHeaderOptions {
  signatureHeader: string;
  secret: string;
  rawBody: string | Buffer;
}

export interface WebhookVerificationResult {
  isValid: boolean;
  event?: WebhookEvent;
  error?: string;
}

// ==========================================
// Retry Policy & Provider Config Models
// ==========================================

export interface RetryConfig {
  maxAttempts: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffFactor: number;
}

export interface RetryAttempt {
  attemptNumber: number;
  timestamp: Date;
  error?: string;
  durationMs: number;
}

export interface RetryPolicyResult<T> {
  success: boolean;
  data?: T;
  attempts: RetryAttempt[];
  error?: Error;
}

export interface StripeConfig {
  apiKey: string;
  webhookSecret: string;
  apiVersion?: string;
}

export interface RazorpayConfig {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
}

export interface BillingProviderConfig {
  provider: PaymentProvider;
  stripe?: StripeConfig;
  razorpay?: RazorpayConfig;
  retryConfig?: RetryConfig;
}
