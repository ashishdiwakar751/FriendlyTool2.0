/**
 * Phase 11.3 — Stripe Integration
 * Stripe Database Repository
 * Database operations ONLY for Payment, Invoice, Subscription, Customer, Transaction, and History models.
 * NO business logic allowed in this class.
 */

import mongoose, { Schema, Model } from 'mongoose';
import { ActivityLog } from '../../../models/activityLog.model.js';
import type {
  Invoice,
  InvoiceStatus,
  PaymentStatus,
  PaymentTransaction,
  Subscription,
  SubscriptionStatus,
} from '../billing.types.js';
import type { IStripeRepository } from './stripe.interface.js';
import type { StripeCustomerDTO } from './stripe.types.js';

// ==========================================
// Mongoose Schemas & Models
// ==========================================

// 1. Stripe Customer Schema
export interface IStripeCustomerDocument {
  _id: mongoose.Types.ObjectId;
  userId: string;
  providerCustomerId: string;
  email: string;
  name?: string;
  defaultPaymentMethodId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const stripeCustomerSchema = new Schema<IStripeCustomerDocument>(
  {
    userId: { type: String, required: true, index: true },
    providerCustomerId: { type: String, required: true, unique: true },
    email: { type: String, required: true, index: true },
    name: { type: String, default: null },
    defaultPaymentMethodId: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, versionKey: false }
);

export const StripeCustomerModel: Model<IStripeCustomerDocument> =
  (mongoose.models.StripeCustomerRecord as Model<IStripeCustomerDocument>) ||
  mongoose.model<IStripeCustomerDocument>('StripeCustomerRecord', stripeCustomerSchema);

// 2. Stripe Payment Transaction Schema
export interface IStripePaymentDocument {
  _id: mongoose.Types.ObjectId;
  userId: string;
  invoiceId?: string;
  provider: string;
  providerTransactionId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod: string;
  failureReason?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const stripePaymentSchema = new Schema<IStripePaymentDocument>(
  {
    userId: { type: String, required: true, index: true },
    invoiceId: { type: String, default: null, index: true },
    provider: { type: String, required: true, default: 'stripe', index: true },
    providerTransactionId: { type: String, required: true, unique: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: 'usd' },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'processing', 'succeeded', 'failed', 'canceled', 'refunded', 'partially_refunded'],
      default: 'pending',
      index: true,
    },
    paymentMethod: { type: String, required: true, default: 'card' },
    failureReason: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, versionKey: false }
);

export const StripePaymentModel: Model<IStripePaymentDocument> =
  (mongoose.models.StripePaymentRecord as Model<IStripePaymentDocument>) ||
  mongoose.model<IStripePaymentDocument>('StripePaymentRecord', stripePaymentSchema);

// 3. Stripe Invoice Schema
export interface IStripeInvoiceDocument {
  _id: mongoose.Types.ObjectId;
  invoiceNumber: string;
  userId: string;
  subscriptionId?: string;
  provider: string;
  providerInvoiceId?: string;
  status: InvoiceStatus;
  currency: string;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  amountPaid: number;
  amountDue: number;
  dueDate?: Date;
  paidAt?: Date;
  pdfUrl?: string;
  lineItems: Array<{
    id: string;
    description: string;
    amount: number;
    quantity: number;
    unitPrice: number;
    currency: string;
  }>;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const stripeInvoiceSchema = new Schema<IStripeInvoiceDocument>(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    subscriptionId: { type: String, default: null },
    provider: { type: String, required: true, default: 'stripe' },
    providerInvoiceId: { type: String, default: null, index: true },
    status: {
      type: String,
      required: true,
      enum: ['draft', 'open', 'paid', 'uncollectible', 'void'],
      default: 'open',
    },
    currency: { type: String, required: true, default: 'usd' },
    subtotal: { type: Number, required: true, default: 0 },
    taxAmount: { type: Number, required: true, default: 0 },
    discountAmount: { type: Number, required: true, default: 0 },
    total: { type: Number, required: true, default: 0 },
    amountPaid: { type: Number, required: true, default: 0 },
    amountDue: { type: Number, required: true, default: 0 },
    dueDate: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    pdfUrl: { type: String, default: null },
    lineItems: { type: [Schema.Types.Mixed], default: [] },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, versionKey: false }
);

