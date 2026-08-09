/**
 * Phase 11.4 — Subscription Engine
 * Subscription Repository
 * Pure Database/Storage access layer ONLY for Plans, Subscriptions, Invoices, Usages, and Histories.
 * NO business logic allowed in this file.
 */

import type { ISubscriptionRepository } from './subscription.interface.js';
import type {
  InvoiceRecord,
  PlanCode,
  SubscriptionHistoryRecord,
  SubscriptionPlanDTO,
  SubscriptionRecord,
  UsageRecord,
} from './subscription.types.js';

export class SubscriptionRepository implements ISubscriptionRepository {
  private static instance: SubscriptionRepository;

  // In-Memory Storage Collections (Database Emulation)
  private readonly plans: Map<PlanCode, SubscriptionPlanDTO> = new Map();
  private readonly subscriptions: Map<string, SubscriptionRecord> = new Map();
  private readonly invoices: Map<string, InvoiceRecord> = new Map();
  private readonly usages: Map<string, UsageRecord> = new Map(); // key: `${subscriptionId}_${metricName}`
  private readonly histories: Map<string, SubscriptionHistoryRecord[]> = new Map(); // key: subscriptionId
  private readonly userTrialRecords: Set<string> = new Set(); // format: `${userId}:${planCode}`

  constructor() {
    this.seedDefaultPlans();
  }

  public static getInstance(): SubscriptionRepository {
    if (!SubscriptionRepository.instance) {
      SubscriptionRepository.instance = new SubscriptionRepository();
    }
    return SubscriptionRepository.instance;
  }

