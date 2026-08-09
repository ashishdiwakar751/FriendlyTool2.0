/**
 * Phase 11.4 — Subscription Engine
 * Subscription Types & DTOs
 * NodeNext compliant types for unified Subscription Engine.
 */

import type { PaymentProvider, SupportedCurrency } from '../billing.types.js';

export type PlanCode = 'free' | 'pro' | 'business' | 'enterprise';

export type SubscriptionBillingInterval = 'monthly' | 'yearly';

export type ExtendedSubscriptionStatus =
  | 'active'
  | 'canceled'
  | 'past_due'
  | 'unpaid'
  | 'trialing'
  | 'paused'
  | 'incomplete'
  | 'grace_period';

export interface PlanFeatureItem {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  limit?: number;
  unit?: string;
}

export interface PlanResourceLimits {
  maxProjects: number; // -1 for unlimited
  maxStorageBytes: number; // -1 for unlimited
  maxApiRequestsPerMonth: number; // -1 for unlimited
  [key: string]: number;
}

export interface SubscriptionPlanDTO {
  id: string;
  name: string;
  code: PlanCode;
  description: string;
  isActive: boolean;
  currency: SupportedCurrency;
  amountMonthly: number; // Smallest unit e.g. cents/paise
  amountYearly: number; // Smallest unit e.g. cents/paise
  trialDays: number;
  features: PlanFeatureItem[];
  limits: PlanResourceLimits;
  createdAt: Date;
  updatedAt: Date;
}

export interface SubscriptionItemRecord {
  id: string;
  planCode: PlanCode;
  interval: SubscriptionBillingInterval;
  quantity: number;
  unitPrice: number;
  currency: SupportedCurrency;
}

export interface SubscriptionRecord {
  id: string;
  userId: string;
  provider: PaymentProvider;
  providerSubscriptionId: string;
  providerCustomerId: string;
  planCode: PlanCode;
  billingInterval: SubscriptionBillingInterval;
  status: ExtendedSubscriptionStatus;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  canceledAt?: Date;
  trialStart?: Date;
  trialEnd?: Date;
  gracePeriodEnd?: Date;
  couponCode?: string;
  discountAmount?: number;
  taxAmount?: number;
  amountPaid?: number;
  currency: SupportedCurrency;
  items: SubscriptionItemRecord[];
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  subscriptionId: string;
  userId: string;
  provider: PaymentProvider;
  providerInvoiceId?: string;
  amount: number;
  currency: SupportedCurrency;
  status: 'draft' | 'open' | 'paid' | 'uncollectible' | 'void';
  dueDate?: Date;
  paidAt?: Date;
  pdfUrl?: string;
  lineItems: Array<{
    description: string;
    amount: number;
    quantity: number;
    unitPrice: number;
  }>;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface UsageRecord {
  id: string;
  subscriptionId: string;
  userId: string;
  metricName: string;
  consumedValue: number;
  limitValue: number; // -1 for unlimited
  periodStart: Date;
  periodEnd: Date;
  status: 'ok' | 'warning' | 'limit_exceeded';
  updatedAt: Date;
}

export type SubscriptionEventType =
  | 'created'
  | 'upgraded'
  | 'downgraded'
  | 'canceled'
  | 'resumed'
  | 'renewed'
  | 'coupon_applied'
  | 'grace_period_entered'
  | 'trial_started'
  | 'trial_ended';

export interface SubscriptionHistoryRecord {
  id: string;
  subscriptionId: string;
  userId: string;
  eventType: SubscriptionEventType;
  previousPlanCode?: PlanCode;
  newPlanCode?: PlanCode;
  details?: Record<string, unknown>;
  timestamp: Date;
}

// ==========================================
// Input DTOs
// ==========================================

export interface CreateSubscriptionDTO {
  planCode: PlanCode;
  billingInterval: SubscriptionBillingInterval;
  provider?: PaymentProvider;
  paymentMethodId?: string;
  couponCode?: string;
  trialDays?: number;
  metadata?: Record<string, unknown>;
}

export interface UpgradeSubscriptionDTO {
  newPlanCode: PlanCode;
  billingInterval?: SubscriptionBillingInterval;
  couponCode?: string;
  prorationBehavior?: 'always_invoice' | 'create_prorations' | 'none';
}

export interface DowngradeSubscriptionDTO {
  newPlanCode: PlanCode;
  immediate?: boolean;
  billingInterval?: SubscriptionBillingInterval;
}

export interface CancelSubscriptionDTO {
  immediate?: boolean;
  reason?: string;
}

export interface ResumeSubscriptionDTO {
  reason?: string;
}

export interface RenewSubscriptionDTO {
  paymentMethodId?: string;
  couponCode?: string;
}

export interface ApplyCouponDTO {
  couponCode: string;
}

// ==========================================
// Output / Public Response DTOs
// (Never expose provider secrets, internal billing configs)
// ==========================================

export interface PublicSubscriptionDTO {
  id: string;
  userId: string;
  provider: PaymentProvider;
  planCode: PlanCode;
  billingInterval: SubscriptionBillingInterval;
  status: ExtendedSubscriptionStatus;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  canceledAt?: Date;
  trialStart?: Date;
  trialEnd?: Date;
  gracePeriodEnd?: Date;
  couponCode?: string;
  discountAmount?: number;
  currency: SupportedCurrency;
  items: SubscriptionItemRecord[];
  createdAt: Date;
  updatedAt: Date;
}

export interface PublicInvoiceDTO {
  id: string;
  invoiceNumber: string;
  subscriptionId: string;
  provider: PaymentProvider;
  amount: number;
  currency: SupportedCurrency;
  status: string;
  dueDate?: Date;
  paidAt?: Date;
  pdfUrl?: string;
  lineItems: Array<{
    description: string;
    amount: number;
    quantity: number;
    unitPrice: number;
  }>;
  createdAt: Date;
}

export interface PublicMetricUsageDTO {
  consumed: number;
  limit: number;
  remaining: number;
  percentage: number;
  status: 'ok' | 'warning' | 'limit_exceeded';
}

export interface PublicUsageDTO {
  subscriptionId: string;
  userId: string;
  planCode: PlanCode;
  metrics: {
    projects: PublicMetricUsageDTO;
    storageBytes: PublicMetricUsageDTO;
    apiRequests: PublicMetricUsageDTO;
    [key: string]: PublicMetricUsageDTO;
  };
  periodStart: Date;
  periodEnd: Date;
  updatedAt: Date;
}

export interface SubscriptionProrationSummary {
  currentPlanCode: PlanCode;
  newPlanCode: PlanCode;
  billingInterval: SubscriptionBillingInterval;
  remainingDays: number;
  totalDaysInPeriod: number;
  unusedCredit: number;
  newPlanProratedCharge: number;
  netAmountDue: number;
  currency: SupportedCurrency;
}

export interface TrialEligibilityResult {
  eligible: boolean;
  trialDays: number;
  reason?: string;
}

export interface RenewalEligibilityResult {
  eligible: boolean;
  reason?: string;
}
