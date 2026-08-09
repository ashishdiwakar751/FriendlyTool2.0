/**
 * Phase 11.4 — Subscription Engine
 * Subscription Interface Specifications
 * NodeNext compliant interface definitions for Subscription Repository, Service, and Controller.
 */

import type { Request, Response, NextFunction } from 'express';
import type {
  ApplyCouponDTO,
  CancelSubscriptionDTO,
  CreateSubscriptionDTO,
  DowngradeSubscriptionDTO,
  InvoiceRecord,
  PlanCode,
  PublicInvoiceDTO,
  PublicSubscriptionDTO,
  PublicUsageDTO,
  RenewalEligibilityResult,
  RenewSubscriptionDTO,
  ResumeSubscriptionDTO,
  SubscriptionHistoryRecord,
  SubscriptionProrationSummary,
  SubscriptionRecord,
  SubscriptionPlanDTO,
  TrialEligibilityResult,
  UpgradeSubscriptionDTO,
  UsageRecord,
} from './subscription.types.js';

export interface ISubscriptionRepository {
  findPlanByCode(code: PlanCode): Promise<SubscriptionPlanDTO | null>;
  findAllPlans(): Promise<SubscriptionPlanDTO[]>;
  createPlan(plan: SubscriptionPlanDTO): Promise<SubscriptionPlanDTO>;
  findSubscriptionById(id: string): Promise<SubscriptionRecord | null>;
  findActiveSubscriptionByUserId(userId: string): Promise<SubscriptionRecord | null>;
  findSubscriptionsByUserId(userId: string): Promise<SubscriptionRecord[]>;
  createSubscription(subscription: SubscriptionRecord): Promise<SubscriptionRecord>;
  updateSubscription(id: string, updates: Partial<SubscriptionRecord>): Promise<SubscriptionRecord>;
  deleteSubscription(id: string): Promise<boolean>;
  createInvoice(invoice: InvoiceRecord): Promise<InvoiceRecord>;
  findInvoicesBySubscriptionId(subscriptionId: string): Promise<InvoiceRecord[]>;
  findInvoiceById(id: string): Promise<InvoiceRecord | null>;
  recordUsage(usage: UsageRecord): Promise<UsageRecord>;
  findUsageBySubscriptionId(subscriptionId: string): Promise<UsageRecord[]>;
  updateUsage(id: string, consumedValue: number): Promise<UsageRecord>;
  addHistoryRecord(history: SubscriptionHistoryRecord): Promise<SubscriptionHistoryRecord>;
  findHistoryBySubscriptionId(subscriptionId: string): Promise<SubscriptionHistoryRecord[]>;
  hasUserUsedTrial(userId: string, planCode: PlanCode): Promise<boolean>;
}

export interface ISubscriptionService {
  createSubscription(userId: string, dto: CreateSubscriptionDTO): Promise<PublicSubscriptionDTO>;
  upgradeSubscription(
    userId: string,
    subscriptionId: string,
    dto: UpgradeSubscriptionDTO
  ): Promise<PublicSubscriptionDTO>;
  downgradeSubscription(
    userId: string,
    subscriptionId: string,
    dto: DowngradeSubscriptionDTO
  ): Promise<PublicSubscriptionDTO>;
  cancelSubscription(
    userId: string,
    subscriptionId: string,
    dto: CancelSubscriptionDTO
  ): Promise<PublicSubscriptionDTO>;
  resumeSubscription(
    userId: string,
    subscriptionId: string,
    dto: ResumeSubscriptionDTO
  ): Promise<PublicSubscriptionDTO>;
  renewSubscription(
    userId: string,
    subscriptionId: string,
    dto: RenewSubscriptionDTO
  ): Promise<PublicSubscriptionDTO>;
  applyCoupon(
    userId: string,
    subscriptionId: string,
    dto: ApplyCouponDTO
  ): Promise<PublicSubscriptionDTO>;
  calculateProration(
    userId: string,
    subscriptionId: string,
    targetPlanCode: PlanCode,
    targetInterval?: 'monthly' | 'yearly'
  ): Promise<SubscriptionProrationSummary>;
  getSubscriptionById(userId: string, subscriptionId: string): Promise<PublicSubscriptionDTO>;
  getSubscriptionUsage(userId: string, subscriptionId: string): Promise<PublicUsageDTO>;
  checkTrialEligibility(userId: string, planCode: PlanCode): Promise<TrialEligibilityResult>;
  checkRenewalEligibility(subscription: SubscriptionRecord): Promise<RenewalEligibilityResult>;
  handleGracePeriod(subscriptionId: string): Promise<PublicSubscriptionDTO>;
}

export interface ISubscriptionController {
  createSubscription(req: Request, res: Response, next: NextFunction): Promise<void>;
  upgradeSubscription(req: Request, res: Response, next: NextFunction): Promise<void>;
  downgradeSubscription(req: Request, res: Response, next: NextFunction): Promise<void>;
  cancelSubscription(req: Request, res: Response, next: NextFunction): Promise<void>;
  resumeSubscription(req: Request, res: Response, next: NextFunction): Promise<void>;
  renewSubscription(req: Request, res: Response, next: NextFunction): Promise<void>;
  applyCoupon(req: Request, res: Response, next: NextFunction): Promise<void>;
  getSubscriptionById(req: Request, res: Response, next: NextFunction): Promise<void>;
  getSubscriptionUsage(req: Request, res: Response, next: NextFunction): Promise<void>;
}
