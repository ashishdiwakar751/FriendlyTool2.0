/**
 * Phase 11.5 — Billing UI
 * Billing Service Interface & Component Props Specifications
 */

import type { ReactNode } from 'react';
import type {
  BillingCycle,
  BillingHistoryItem,
  BillingTab,
  Coupon,
  InvoiceItem,
  PaymentMethod,
  PaymentProvider,
  PlanId,
  PlanTier,
  SubscriptionDetails,
  UsageMetrics,
  UpgradePlanResult,
} from './billing.types.js';

export interface IBillingService {
  getPlans(): Promise<PlanTier[]>;
  getCurrentSubscription(): Promise<SubscriptionDetails>;
  getUsageMetrics(): Promise<UsageMetrics>;
  getPaymentMethods(): Promise<PaymentMethod[]>;
  getInvoices(): Promise<InvoiceItem[]>;
  getBillingHistory(): Promise<BillingHistoryItem[]>;

  upgradePlan(
    planId: PlanId,
    billingCycle: BillingCycle,
    provider: PaymentProvider,
    couponCode?: string
  ): Promise<UpgradePlanResult>;

  downgradePlan(planId: PlanId, billingCycle: BillingCycle): Promise<UpgradePlanResult>;

  cancelSubscription(
    reason?: string,
    feedback?: string,
    immediate?: boolean
  ): Promise<SubscriptionDetails>;

  resumeSubscription(): Promise<SubscriptionDetails>;

  validateCoupon(code: string): Promise<Coupon>;
  applyCoupon(code: string): Promise<SubscriptionDetails>;

  addPaymentMethod(provider: PaymentProvider, token: string): Promise<PaymentMethod>;
  deletePaymentMethod(paymentMethodId: string): Promise<boolean>;
  setDefaultPaymentMethod(paymentMethodId: string): Promise<PaymentMethod[]>;

  downloadInvoicePdf(invoiceId: string): Promise<Blob>;
}

export interface BillingLayoutProps {
  children: ReactNode;
  activeTab: BillingTab;
  onSelectTab: (tab: BillingTab) => void;
  subscription: SubscriptionDetails | null;
  isLoading?: boolean;
}

export interface PlansSectionProps {
  plans: PlanTier[];
  currentPlanId: PlanId;
  billingCycle: BillingCycle;
  onToggleBillingCycle: (cycle: BillingCycle) => void;
  onSelectPlan: (plan: PlanTier) => void;
  isLoading?: boolean;
}

export interface CurrentPlanCardProps {
  subscription: SubscriptionDetails;
  onOpenUpgrade: () => void;
  onOpenCancel: () => void;
  onResumeSubscription: () => void;
  onOpenCoupon: () => void;
  isLoading?: boolean;
}

export interface SubscriptionCardProps {
  subscription: SubscriptionDetails;
  onToggleAutoRenew?: (autoRenew: boolean) => void;
  isLoading?: boolean;
}

export interface PaymentMethodsProps {
  methods: PaymentMethod[];
  onAddMethod: (provider: PaymentProvider) => void;
  onDeleteMethod: (id: string) => void;
  onSetDefault: (id: string) => void;
  isLoading?: boolean;
}

export interface InvoicesTableProps {
  invoices: InvoiceItem[];
  onDownloadInvoice: (invoice: InvoiceItem) => void;
  isLoading?: boolean;
}

export interface BillingHistoryProps {
  history: BillingHistoryItem[];
  isLoading?: boolean;
}

export interface UsageCardProps {
  usage: UsageMetrics;
  planId: PlanId;
  onUpgradePrompt?: () => void;
  isLoading?: boolean;
}

export interface UpgradeDialogProps {
  isOpen: boolean;
  onClose: () => void;
  targetPlan: PlanTier | null;
  currentSubscription: SubscriptionDetails | null;
  onConfirmUpgrade: (
    planId: PlanId,
    cycle: BillingCycle,
    provider: PaymentProvider,
    couponCode?: string
  ) => Promise<void>;
}

export interface CancelSubscriptionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: SubscriptionDetails;
  onConfirmCancel: (reason: string, feedback: string, immediate: boolean) => Promise<void>;
}

export interface CouponDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyCoupon: (code: string) => Promise<void>;
}
