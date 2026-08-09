/**
 * Phase 11.3 — Stripe Integration
 * Stripe Types, Enums & Interfaces
 * Pure TypeScript types for Stripe Payment Intents, Checkout Sessions,
 * Subscriptions, Invoices, Refunds, Customers, and Webhook payloads.
 */

import type { SupportedCurrency } from '../billing.types.js';

// ==========================================
// Stripe Credentials & Configuration
// ==========================================

export interface StripeConfig {
  apiKey: string;
  webhookSecret: string;
  apiVersion?: string;
}

// ==========================================
// Payment Intent Models
// ==========================================

export interface StripePaymentIntentInput {
  /**
   * Amount in smallest currency unit (e.g. Cents for USD: 100 = $1.00)
   */
  amount: number;
  currency?: SupportedCurrency;
  customerId?: string;
  paymentMethodId?: string;
  description?: string;
  receiptEmail?: string;
  metadata?: Record<string, string>;
  userId?: string;
  setupFutureUsage?: 'off_session' | 'on_session';
}

export interface StripePaymentDetails {
  id: string;
  entity: 'payment_intent';
  amount: number;
  currency: SupportedCurrency;
  status: 'requires_payment_method' | 'requires_confirmation' | 'requires_action' | 'processing' | 'succeeded' | 'canceled';
  clientSecret?: string;
  customerId?: string;
  paymentMethodId?: string;
  description?: string;
  receiptEmail?: string;
  createdAt: number;
  metadata?: Record<string, unknown>;
}

// ==========================================
// Checkout Session Models
// ==========================================

export interface StripeCheckoutLineItem {
  priceId?: string;
  name?: string;
  amount?: number;
  currency?: SupportedCurrency;
  quantity: number;
}

export interface StripeCheckoutSessionInput {
  customerId?: string;
  customerEmail?: string;
  successUrl: string;
  cancelUrl: string;
  lineItems: StripeCheckoutLineItem[];
  mode?: 'payment' | 'subscription';
  userId?: string;
  metadata?: Record<string, string>;
}

export interface StripeCheckoutSessionDTO {
  id: string;
  url: string;
  status: 'open' | 'complete' | 'expired';
  paymentStatus: 'paid' | 'unpaid' | 'no_payment_required';
  customerId?: string;
  subscriptionId?: string;
  mode: 'payment' | 'subscription';
  createdAt: number;
}

// ==========================================
// Customer & Payment Method Models
// ==========================================

export interface StripeCustomerInput {
  email: string;
  name?: string;
  phone?: string;
  paymentMethodId?: string;
  userId?: string;
  metadata?: Record<string, string>;
}

export interface StripeCustomerDTO {
  id: string;
  email: string;
  name?: string;
  phone?: string;
  defaultPaymentMethodId?: string;
  userId?: string;
  createdAt: number;
}

export interface StripeAttachPaymentMethodInput {
  customerId: string;
  paymentMethodId: string;
  makeDefault?: boolean;
  userId?: string;
}

// ==========================================
// Subscription Models
// ==========================================

export interface StripeSubscriptionInput {
  customerId: string;
  priceId: string;
  paymentMethodId?: string;
  couponCode?: string;
  trialDays?: number;
  metadata?: Record<string, string>;
  userId?: string;
}

export interface StripeSubscriptionDTO {
  id: string;
  customerId: string;
  priceId: string;
  status: 'active' | 'canceled' | 'past_due' | 'unpaid' | 'trialing' | 'incomplete';
  currentPeriodStart: number;
  currentPeriodEnd: number;
  cancelAtPeriodEnd: boolean;
  canceledAt?: number;
  createdAt: number;
}

// ==========================================
// Invoice Models
// ==========================================

export interface StripeInvoiceDTO {
  id: string;
  invoiceNumber: string;
  customerId?: string;
  subscriptionId?: string;
  amountDue: number;
  amountPaid: number;
  amountRemaining: number;
  currency: SupportedCurrency;
  status: 'draft' | 'open' | 'paid' | 'uncollectible' | 'void';
  pdfUrl?: string;
  createdAt: number;
}

// ==========================================
// Refund Models
// ==========================================

export interface StripeRefundInput {
  paymentIntentId: string;
  amount?: number; // Smallest unit for partial refund
  reason?: 'duplicate' | 'fraudulent' | 'requested_by_customer';
  userId?: string;
  metadata?: Record<string, string>;
}

export interface StripeRefundDTO {
  id: string;
  paymentIntentId: string;
  amount: number;
  currency: SupportedCurrency;
  status: 'pending' | 'succeeded' | 'failed' | 'canceled';
  reason?: string;
  createdAt: number;
}

// ==========================================
// Webhook Payload Model
// ==========================================

export interface StripeWebhookPayload {
  id: string;
  object: 'event';
  type: string;
  data: {
    object: Record<string, any>;
  };
  created: number;
  livemode: boolean;
}

// ==========================================
// Safe Public DTO Models (Secrets Stripped)
// ==========================================

export interface StripePublicPaymentIntentDTO {
  id: string;
  amount: number;
  currency: SupportedCurrency;
  status: string;
  clientSecret?: string;
  createdAt: number;
}

export interface StripePublicCheckoutDTO {
  id: string;
  url: string;
  status: string;
  paymentStatus: string;
}
