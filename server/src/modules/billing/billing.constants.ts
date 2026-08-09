/**
 * Phase 11.1 — Billing Foundation
 * Billing Constants
 * System constants for supported providers, currencies, default configurations, tax rates, and error codes.
 */

import {
  BillingInterval,
  CurrencyDetails,
  PaymentProvider,
  RetryConfig,
  SupportedCurrency,
  TaxRate,
} from './billing.types.js';

export const SUPPORTED_PROVIDERS: readonly PaymentProvider[] = [
  'stripe',
  'razorpay',
  'paypal',
  'mock',
] as const;

export const DEFAULT_PROVIDER: PaymentProvider = 'stripe';

export const SUPPORTED_CURRENCIES: Record<SupportedCurrency, CurrencyDetails> = {
  usd: { code: 'usd', symbol: '$', decimalPlaces: 2, minAmount: 50, name: 'US Dollar' },
  eur: { code: 'eur', symbol: '€', decimalPlaces: 2, minAmount: 50, name: 'Euro' },
  gbp: { code: 'gbp', symbol: '£', decimalPlaces: 2, minAmount: 30, name: 'British Pound' },
  inr: { code: 'inr', symbol: '₹', decimalPlaces: 2, minAmount: 100, name: 'Indian Rupee' },
  cad: { code: 'cad', symbol: 'CA$', decimalPlaces: 2, minAmount: 50, name: 'Canadian Dollar' },
  aud: { code: 'aud', symbol: 'A$', decimalPlaces: 2, minAmount: 50, name: 'Australian Dollar' },
  jpy: { code: 'jpy', symbol: '¥', decimalPlaces: 0, minAmount: 50, name: 'Japanese Yen' },
};

export const DEFAULT_CURRENCY: SupportedCurrency = 'usd';

export const BILLING_INTERVALS: readonly BillingInterval[] = [
  'monthly',
  'yearly',
  'quarterly',
  'weekly',
  'one_time',
] as const;

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  initialDelayMs: 1000,
  maxDelayMs: 10000,
  backoffFactor: 2,
};

export const DEFAULT_TAX_RATES: Record<string, Partial<TaxRate>> = {
  US: { name: 'US Sales Tax', percentage: 0, type: 'sales_tax', isInclusive: false },
  IN: { name: 'India GST', percentage: 18, type: 'gst', isInclusive: false },
  EU: { name: 'EU VAT Standard', percentage: 20, type: 'vat', isInclusive: false },
  GB: { name: 'UK VAT Standard', percentage: 20, type: 'vat', isInclusive: false },
  CA: { name: 'Canada GST/HST', percentage: 13, type: 'gst', isInclusive: false },
  AU: { name: 'Australia GST', percentage: 10, type: 'gst', isInclusive: false },
};

export const PLAN_TIERS = ['free', 'starter', 'pro', 'enterprise'] as const;

export const BILLING_ERROR_CODES = {
  INVALID_PROVIDER: 'BILLING_INVALID_PROVIDER',
  PROVIDER_NOT_CONFIGURED: 'BILLING_PROVIDER_NOT_CONFIGURED',
  INVALID_CURRENCY: 'BILLING_INVALID_CURRENCY',
  INVALID_AMOUNT: 'BILLING_INVALID_AMOUNT',
  INVALID_COUPON: 'BILLING_INVALID_COUPON',
  EXPIRED_COUPON: 'BILLING_EXPIRED_COUPON',
  COUPON_LIMIT_REACHED: 'BILLING_COUPON_LIMIT_REACHED',
  WEBHOOK_VERIFICATION_FAILED: 'BILLING_WEBHOOK_VERIFICATION_FAILED',
  PAYMENT_FAILED: 'BILLING_PAYMENT_FAILED',
  SUBSCRIPTION_ERROR: 'BILLING_SUBSCRIPTION_ERROR',
  RETRY_EXHAUSTED: 'BILLING_RETRY_EXHAUSTED',
} as const;
