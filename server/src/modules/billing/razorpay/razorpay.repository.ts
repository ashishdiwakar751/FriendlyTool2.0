/**
 * Phase 11.2 — Razorpay Integration
 * Razorpay Database Repository
 * Database operations ONLY for Payment, Invoice, Transaction, and History models.
 * NO business logic allowed in this class.
 */

import mongoose, { Schema, Model } from 'mongoose';
import { ActivityLog } from '../../../models/activityLog.model.js';
import type {
  Invoice,
  InvoiceStatus,
  PaymentStatus,
  PaymentTransaction,
} from '../billing.types.js';
import type { IRazorpayRepository } from './razorpay.interface.js';

// ==========================================
// Mongoose Schemas & Models
// ==========================================

export interface IPaymentDocument {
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

const paymentSchema = new Schema<IPaymentDocument>(
  {
    userId: { type: String, required: true, index: true },
    invoiceId: { type: String, default: null, index: true },
    provider: { type: String, required: true, default: 'razorpay', index: true },
    providerTransactionId: { type: String, required: true, unique: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: 'inr' },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'processing', 'succeeded', 'failed', 'canceled', 'refunded', 'partially_refunded'],
      default: 'pending',
      index: true,
    },
    paymentMethod: { type: String, required: true, default: 'upi' },
    failureReason: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, versionKey: false }
);

export const RazorpayPaymentModel: Model<IPaymentDocument> =
  (mongoose.models.RazorpayPaymentRecord as Model<IPaymentDocument>) ||
  mongoose.model<IPaymentDocument>('RazorpayPaymentRecord', paymentSchema);