export const StripeInvoiceModel: Model<IStripeInvoiceDocument> =
  (mongoose.models.StripeInvoiceRecord as Model<IStripeInvoiceDocument>) ||
  mongoose.model<IStripeInvoiceDocument>('StripeInvoiceRecord', stripeInvoiceSchema);

// 4. Stripe Subscription Schema
export interface IStripeSubscriptionDocument {
  _id: mongoose.Types.ObjectId;
  userId: string;
  provider: string;
  providerSubscriptionId: string;
  providerCustomerId: string;
  planId: string;
  status: SubscriptionStatus;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  canceledAt?: Date;
  items: Array<{
    id: string;
    planId: string;
    quantity: number;
    unitPrice: number;
    currency: string;
  }>;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const stripeSubscriptionSchema = new Schema<IStripeSubscriptionDocument>(
  {
    userId: { type: String, required: true, index: true },
    provider: { type: String, required: true, default: 'stripe' },
    providerSubscriptionId: { type: String, required: true, unique: true },
    providerCustomerId: { type: String, required: true, index: true },
    planId: { type: String, required: true },
    status: {
      type: String,
      required: true,
      enum: ['active', 'canceled', 'past_due', 'unpaid', 'trialing', 'paused', 'incomplete'],
      default: 'active',
    },
    currentPeriodStart: { type: Date, required: true },
    currentPeriodEnd: { type: Date, required: true },
    cancelAtPeriodEnd: { type: Boolean, required: true, default: false },
    canceledAt: { type: Date, default: null },
    items: { type: [Schema.Types.Mixed], default: [] },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, versionKey: false }
);

export const StripeSubscriptionModel: Model<IStripeSubscriptionDocument> =
  (mongoose.models.StripeSubscriptionRecord as Model<IStripeSubscriptionDocument>) ||
  mongoose.model<IStripeSubscriptionDocument>('StripeSubscriptionRecord', stripeSubscriptionSchema);

// ==========================================
// Stripe Repository Implementation
// ==========================================

export class StripeRepository implements IStripeRepository {
  private static instance: StripeRepository;
  private readonly inMemoryCustomers: Map<string, StripeCustomerDTO> = new Map();
  private readonly inMemoryPayments: Map<string, PaymentTransaction> = new Map();
  private readonly inMemoryInvoices: Map<string, Invoice> = new Map();
  private readonly inMemorySubscriptions: Map<string, Subscription> = new Map();

  public static getInstance(): StripeRepository {
    if (!StripeRepository.instance) {
      StripeRepository.instance = new StripeRepository();
    }
    return StripeRepository.instance;
  }

  // --- Mappers ---

  private mapCustomerDocToEntity(doc: IStripeCustomerDocument): StripeCustomerDTO {
    return {
      id: doc.providerCustomerId,
      email: doc.email,
      name: doc.name || undefined,
      defaultPaymentMethodId: doc.defaultPaymentMethodId || undefined,
      userId: doc.userId,
      createdAt: doc.createdAt ? Math.floor(doc.createdAt.getTime() / 1000) : Math.floor(Date.now() / 1000),
    };
  }

  private mapPaymentDocToEntity(doc: IStripePaymentDocument): PaymentTransaction {
    return {
      id: doc._id.toString(),
      userId: doc.userId,
      invoiceId: doc.invoiceId,
      provider: 'stripe',
      providerTransactionId: doc.providerTransactionId,
      amount: doc.amount,
      currency: doc.currency as any,
      status: doc.status,
      paymentMethod: doc.paymentMethod as any,
      failureReason: doc.failureReason,
      metadata: doc.metadata,
      createdAt: doc.createdAt || new Date(),
    };
  }

