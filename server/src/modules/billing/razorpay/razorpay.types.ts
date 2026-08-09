/**
 * Phase 11.2 — Razorpay Integration
 * Razorpay Types, Enums & Interfaces
 * Pure TypeScript types for Razorpay Orders, Payments, Verification, Refunds, and Webhooks.
 */

import { SupportedCurrency } from '../billing.types.js';

// ==========================================
// Razorpay Credentials & Configuration
// ==========================================

export interface RazorpayConfig {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
}

// ==========================================
// Order Input & Entity Models
// ==========================================

export interface RazorpayOrderInput {
  /**
   * Amount in smallest currency unit (e.g. Paise for INR: 100 paise = 1 INR)
   */
  amount: number;
  currency?: SupportedCurrency | 'INR' | 'inr';
  receipt: string;
  notes?: Record<string, string>;
  userId?: string;
  description?: string;
  lineItems?: Array<{
    description: string;
    unitPrice: number;
    quantity: number;
  }>;
}

export interface RazorpayOrder {
  id: string;
  entity: 'order';
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string;
  status: 'created' | 'attempted' | 'paid';
  attempts: number;
  notes: Record<string, string>;
  created_at: number;
}

// ==========================================
// Payment Verification Models
// ==========================================

export interface RazorpayVerifyPaymentInput {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  userId?: string;
  invoiceId?: string;
}

export interface RazorpayPaymentVerificationResult {
  isVerified: boolean;
  orderId: string;
  paymentId: string;
  signatureValid: boolean;
  status: string;
  payment?: RazorpayPaymentDetails;
}

// ==========================================
// Refund Models
// ==========================================

export interface RazorpayRefundInput {
  paymentId: string;
  amount?: number; // Smallest unit (paise) for partial refund
  reason?: string;
  notes?: Record<string, string>;
  userId?: string;
}

export interface RazorpayRefundResult {
  refundId: string;
  paymentId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'processed' | 'failed';
  createdAt: Date;
  rawResponse?: unknown;
}

// ==========================================
// Normalized Razorpay Payment Details
// ==========================================

export interface RazorpayPaymentDetails {
  id: string;
  entity: 'payment';
  amount: number;
  currency: string;
  status: 'created' | 'authorized' | 'captured' | 'refunded' | 'failed';
  order_id?: string;
  invoice_id?: string;
  method: 'card' | 'netbanking' | 'wallet' | 'upi' | string;
  card?: {
    id?: string;
    last4?: string;
    network?: string;
    type?: string;
  };
  bank?: string;
  wallet?: string;
  vpa?: string;
  email?: string;
  contact?: string;
  fee?: number;
  tax?: number;
  error_code?: string;
  error_description?: string;
  created_at: number;
  metadata?: Record<string, unknown>;
}

// ==========================================
// Webhook Payload Model
// ==========================================

export interface RazorpayWebhookPayload {
  entity: 'event';
  account_id: string;
  event: string;
  contains: string[];
  payload: Record<string, any>;
  created_at: number;
}

// ==========================================
// Safe Public DTO Models (Secrets Stripped)
// ==========================================

export interface RazorpayPublicOrderDTO {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
  keyId: string; // Public Key ID required by frontend Razorpay checkout modal
  createdAt: number;
}

export interface RazorpayPublicPaymentDTO {
  id: string;
  amount: number;
  currency: string;
  status: string;
  orderId?: string;
  method: string;
  createdAt: number;
}