export interface IInvoiceDocument {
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

const invoiceSchema = new Schema<IInvoiceDocument>(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    subscriptionId: { type: String, default: null },
    provider: { type: String, required: true, default: 'razorpay' },
    providerInvoiceId: { type: String, default: null },
    status: {
      type: String,
      required: true,
      enum: ['draft', 'open', 'paid', 'uncollectible', 'void'],
      default: 'open',
    },
    currency: { type: String, required: true, default: 'inr' },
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

export const RazorpayInvoiceModel: Model<IInvoiceDocument> =
  (mongoose.models.RazorpayInvoiceRecord as Model<IInvoiceDocument>) ||
  mongoose.model<IInvoiceDocument>('RazorpayInvoiceRecord', invoiceSchema);

// ==========================================
// Razorpay Repository Implementation
// ==========================================

export class RazorpayRepository implements IRazorpayRepository {
  private static instance: RazorpayRepository;
  private readonly inMemoryPayments: Map<string, PaymentTransaction> = new Map();
  private readonly inMemoryInvoices: Map<string, Invoice> = new Map();

  public static getInstance(): RazorpayRepository {
    if (!RazorpayRepository.instance) {
      RazorpayRepository.instance = new RazorpayRepository();
    }
    return RazorpayRepository.instance;
  }

  /**
   * Helper to map Mongo document to domain PaymentTransaction
   */
  private mapPaymentDocToEntity(doc: IPaymentDocument): PaymentTransaction {
    return {
      id: doc._id.toString(),
      userId: doc.userId,
      invoiceId: doc.invoiceId,
      provider: 'razorpay',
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

  /**
   * Helper to map Mongo document to domain Invoice
   */
  private mapInvoiceDocToEntity(doc: IInvoiceDocument): Invoice {
    return {
      id: doc._id.toString(),
      invoiceNumber: doc.invoiceNumber,
      userId: doc.userId,
      subscriptionId: doc.subscriptionId,
      provider: 'razorpay',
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

  /**
   * Creates a new Payment record
   */
  public async createPaymentRecord(data: Partial<PaymentTransaction>): Promise<PaymentTransaction> {
    const providerTransactionId = data.providerTransactionId || `rzp_tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const paymentObj: PaymentTransaction = {
      id: providerTransactionId,
      userId: data.userId || 'system',
      invoiceId: data.invoiceId,
      provider: 'razorpay',
      providerTransactionId,
      amount: data.amount || 0,
      currency: (data.currency || 'inr') as any,
      status: data.status || 'pending',
      paymentMethod: (data.paymentMethod || 'upi') as any,
      failureReason: data.failureReason,
      metadata: data.metadata || {},
      createdAt: new Date(),
    };

    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const doc = await RazorpayPaymentModel.create({
          userId: paymentObj.userId,
          invoiceId: paymentObj.invoiceId,
          provider: 'razorpay',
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
      } catch (err) {
        // Fall back to in-memory store if DB query fails
      }
    }

    this.inMemoryPayments.set(paymentObj.id, paymentObj);
    this.inMemoryPayments.set(paymentObj.providerTransactionId, paymentObj);
    return paymentObj;
  }

  /**
   * Finds Payment record by internal ID
   */
  public async findPaymentById(id: string): Promise<PaymentTransaction | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        let doc = null;
        if (mongoose.Types.ObjectId.isValid(id)) {
          doc = await RazorpayPaymentModel.findById(id).exec();
        }
        if (!doc) {
          doc = await RazorpayPaymentModel.findOne({ providerTransactionId: id }).exec();
        }
        if (doc) return this.mapPaymentDocToEntity(doc);
      } catch {
        // Fall back to memory
      }
    }

    return this.inMemoryPayments.get(id) || null;
  }

  /**
   * Finds Payment record by Razorpay Provider Transaction/Order/Payment ID
   */
  public async findPaymentByProviderId(providerTransactionId: string): Promise<PaymentTransaction | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const doc = await RazorpayPaymentModel.findOne({ providerTransactionId }).exec();
        if (doc) return this.mapPaymentDocToEntity(doc);
      } catch {
        // Fall back to memory
      }
    }

    return this.inMemoryPayments.get(providerTransactionId) || null;
  }

  /**
   * Updates status of an existing Payment record
   */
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
          doc = await RazorpayPaymentModel.findByIdAndUpdate(id, { $set: updatePayload }, { new: true }).exec();
        }
        if (!doc) {
          doc = await RazorpayPaymentModel.findOneAndUpdate(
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
        // Fall back to memory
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

  /**
   * Creates a new Invoice record
   */
  public async createInvoiceRecord(data: Partial<Invoice>): Promise<Invoice> {
    const invoiceNumber = data.invoiceNumber || `INV-RZP-${Date.now()}`;
    const invoiceObj: Invoice = {
      id: `inv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      invoiceNumber,
      userId: data.userId || 'system',
      subscriptionId: data.subscriptionId,
      provider: 'razorpay',
      providerInvoiceId: data.providerInvoiceId,
      status: data.status || 'open',
      currency: (data.currency || 'inr') as any,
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
        const doc = await RazorpayInvoiceModel.create({
          invoiceNumber: invoiceObj.invoiceNumber,
          userId: invoiceObj.userId,
          subscriptionId: invoiceObj.subscriptionId,
          provider: 'razorpay',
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
        this.inMemoryInvoices.set(created.invoiceNumber, created);
        return created;
      } catch {
        // Fall back to memory
      }
    }

    this.inMemoryInvoices.set(invoiceObj.id, invoiceObj);
    this.inMemoryInvoices.set(invoiceObj.invoiceNumber, invoiceObj);
    return invoiceObj;
  }

  /**
   * Finds Invoice by internal ID or Invoice Number
   */
  public async findInvoiceById(id: string): Promise<Invoice | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        let doc = null;
        if (mongoose.Types.ObjectId.isValid(id)) {
          doc = await RazorpayInvoiceModel.findById(id).exec();
        }
        if (!doc) {
          doc = await RazorpayInvoiceModel.findOne({ invoiceNumber: id }).exec();
        }
        if (doc) return this.mapInvoiceDocToEntity(doc);
      } catch {
        // Fall back
      }
    }

    return this.inMemoryInvoices.get(id) || null;
  }

  /**
   * Updates Invoice status and payment status
   */
  public async updateInvoiceStatus(
    id: string,
    status: InvoiceStatus,
    paidAt?: Date
  ): Promise<Invoice | null> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const updatePayload: Record<string, unknown> = { status };
        if (paidAt) {
          updatePayload.paidAt = paidAt;
        }

        let doc = null;
        if (mongoose.Types.ObjectId.isValid(id)) {
          doc = await RazorpayInvoiceModel.findByIdAndUpdate(id, { $set: updatePayload }, { new: true }).exec();
        }
        if (!doc) {
          doc = await RazorpayInvoiceModel.findOneAndUpdate(
            { invoiceNumber: id },
            { $set: updatePayload },
            { new: true }
          ).exec();
        }
        if (doc) {
          const updated = this.mapInvoiceDocToEntity(doc);
          this.inMemoryInvoices.set(updated.id, updated);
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
    this.inMemoryInvoices.set(updated.invoiceNumber, updated);
    return updated;
  }

  /**
   * Creates a Transaction audit record (Alias for createPaymentRecord)
   */
  public async createTransactionRecord(data: Partial<PaymentTransaction>): Promise<PaymentTransaction> {
    return this.createPaymentRecord(data);
  }

  /**
   * Writes an audit history record using ActivityLog model
   */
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
        // Silent audit log write catch
      }
    }
    return { ...data, timestamp: new Date() };
  }

  /**
   * Lists transactions for a specific user ID
   */
  public async findUserTransactions(userId: string, limit: number = 20): Promise<PaymentTransaction[]> {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const docs = await RazorpayPaymentModel.find({ userId })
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

export const defaultRazorpayRepository = RazorpayRepository.getInstance();