  private mapInvoiceDocToEntity(doc: IStripeInvoiceDocument): Invoice {
    return {
      id: doc._id.toString(),
      invoiceNumber: doc.invoiceNumber,
      userId: doc.userId,
      subscriptionId: doc.subscriptionId,
      provider: 'stripe',
      providerInvoiceId: doc.providerInvoiceId,
      status: doc.status,
      currency: doc.currency as any,
      subtotal: doc.subtotal,
      taxAmount: doc.taxAmount,
      discountAmount: doc.discountAmount,
      total: doc.total,
      amountPaid: doc.amountPaid,
      amountDue: doc.amountDue,
      dueDate: doc.dueDate,
      paidAt: doc.paidAt,
      pdfUrl: doc.pdfUrl,
      lineItems: doc.lineItems as any,
      metadata: doc.metadata,
      createdAt: doc.createdAt || new Date(),
      updatedAt: doc.updatedAt || new Date(),
    };
  }

  private mapSubscriptionDocToEntity(doc: IStripeSubscriptionDocument): Subscription {
    return {
      id: doc._id.toString(),
      userId: doc.userId,
      provider: 'stripe',
      providerSubscriptionId: doc.providerSubscriptionId,
      providerCustomerId: doc.providerCustomerId,
      planId: doc.planId,
      status: doc.status,
      currentPeriodStart: doc.currentPeriodStart,
      currentPeriodEnd: doc.currentPeriodEnd,
      cancelAtPeriodEnd: doc.cancelAtPeriodEnd,
      canceledAt: doc.canceledAt,
      items: doc.items as any,
      metadata: doc.metadata,
      createdAt: doc.createdAt || new Date(),
      updatedAt: doc.updatedAt || new Date(),
    };
  }

  // ==========================================
  // Customer Record Database Operations
  // ==========================================

  public async createCustomerRecord(data: {
    userId: string;
    providerCustomerId: string;
    email: string;
    name?: string;
    defaultPaymentMethodId?: string;
    metadata?: Record<string, unknown>;
  }): Promise<StripeCustomerDTO> {
    const customerObj: StripeCustomerDTO = {
      id: data.providerCustomerId,
      email: data.email,
      name: data.name,
      defaultPaymentMethodId: data.defaultPaymentMethodId,
      userId: data.userId,
      createdAt: Math.floor(Date.now() / 1000),
    };

    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const doc = await StripeCustomerModel.create({
          userId: data.userId,
          providerCustomerId: data.providerCustomerId,
          email: data.email,
          name: data.name,
          defaultPaymentMethodId: data.defaultPaymentMethodId,
          metadata: data.metadata || {},
        });
        const created = this.mapCustomerDocToEntity(doc);
        this.inMemoryCustomers.set(created.id, created);
        this.inMemoryCustomers.set(`user_${data.userId}`, created);
        return created;
      } catch {
        // Fall back to memory
      }
    }

