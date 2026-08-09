/**
 * Phase 11.2 — Razorpay Integration
 * Razorpay Interface Contracts
 * Contracts for Razorpay Repository, Service, and Controller layers.
 */

import type { Request, Response, NextFunction } from 'express';
import type {
  Invoice,
  InvoiceStatus,
  PaymentStatus,
  PaymentTransaction,
  SupportedCurrency,
} from '../billing.types.js';
import type {
  RazorpayOrder,
  RazorpayOrderInput,
  RazorpayPaymentDetails,
  RazorpayPaymentVerificationResult,
  RazorpayPublicOrderDTO,
  RazorpayRefundInput,
  RazorpayRefundResult,
  RazorpayVerifyPaymentInput,
} from './razorpay.types.js';

/**
 * Razorpay Database Repository Contract
 * Database ONLY. Payment, Invoice, Transaction, History. No business logic.
 */
export interface IRazorpayRepository {
  createPaymentRecord(data: Partial<PaymentTransaction>): Promise<PaymentTransaction>;
  findPaymentById(id: string): Promise<PaymentTransaction | null>;
  findPaymentByProviderId(providerTransactionId: string): Promise<PaymentTransaction | null>;
  updatePaymentStatus(
    id: string,
    status: PaymentStatus,
    providerTransactionId?: string,
    failureReason?: string,
    metadata?: Record<string, unknown>
  ): Promise<PaymentTransaction | null>;

  createInvoiceRecord(data: Partial<Invoice>): Promise<Invoice>;
  findInvoiceById(id: string): Promise<Invoice | null>;
  updateInvoiceStatus(id: string, status: InvoiceStatus, paidAt?: Date): Promise<Invoice | null>;

  createTransactionRecord(data: Partial<PaymentTransaction>): Promise<PaymentTransaction>;
  createHistoryRecord(data: {
    userId: string;
    action: string;
    details?: Record<string, unknown>;
    status: string;
    ip?: string;
  }): Promise<unknown>;

  findUserTransactions(userId: string, limit?: number): Promise<PaymentTransaction[]>;
}

/**
 * Razorpay Business Logic Service Contract
 * Reuses Billing Foundation, Storage, History, Execution, Download, Auth engines.
 */
export interface IRazorpayService {
  createOrder(
    input: RazorpayOrderInput
  ): Promise<{ order: RazorpayOrder; publicOrder: RazorpayPublicOrderDTO }>;
  verifyPaymentSignature(
    input: RazorpayVerifyPaymentInput
  ): Promise<RazorpayPaymentVerificationResult>;
  capturePayment(
    paymentId: string,
    amount: number,
    currency?: SupportedCurrency | 'INR' | 'inr'
  ): Promise<RazorpayPaymentDetails>;
  refundPayment(input: RazorpayRefundInput): Promise<RazorpayRefundResult>;
  fetchPaymentDetails(paymentId: string): Promise<RazorpayPaymentDetails>;
  normalizeProviderResponse(raw: unknown): RazorpayPaymentDetails;
  verifyWebhookSignature(rawBody: string | Buffer, signature: string): Promise<boolean>;
  processWebhook(
    rawBody: string | Buffer,
    signature: string
  ): Promise<{ success: boolean; eventType: string; eventId?: string }>;
  executeWithRetry<T>(operation: () => Promise<T>): Promise<T>;
}

/**
 * Razorpay Express Controller Contract
 */
export interface IRazorpayController {
  createOrder(req: Request, res: Response, next: NextFunction): Promise<void>;
  verifyPayment(req: Request, res: Response, next: NextFunction): Promise<void>;
  refundPayment(req: Request, res: Response, next: NextFunction): Promise<void>;
  getPayment(req: Request, res: Response, next: NextFunction): Promise<void>;
  handleWebhook(req: Request, res: Response, next: NextFunction): Promise<void>;
}
