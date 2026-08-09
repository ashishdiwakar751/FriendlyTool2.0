/**
 * Phase 11.5 — Billing UI
 * Billing Types Definition
 */

export type BillingCycle = 'monthly' | 'yearly';

export type PlanId = 'free' | 'starter' | 'pro' | 'enterprise';

export type PaymentProvider = 'stripe' | 'razorpay';

export type SubscriptionStatus =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'grace_period'
  | 'canceled'
  | 'expired';

export interface PlanLimits {
  storageGB: number;
  monthlyOcrPages: number;
  monthlyPdfConversions: number;
  aiTokensPerMonth: number;
  apiRateLimitPerMin: number;
}

export interface PlanTier {
  id: PlanId;
  name: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number; // Annual pricing per month
  currency: string;
  features: string[];
  isPopular?: boolean;
  isCustom?: boolean;
  limits: PlanLimits;
}

export interface AppliedCoupon {
  code: string;
  discountDisplay: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  appliedAt: string;
}

export interface SubscriptionDetails {
  id: string;
  userId: string;
  planId: PlanId;
  planName: string;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  provider: PaymentProvider;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  canceledAt?: string;
  trialStart?: string;
  trialEnd?: string;
  gracePeriodEnd?: string;
  amount: number;
  currency: string;
  paymentMethodId?: string;
  appliedCoupon?: AppliedCoupon;
  nextBillingDate: string;
  renewalDate: string;
  autoRenew: boolean;
}

export interface UsageMetrics {
  storageMBUsed: number;
  storageMBTotal: number;
  ocrPagesUsed: number;
  ocrPagesTotal: number;
  pdfConversionsUsed: number;
  pdfConversionsTotal: number;
  aiTokensUsed: number;
  aiTokensTotal: number;
  apiRequestsUsed: number;
  apiRequestsTotal: number;
  lastResetDate: string;
}

export interface PaymentMethod {
  id: string;
  provider: PaymentProvider;
  type: 'card' | 'upi' | 'netbanking' | 'wallet';
  cardBrand?: string;
  last4?: string;
  expMonth?: number;
  expYear?: number;
  upiId?: string;
  bankName?: string;
  isDefault: boolean;
  createdAt: string;
}

export interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  subscriptionId: string;
  amount: number;
  taxAmount: number;
  discountAmount: number;
  currency: string;
  status: 'paid' | 'pending' | 'failed' | 'refunded';
  issueDate: string;
  dueDate: string;
  pdfUrl?: string;
  provider: PaymentProvider;
  paymentMethodSummary: string;
}

export type BillingHistoryEventType =
  | 'upgrade'
  | 'downgrade'
  | 'renewal'
  | 'cancellation'
  | 'resumption'
  | 'payment_success'
  | 'payment_failed'
  | 'coupon_applied'
  | 'refund';

export interface BillingHistoryItem {
  id: string;
  type: BillingHistoryEventType;
  description: string;
  timestamp: string;
  amount?: number;
  currency?: string;
  status: 'success' | 'pending' | 'failed';
  metadata?: Record<string, unknown>;
}

export interface Coupon {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  currency?: string;
  valid: boolean;
  description: string;
  expiresAt?: string;
}

export type BillingTab = 'overview' | 'plans' | 'payment-methods' | 'invoices' | 'history' | 'usage';

export interface CheckoutSessionPayload {
  planId: PlanId;
  billingCycle: BillingCycle;
  provider: PaymentProvider;
  couponCode?: string;
}

export interface UpgradePlanResult {
  success: boolean;
  subscription: SubscriptionDetails;
  checkoutUrl?: string;
  razorpayOrderId?: string;
  message: string;
}
