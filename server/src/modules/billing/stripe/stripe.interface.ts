/**
 * Phase 11.3 — Stripe Integration
 * Stripe Interface Contracts
 * Contracts for Stripe Repository, Service, and Controller layers.
 */

import type { Request, Response, NextFunction } from 'express';
import type {
  Invoice,
  InvoiceStatus,
  PaymentStatus,
  PaymentTransaction,
  Subscription,
  SubscriptionStatus,
} from '../billing.types.js';
import type {
  StripeAttachPaymentMethodInput,
  StripeCheckoutSessionDTO,
  StripeCheckoutSessionInput,
  StripeCustomerDTO,
  StripeCustomerInput,
  StripeInvoiceDTO,
  StripePaymentDetails,
  StripePaymentIntentInput,
  StripePublicPaymentIntentDTO,
  StripeRefundDTO,
  StripeRefundInput,
  StripeSubscriptionDTO,
  StripeSubscriptionInput,
} from './stripe.types.js';

/**
 * Stripe Database Repository Contract
 * Database ONLY. Payment, Invoice, Subscription, Customer, Transaction, History. No business logic.
 */
export interface IStripeRepository {
  createCustomerRecord(data: {
    userId: string;
    providerCustomerId: string;
    email: string;
    name?: string;
    defaultPaymentMethodId?: string;
    metadata?: Record<string, unknown>;
  }): Promise<StripeCustomerDTO>;

  findCustomerById(id: string): Promise<StripeCustomerDTO | null>;
  findCustomerByUserId(userId: string): Promise<StripeCustomerDTO | null>;
  updateCustomerRecord(
    id: string,
    data: Partial<{ email: string; name: string; defaultPaymentMethodId: string; metadata: Record<string, unknown> }>
  ): Promise<StripeCustomerDTO | null>;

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
  findInvoiceByProviderId(providerInvoiceId: string): Promise<Invoice | null>;
  updateInvoiceStatus(id: string, status: InvoiceStatus, paidAt?: Date): Promise<Invoice | null>;

  createSubscriptionRecord(data: Partial<Subscription>): Promise<Subscription>;
  findSubscriptionById(id: string): Promise<Subscription | null>;
  findSubscriptionByProviderId(providerSubscriptionId: string): Promise<Subscription | null>;
  updateSubscriptionStatus(
    id: string,
    status: SubscriptionStatus,
    cancelAtPeriodEnd?: boolean,
    canceledAt?: Date
  ): Promise<Subscription | null>;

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
 * Stripe Business Logic Service Contract
 * Reuses Billing Foundation, Storage, History, Execution, Download, Auth engines.
 */
export interface IStripeService {
  createPaymentIntent(
    input: StripePaymentIntentInput
  ): Promise<{ paymentIntent: StripePaymentDetails; publicDTO: StripePublicPaymentIntentDTO }>;
  createCheckoutSession(input: StripeCheckoutSessionInput): Promise<StripeCheckoutSessionDTO>;
  createCustomer(input: StripeCustomerInput): Promise<StripeCustomerDTO>;
  attachPaymentMethod(input: StripeAttachPaymentMethodInput): Promise<StripeCustomerDTO>;
  createSubscription(input: StripeSubscriptionInput): Promise<StripeSubscriptionDTO>;
  cancelSubscription(subscriptionId: string, userId?: string): Promise<StripeSubscriptionDTO>;
  createRefund(input: StripeRefundInput): Promise<StripeRefundDTO>;
  retrievePayment(paymentIntentId: string): Promise<StripePaymentDetails>;
  retrieveInvoice(invoiceId: string): Promise<StripeInvoiceDTO>;
  normalizeProviderResponse(raw: unknown, type?: string): any;
  verifyWebhookSignature(rawBody: string | Buffer, signature: string): Promise<boolean>;
  processWebhook(
    rawBody: string | Buffer,
    signature: string
  ): Promise<{ success: boolean; eventType: string; eventId?: string }>;
  executeWithRetry<T>(operation: () => Promise<T>): Promise<T>;
}

/**
 * Stripe Express Controller Contract
 */
export interface IStripeController {
  createPaymentIntent(req: Request, res: Response, next: NextFunction): Promise<void>;
  createCheckoutSession(req: Request, res: Response, next: NextFunction): Promise<void>;
  createCustomer(req: Request, res: Response, next: NextFunction): Promise<void>;
  createSubscription(req: Request, res: Response, next: NextFunction): Promise<void>;
  cancelSubscription(req: Request, res: Response, next: NextFunction): Promise<void>;
  createRefund(req: Request, res: Response, next: NextFunction): Promise<void>;
  getPayment(req: Request, res: Response, next: NextFunction): Promise<void>;
  getInvoice(req: Request, res: Response, next: NextFunction): Promise<void>;
  handleWebhook(req: Request, res: Response, next: NextFunction): Promise<void>;
}