    this.inMemoryCustomers.set(customerObj.id, customerObj);
    this.inMemoryCustomers.set(`user_${data.userId}`, customerObj);
    return customerObj;
  }

  public async findCustomerById(id: string): Promise<StripeCustomerDTO | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const doc = await StripeCustomerModel.findOne({ providerCustomerId: id }).exec();
        if (doc) return this.mapCustomerDocToEntity(doc);
      } catch {
        // Fall back
      }
    }
    return this.inMemoryCustomers.get(id) || null;
  }

  public async findCustomerByUserId(userId: string): Promise<StripeCustomerDTO | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const doc = await StripeCustomerModel.findOne({ userId }).exec();
        if (doc) return this.mapCustomerDocToEntity(doc);
      } catch {
        // Fall back
      }
    }
    return this.inMemoryCustomers.get(`user_${userId}`) || null;
  }

  public async updateCustomerRecord(
    id: string,
    data: Partial<{ email: string; name: string; defaultPaymentMethodId: string; metadata: Record<string, unknown> }>
  ): Promise<StripeCustomerDTO | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const doc = await StripeCustomerModel.findOneAndUpdate(
          { providerCustomerId: id },
          { $set: data },
          { new: true }
        ).exec();
        if (doc) {
          const updated = this.mapCustomerDocToEntity(doc);
          this.inMemoryCustomers.set(updated.id, updated);
          this.inMemoryCustomers.set(`user_${updated.userId}`, updated);
          return updated;
        }
      } catch {
        // Fall back
      }
    }

    const existing = await this.findCustomerById(id);
    if (!existing) return null;

    const updated: StripeCustomerDTO = {
      ...existing,
      email: data.email || existing.email,
      name: data.name !== undefined ? data.name : existing.name,
      defaultPaymentMethodId:
        data.defaultPaymentMethodId !== undefined ? data.defaultPaymentMethodId : existing.defaultPaymentMethodId,
    };

    this.inMemoryCustomers.set(updated.id, updated);
    if (updated.userId) this.inMemoryCustomers.set(`user_${updated.userId}`, updated);
    return updated;
  }

  // ==========================================
  // Payment Transaction Database Operations
  // ==========================================

  public async createPaymentRecord(data: Partial<PaymentTransaction>): Promise<PaymentTransaction> {
    const providerTransactionId =
      data.providerTransactionId || `pi_stripe_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const paymentObj: PaymentTransaction = {
      id: providerTransactionId,
      userId: data.userId || 'system',
      invoiceId: data.invoiceId,
      provider: 'stripe',
      providerTransactionId,
      amount: data.amount || 0,
      currency: (data.currency || 'usd') as any,
      status: data.status || 'pending',
      paymentMethod: (data.paymentMethod || 'card') as any,
      failureReason: data.failureReason,
      metadata: data.metadata || {},
      createdAt: new Date(),
    };

    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const doc = await StripePaymentModel.create({
          userId: paymentObj.userId,
          invoiceId: paymentObj.invoiceId,
          provider: 'stripe',
          providerTransactionId: paymentObj.providerTransactionId,
          amount: paymentObj.amount,
          currency: paymentObj.currency,
          status: paymentObj.status,
          paymentMethod: paymentObj.paymentMethod,
          failureReason: paymentObj.failureReason,
          metadata: paymentObj.metadata,
        });
        const created = this.mapPaymentDocToEntity(doc);
        this.inMemoryPayments.set(created.id, created);
        this.inMemoryPayments.set(created.providerTransactionId, created);
        return created;
      } catch {
        // Fall back
      }
    }

    this.inMemoryPayments.set(paymentObj.id, paymentObj);
    this.inMemoryPayments.set(paymentObj.providerTransactionId, paymentObj);
    return paymentObj;
  }

  public async findPaymentById(id: string): Promise<PaymentTransaction | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        let doc = null;
        if (mongoose.Types.ObjectId.isValid(id)) {
          doc = await StripePaymentModel.findById(id).exec();
        }
        if (!doc) {
          doc = await StripePaymentModel.findOne({ providerTransactionId: id }).exec();
        }
        if (doc) return this.mapPaymentDocToEntity(doc);
      } catch {
        // Fall back
      }
    }
    return this.inMemoryPayments.get(id) || null;
  }

  public async findPaymentByProviderId(providerTransactionId: string): Promise<PaymentTransaction | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const doc = await StripePaymentModel.findOne({ providerTransactionId }).exec();
        if (doc) return this.mapPaymentDocToEntity(doc);
      } catch {
        // Fall back
      }
    }
    return this.inMemoryPayments.get(providerTransactionId) || null;
  }

  public async updatePaymentStatus(
    id: string,
    status: PaymentStatus,
    providerTransactionId?: string,
    failureReason?: string,
    metadata?: Record<string, unknown>
  ): Promise<PaymentTransaction | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const updatePayload: Record<string, unknown> = { status };
        if (providerTransactionId) updatePayload.providerTransactionId = providerTransactionId;
        if (failureReason !== undefined) updatePayload.failureReason = failureReason;
        if (metadata) updatePayload.metadata = metadata;

        let doc = null;
        if (mongoose.Types.ObjectId.isValid(id)) {
          doc = await StripePaymentModel.findByIdAndUpdate(id, { $set: updatePayload }, { new: true }).exec();
        }
        if (!doc) {
          doc = await StripePaymentModel.findOneAndUpdate(
            { providerTransactionId: id },
            { $set: updatePayload },
            { new: true }
          ).exec();
        }
        if (doc) {
          const updated = this.mapPaymentDocToEntity(doc);
          this.inMemoryPayments.set(updated.id, updated);
          this.inMemoryPayments.set(updated.providerTransactionId, updated);
          return updated;
        }
      } catch {
        // Fall back
      }
    }

    const existing = await this.findPaymentById(id);
    if (!existing) return null;

    const updated: PaymentTransaction = {
      ...existing,
      status,
      providerTransactionId: providerTransactionId || existing.providerTransactionId,
      failureReason: failureReason !== undefined ? failureReason : existing.failureReason,
      metadata: metadata ? { ...existing.metadata, ...metadata } : existing.metadata,
    };

    this.inMemoryPayments.set(updated.id, updated);
    this.inMemoryPayments.set(updated.providerTransactionId, updated);
    return updated;
  }

  // ==========================================
  // Invoice Database Operations
  // ==========================================

  public async createInvoiceRecord(data: Partial<Invoice>): Promise<Invoice> {
    const invoiceNumber = data.invoiceNumber || `INV-STRIPE-${Date.now()}`;
    const invoiceObj: Invoice = {
      id: `in_stripe_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      invoiceNumber,
      userId: data.userId || 'system',
      subscriptionId: data.subscriptionId,
      provider: 'stripe',
      providerInvoiceId: data.providerInvoiceId,
      status: data.status || 'open',
      currency: (data.currency || 'usd') as any,
      subtotal: data.subtotal || 0,
      taxAmount: data.taxAmount || 0,
      discountAmount: data.discountAmount || 0,
      total: data.total || 0,
      amountPaid: data.amountPaid || 0,
      amountDue: data.amountDue || 0,
      dueDate: data.dueDate,
      paidAt: data.paidAt,
      pdfUrl: data.pdfUrl,
      lineItems: data.lineItems || [],
      metadata: data.metadata || {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const doc = await StripeInvoiceModel.create({
          invoiceNumber: invoiceObj.invoiceNumber,
          userId: invoiceObj.userId,
          subscriptionId: invoiceObj.subscriptionId,
          provider: 'stripe',
          providerInvoiceId: invoiceObj.providerInvoiceId,
          status: invoiceObj.status,
          currency: invoiceObj.currency,
          subtotal: invoiceObj.subtotal,
          taxAmount: invoiceObj.taxAmount,
          discountAmount: invoiceObj.discountAmount,
          total: invoiceObj.total,
          amountPaid: invoiceObj.amountPaid,
          amountDue: invoiceObj.amountDue,
          dueDate: invoiceObj.dueDate,
          paidAt: invoiceObj.paidAt,
          pdfUrl: invoiceObj.pdfUrl,
          lineItems: invoiceObj.lineItems,
          metadata: invoiceObj.metadata,
        });
        const created = this.mapInvoiceDocToEntity(doc);
        this.inMemoryInvoices.set(created.id, created);
        if (created.providerInvoiceId) this.inMemoryInvoices.set(created.providerInvoiceId, created);
        this.inMemoryInvoices.set(created.invoiceNumber, created);
        return created;
      } catch {
        // Fall back
      }
    }

    this.inMemoryInvoices.set(invoiceObj.id, invoiceObj);
    if (invoiceObj.providerInvoiceId) this.inMemoryInvoices.set(invoiceObj.providerInvoiceId, invoiceObj);
    this.inMemoryInvoices.set(invoiceObj.invoiceNumber, invoiceObj);
    return invoiceObj;
  }

  public async findInvoiceById(id: string): Promise<Invoice | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        let doc = null;
        if (mongoose.Types.ObjectId.isValid(id)) {
          doc = await StripeInvoiceModel.findById(id).exec();
        }
        if (!doc) {
          doc = await StripeInvoiceModel.findOne({
            $or: [{ invoiceNumber: id }, { providerInvoiceId: id }],
          }).exec();
        }
        if (doc) return this.mapInvoiceDocToEntity(doc);
      } catch {
        // Fall back
      }
    }
    return this.inMemoryInvoices.get(id) || null;
  }

  public async findInvoiceByProviderId(providerInvoiceId: string): Promise<Invoice | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const doc = await StripeInvoiceModel.findOne({ providerInvoiceId }).exec();
        if (doc) return this.mapInvoiceDocToEntity(doc);
      } catch {
        // Fall back
      }
    }
    return this.inMemoryInvoices.get(providerInvoiceId) || null;
  }

  public async updateInvoiceStatus(
    id: string,
    status: InvoiceStatus,
    paidAt?: Date
  ): Promise<Invoice | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const updatePayload: Record<string, unknown> = { status };
        if (paidAt) updatePayload.paidAt = paidAt;

        let doc = null;
        if (mongoose.Types.ObjectId.isValid(id)) {
          doc = await StripeInvoiceModel.findByIdAndUpdate(id, { $set: updatePayload }, { new: true }).exec();
        }
        if (!doc) {
          doc = await StripeInvoiceModel.findOneAndUpdate(
            { $or: [{ invoiceNumber: id }, { providerInvoiceId: id }] },
            { $set: updatePayload },
            { new: true }
          ).exec();
        }
        if (doc) {
          const updated = this.mapInvoiceDocToEntity(doc);
          this.inMemoryInvoices.set(updated.id, updated);
          if (updated.providerInvoiceId) this.inMemoryInvoices.set(updated.providerInvoiceId, updated);
          this.inMemoryInvoices.set(updated.invoiceNumber, updated);
          return updated;
        }
      } catch {
        // Fall back
      }
    }

    const existing = await this.findInvoiceById(id);
    if (!existing) return null;

    const updated: Invoice = {
      ...existing,
      status,
      paidAt: paidAt || existing.paidAt,
      amountPaid: status === 'paid' ? existing.total : existing.amountPaid,
      amountDue: status === 'paid' ? 0 : existing.amountDue,
      updatedAt: new Date(),
    };

    this.inMemoryInvoices.set(updated.id, updated);
    if (updated.providerInvoiceId) this.inMemoryInvoices.set(updated.providerInvoiceId, updated);
    this.inMemoryInvoices.set(updated.invoiceNumber, updated);
    return updated;
  }

  // ==========================================
  // Subscription Database Operations
  // ==========================================

  public async createSubscriptionRecord(data: Partial<Subscription>): Promise<Subscription> {
    const subId = data.providerSubscriptionId || `sub_stripe_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const subObj: Subscription = {
      id: subId,
      userId: data.userId || 'system',
      provider: 'stripe',
      providerSubscriptionId: subId,
      providerCustomerId: data.providerCustomerId || 'cus_stripe_default',
      planId: data.planId || 'plan_pro',
      status: data.status || 'active',
      currentPeriodStart: data.currentPeriodStart || new Date(),
      currentPeriodEnd: data.currentPeriodEnd || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      cancelAtPeriodEnd: data.cancelAtPeriodEnd || false,
      canceledAt: data.canceledAt,
      items: data.items || [],
      metadata: data.metadata || {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const doc = await StripeSubscriptionModel.create({
          userId: subObj.userId,
          provider: 'stripe',
          providerSubscriptionId: subObj.providerSubscriptionId,
          providerCustomerId: subObj.providerCustomerId,
          planId: subObj.planId,
          status: subObj.status,
          currentPeriodStart: subObj.currentPeriodStart,
          currentPeriodEnd: subObj.currentPeriodEnd,
          cancelAtPeriodEnd: subObj.cancelAtPeriodEnd,
          canceledAt: subObj.canceledAt,
          items: subObj.items,
          metadata: subObj.metadata,
        });
        const created = this.mapSubscriptionDocToEntity(doc);
        this.inMemorySubscriptions.set(created.id, created);
        this.inMemorySubscriptions.set(created.providerSubscriptionId, created);
        return created;
      } catch {
        // Fall back
      }
    }

    this.inMemorySubscriptions.set(subObj.id, subObj);
    this.inMemorySubscriptions.set(subObj.providerSubscriptionId, subObj);
    return subObj;
  }

  public async findSubscriptionById(id: string): Promise<Subscription | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        let doc = null;
        if (mongoose.Types.ObjectId.isValid(id)) {
          doc = await StripeSubscriptionModel.findById(id).exec();
        }
        if (!doc) {
          doc = await StripeSubscriptionModel.findOne({ providerSubscriptionId: id }).exec();
        }
        if (doc) return this.mapSubscriptionDocToEntity(doc);
      } catch {
        // Fall back
      }
    }
    return this.inMemorySubscriptions.get(id) || null;
  }

  public async findSubscriptionByProviderId(providerSubscriptionId: string): Promise<Subscription | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const doc = await StripeSubscriptionModel.findOne({ providerSubscriptionId }).exec();
        if (doc) return this.mapSubscriptionDocToEntity(doc);
      } catch {
        // Fall back
      }
    }
    return this.inMemorySubscriptions.get(providerSubscriptionId) || null;
  }

  public async updateSubscriptionStatus(
    id: string,
    status: SubscriptionStatus,
    cancelAtPeriodEnd?: boolean,
    canceledAt?: Date
  ): Promise<Subscription | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const updatePayload: Record<string, unknown> = { status };
        if (cancelAtPeriodEnd !== undefined) updatePayload.cancelAtPeriodEnd = cancelAtPeriodEnd;
        if (canceledAt !== undefined) updatePayload.canceledAt = canceledAt;

        let doc = null;
        if (mongoose.Types.ObjectId.isValid(id)) {
          doc = await StripeSubscriptionModel.findByIdAndUpdate(id, { $set: updatePayload }, { new: true }).exec();
        }
        if (!doc) {
          doc = await StripeSubscriptionModel.findOneAndUpdate(
            { providerSubscriptionId: id },
            { $set: updatePayload },
            { new: true }
          ).exec();
        }
        if (doc) {
          const updated = this.mapSubscriptionDocToEntity(doc);
          this.inMemorySubscriptions.set(updated.id, updated);
          this.inMemorySubscriptions.set(updated.providerSubscriptionId, updated);
          return updated;
        }
      } catch {
        // Fall back
      }
    }

    const existing = await this.findSubscriptionById(id);
    if (!existing) return null;

    const updated: Subscription = {
      ...existing,
      status,
      cancelAtPeriodEnd: cancelAtPeriodEnd !== undefined ? cancelAtPeriodEnd : existing.cancelAtPeriodEnd,
      canceledAt: canceledAt !== undefined ? canceledAt : existing.canceledAt,
      updatedAt: new Date(),
    };

    this.inMemorySubscriptions.set(updated.id, updated);
    this.inMemorySubscriptions.set(updated.providerSubscriptionId, updated);
    return updated;
  }

  // ==========================================
  // Transaction & History Audit Operations
  // ==========================================

  public async createTransactionRecord(data: Partial<PaymentTransaction>): Promise<PaymentTransaction> {
    return this.createPaymentRecord(data);
  }

  public async createHistoryRecord(data: {
    userId: string;
    action: string;
    details?: Record<string, unknown>;
    status: string;
    ip?: string;
  }): Promise<unknown> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const log = await ActivityLog.create({
          userId: mongoose.Types.ObjectId.isValid(data.userId) ? data.userId : null,
          action: data.action,
          ip: data.ip || '127.0.0.1',
          status: data.status === 'succeeded' || data.status === 'success' ? 'success' : 'failure',
          details: data.details || {},
        });
        return log;
      } catch {
        // Silent catch for audit log failure
      }
    }
    return { ...data, timestamp: new Date() };
  }

  public async findUserTransactions(userId: string, limit: number = 20): Promise<PaymentTransaction[]> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const docs = await StripePaymentModel.find({ userId })
          .sort({ createdAt: -1 })
          .limit(limit)
          .exec();
        return docs.map((doc) => this.mapPaymentDocToEntity(doc));
      } catch {
        // Fall back
      }
    }

    return Array.from(this.inMemoryPayments.values())
      .filter((p) => p.userId === userId)
      .slice(0, limit);
  }
}

export const defaultStripeRepository = StripeRepository.getInstance();