  /**
   * Seeds the 4 required standard plans into database storage
   */
  private seedDefaultPlans(): void {
    const now = new Date('2026-01-01T00:00:00Z');

    const defaultPlans: SubscriptionPlanDTO[] = [
      {
        id: 'plan_free_001',
        name: 'Free Plan',
        code: 'free',
        description: 'Basic features for personal use and evaluation.',
        isActive: true,
        currency: 'usd',
        amountMonthly: 0,
        amountYearly: 0,
        trialDays: 0,
        features: [
          { id: 'feat_basic_tools', name: 'Basic File & Conversion Tools', enabled: true },
          { id: 'feat_community_support', name: 'Community Support', enabled: true },
        ],
        limits: {
          maxProjects: 3,
          maxStorageBytes: 104857600, // 100 MB
          maxApiRequestsPerMonth: 50,
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'plan_pro_001',
        name: 'Pro Plan',
        code: 'pro',
        description: 'Advanced productivity tools for professionals and freelancers.',
        isActive: true,
        currency: 'usd',
        amountMonthly: 1900, // $19.00
        amountYearly: 19000, // $190.00
        trialDays: 14,
        features: [
          { id: 'feat_basic_tools', name: 'Basic File & Conversion Tools', enabled: true },
          { id: 'feat_pro_ai', name: 'Advanced AI & OCR Processing', enabled: true },
          { id: 'feat_priority_support', name: 'Email & Priority Support', enabled: true },
        ],
        limits: {
          maxProjects: 20,
          maxStorageBytes: 10737418240, // 10 GB
          maxApiRequestsPerMonth: 5000,
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'plan_business_001',
        name: 'Business Plan',
        code: 'business',
        description: 'Full-suite automation and workflow engines for growing teams.',
        isActive: true,
        currency: 'usd',
        amountMonthly: 4900, // $49.00
        amountYearly: 49000, // $490.00
        trialDays: 14,
        features: [
          { id: 'feat_pro_ai', name: 'Advanced AI & OCR Processing', enabled: true },
          { id: 'feat_team_collab', name: 'Team Collaboration & Workspace', enabled: true },
          { id: 'feat_audit_logs', name: 'Audit Logs & Advanced Security', enabled: true },
        ],
        limits: {
          maxProjects: 100,
          maxStorageBytes: 107374182400, // 100 GB
          maxApiRequestsPerMonth: 50000,
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'plan_enterprise_001',
        name: 'Enterprise Plan',
        code: 'enterprise',
        description: 'Custom infrastructure, unlimited scale, dedicated SLAs and compliance.',
        isActive: true,
        currency: 'usd',
        amountMonthly: 19900, // $199.00
        amountYearly: 199000, // $1990.00
        trialDays: 30,
        features: [
          { id: 'feat_unlimited_ai', name: 'Unlimited Processing & Dedicated Infrastructure', enabled: true },
          { id: 'feat_custom_sla', name: '24/7 Phone & SLA Support', enabled: true },
          { id: 'feat_custom_integrations', name: 'Custom Integrations & Dedicated Manager', enabled: true },
        ],
        limits: {
          maxProjects: -1, // Unlimited
          maxStorageBytes: -1, // Unlimited
          maxApiRequestsPerMonth: -1, // Unlimited
        },
        createdAt: now,
        updatedAt: now,
      },
    ];

    for (const plan of defaultPlans) {
      this.plans.set(plan.code, plan);
    }
  }

  // ==========================================
  // Plan Database Queries
  // ==========================================

  public async findPlanByCode(code: PlanCode): Promise<SubscriptionPlanDTO | null> {
    const plan = this.plans.get(code);
    return plan ? { ...plan } : null;
  }

  public async findAllPlans(): Promise<SubscriptionPlanDTO[]> {
    return Array.from(this.plans.values()).map((p) => ({ ...p }));
  }

  public async createPlan(plan: SubscriptionPlanDTO): Promise<SubscriptionPlanDTO> {
    this.plans.set(plan.code, { ...plan });
    return { ...plan };
  }

  // ==========================================
  // Subscription Database Queries
  // ==========================================

  public async findSubscriptionById(id: string): Promise<SubscriptionRecord | null> {
    const sub = this.subscriptions.get(id);
    return sub ? JSON.parse(JSON.stringify(sub)) : null;
  }

  public async findActiveSubscriptionByUserId(userId: string): Promise<SubscriptionRecord | null> {
    for (const sub of this.subscriptions.values()) {
      if (
        sub.userId === userId &&
        ['active', 'trialing', 'past_due', 'grace_period'].includes(sub.status)
      ) {
        return JSON.parse(JSON.stringify(sub));
      }
    }
    return null;
  }

  public async findSubscriptionsByUserId(userId: string): Promise<SubscriptionRecord[]> {
    const results: SubscriptionRecord[] = [];
    for (const sub of this.subscriptions.values()) {
      if (sub.userId === userId) {
        results.push(JSON.parse(JSON.stringify(sub)));
      }
    }
    return results;
  }

  public async createSubscription(subscription: SubscriptionRecord): Promise<SubscriptionRecord> {
    this.subscriptions.set(subscription.id, JSON.parse(JSON.stringify(subscription)));

    if (subscription.trialStart || subscription.status === 'trialing') {
      this.userTrialRecords.add(`${subscription.userId}:${subscription.planCode}`);
    }

    return JSON.parse(JSON.stringify(subscription));
  }

  public async updateSubscription(
    id: string,
    updates: Partial<SubscriptionRecord>
  ): Promise<SubscriptionRecord> {
    const existing = this.subscriptions.get(id);
    if (!existing) {
      throw new Error(`Subscription ${id} not found in database.`);
    }

    const updated: SubscriptionRecord = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };

    this.subscriptions.set(id, JSON.parse(JSON.stringify(updated)));
    return JSON.parse(JSON.stringify(updated));
  }

  public async deleteSubscription(id: string): Promise<boolean> {
    return this.subscriptions.delete(id);
  }

  // ==========================================
  // Invoice Database Queries
  // ==========================================

  public async createInvoice(invoice: InvoiceRecord): Promise<InvoiceRecord> {
    this.invoices.set(invoice.id, JSON.parse(JSON.stringify(invoice)));
    return JSON.parse(JSON.stringify(invoice));
  }

  public async findInvoicesBySubscriptionId(subscriptionId: string): Promise<InvoiceRecord[]> {
    const results: InvoiceRecord[] = [];
    for (const inv of this.invoices.values()) {
      if (inv.subscriptionId === subscriptionId) {
        results.push(JSON.parse(JSON.stringify(inv)));
      }
    }
    return results;
  }

  public async findInvoiceById(id: string): Promise<InvoiceRecord | null> {
    const inv = this.invoices.get(id);
    return inv ? JSON.parse(JSON.stringify(inv)) : null;
  }

  // ==========================================
  // Usage Database Queries
  // ==========================================

  public async recordUsage(usage: UsageRecord): Promise<UsageRecord> {
    const key = `${usage.subscriptionId}_${usage.metricName}`;
    this.usages.set(key, JSON.parse(JSON.stringify(usage)));
    return JSON.parse(JSON.stringify(usage));
  }

  public async findUsageBySubscriptionId(subscriptionId: string): Promise<UsageRecord[]> {
    const results: UsageRecord[] = [];
    for (const u of this.usages.values()) {
      if (u.subscriptionId === subscriptionId) {
        results.push(JSON.parse(JSON.stringify(u)));
      }
    }
    return results;
  }

  public async updateUsage(id: string, consumedValue: number): Promise<UsageRecord> {
    let targetKey: string | null = null;
    let targetUsage: UsageRecord | null = null;

    for (const [key, u] of this.usages.entries()) {
      if (u.id === id) {
        targetKey = key;
        targetUsage = u;
        break;
      }
    }

    if (!targetKey || !targetUsage) {
      throw new Error(`Usage record ${id} not found.`);
    }

    const newConsumed = consumedValue;
    let status: 'ok' | 'warning' | 'limit_exceeded' = 'ok';

    if (targetUsage.limitValue > 0) {
      const ratio = newConsumed / targetUsage.limitValue;
      if (ratio >= 1.0) {
        status = 'limit_exceeded';
      } else if (ratio >= 0.85) {
        status = 'warning';
      }
    }

    const updated: UsageRecord = {
      ...targetUsage,
      consumedValue: newConsumed,
      status,
      updatedAt: new Date(),
    };

    this.usages.set(targetKey, JSON.parse(JSON.stringify(updated)));
    return JSON.parse(JSON.stringify(updated));
  }

  // ==========================================
  // History Database Queries
  // ==========================================

  public async addHistoryRecord(
    history: SubscriptionHistoryRecord
  ): Promise<SubscriptionHistoryRecord> {
    const records = this.histories.get(history.subscriptionId) || [];
    records.push(JSON.parse(JSON.stringify(history)));
    this.histories.set(history.subscriptionId, records);
    return JSON.parse(JSON.stringify(history));
  }

  public async findHistoryBySubscriptionId(
    subscriptionId: string
  ): Promise<SubscriptionHistoryRecord[]> {
    const records = this.histories.get(subscriptionId) || [];
    return JSON.parse(JSON.stringify(records));
  }

  // ==========================================
  // Trial History Verification Query
  // ==========================================

  public async hasUserUsedTrial(userId: string, planCode: PlanCode): Promise<boolean> {
    return this.userTrialRecords.has(`${userId}:${planCode}`);
  }
}

export const defaultSubscriptionRepository = SubscriptionRepository.getInstance();
