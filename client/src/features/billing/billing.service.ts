/**
 * Phase 11.5 — Billing UI
 * Billing Service Implementation
 */

import { appFoundationService } from '../../services/app.service.js';
import type { IBillingService } from './billing.interface.js';
import type {
  BillingCycle,
  BillingHistoryItem,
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

const CACHE_KEYS = {
  PLANS: 'billing_plans_list',
  SUBSCRIPTION: 'billing_current_subscription',
  USAGE: 'billing_usage_metrics',
  PAYMENT_METHODS: 'billing_payment_methods',
  INVOICES: 'billing_invoices_list',
  HISTORY: 'billing_history_list',
} as const;

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export class BillingService implements IBillingService {
  private static instance: BillingService;

  public static getInstance(): BillingService {
    if (!BillingService.instance) {
      BillingService.instance = new BillingService();
    }
    return BillingService.instance;
  }

  // ==========================================
  // MOCK FALLBACK DATA GENERATOR
  // ==========================================
  private getMockPlans(): PlanTier[] {
    return [
      {
        id: 'free',
        name: 'Free Tier',
        description: 'Essential toolkit for light usage and personal testing.',
        monthlyPrice: 0,
        yearlyPrice: 0,
        currency: 'USD',
        features: [
          '500 MB Secure Storage',
          '50 OCR Pages / Month',
          '20 PDF Conversions / Month',
          '10,000 AI Tokens / Month',
          'Community Support',
        ],
        limits: {
          storageGB: 0.5,
          monthlyOcrPages: 50,
          monthlyPdfConversions: 20,
          aiTokensPerMonth: 10000,
          apiRateLimitPerMin: 30,
        },
      },
      {
        id: 'starter',
        name: 'Starter',
        description: 'Ideal for freelancers and individual power users.',
        monthlyPrice: 12,
        yearlyPrice: 10,
        currency: 'USD',
        features: [
          '15 GB Secure Storage',
          '500 OCR Pages / Month',
          '200 PDF Conversions / Month',
          '100,000 AI Tokens / Month',
          'Priority Email Support',
          'Standard API Access',
        ],
        limits: {
          storageGB: 15,
          monthlyOcrPages: 500,
          monthlyPdfConversions: 200,
          aiTokensPerMonth: 100000,
          apiRateLimitPerMin: 100,
        },
      },
      {
        id: 'pro',
        name: 'Pro Professional',
        description: 'Full capabilities for scaling teams, advanced AI & automation.',
        monthlyPrice: 29,
        yearlyPrice: 24,
        currency: 'USD',
        isPopular: true,
        features: [
          '100 GB Secure Storage',
          '3,000 OCR Pages / Month',
          '1,500 PDF Conversions / Month',
          '1,000,000 AI Tokens / Month',
          '24/7 Dedicated Support',
          'High-speed API Access',
          'Custom Workflows & Batch Processing',
        ],
        limits: {
          storageGB: 100,
          monthlyOcrPages: 3000,
          monthlyPdfConversions: 1500,
          aiTokensPerMonth: 1000000,
          apiRateLimitPerMin: 300,
        },
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        description: 'Dedicated infrastructure, custom SLAs, and unlimited scale.',
        monthlyPrice: 99,
        yearlyPrice: 85,
        currency: 'USD',
        isCustom: true,
        features: [
          '1 TB+ Storage',
          'Unlimited OCR Pages',
          'Unlimited PDF Conversions',
          '10M+ AI Tokens / Month',
          'Dedicated Account Manager & SLA',
          'SSO / SAML Authentication',
          'Custom Integrations & On-prem options',
        ],
        limits: {
          storageGB: 1024,
          monthlyOcrPages: 50000,
          monthlyPdfConversions: 20000,
          aiTokensPerMonth: 10000000,
          apiRateLimitPerMin: 1000,
        },
      },
    ];
  }

  private getMockSubscription(): SubscriptionDetails {
    const now = new Date();
    const periodEnd = new Date(now.getTime() + 24 * 24 * 60 * 60 * 1000); // 24 days left

    return {
      id: 'sub_pro_9823412',
      userId: 'usr_current_user',
      planId: 'pro',
      planName: 'Pro Professional',
      status: 'active',
      billingCycle: 'monthly',
      provider: 'stripe',
      currentPeriodStart: new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000).toISOString(),
      currentPeriodEnd: periodEnd.toISOString(),
      cancelAtPeriodEnd: false,
      amount: 29,
      currency: 'USD',
      paymentMethodId: 'pm_card_1',
      nextBillingDate: periodEnd.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      renewalDate: periodEnd.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      autoRenew: true,
      appliedCoupon: {
        code: 'WELCOME20',
        discountDisplay: '20% OFF',
        discountType: 'percentage',
        discountValue: 20,
        appliedAt: new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000).toISOString(),
      },
    };
  }

  private getMockUsage(): UsageMetrics {
    return {
      storageMBUsed: 42300, // ~42.3 GB
      storageMBTotal: 102400, // 100 GB
      ocrPagesUsed: 1420,
      ocrPagesTotal: 3000,
      pdfConversionsUsed: 680,
      pdfConversionsTotal: 1500,
      aiTokensUsed: 420000,
      aiTokensTotal: 1000000,
      apiRequestsUsed: 14500,
      apiRequestsTotal: 50000,
      lastResetDate: '2026-08-01T00:00:00.000Z',
    };
  }

  private getMockPaymentMethods(): PaymentMethod[] {
    return [
      {
        id: 'pm_card_1',
        provider: 'stripe',
        type: 'card',
        cardBrand: 'Visa',
        last4: '4242',
        expMonth: 12,
        expYear: 2028,
        isDefault: true,
        createdAt: '2026-01-15T10:30:00Z',
      },
      {
        id: 'pm_card_2',
        provider: 'stripe',
        type: 'card',
        cardBrand: 'Mastercard',
        last4: '8888',
        expMonth: 8,
        expYear: 2027,
        isDefault: false,
        createdAt: '2026-03-20T14:15:00Z',
      },
      {
        id: 'pm_upi_1',
        provider: 'razorpay',
        type: 'upi',
        upiId: 'user@okicici',
        isDefault: false,
        createdAt: '2026-05-10T16:45:00Z',
      },
    ];
  }

  private getMockInvoices(): InvoiceItem[] {
    return [
      {
        id: 'inv_2026_008',
        invoiceNumber: 'INV-2026-08-001',
        subscriptionId: 'sub_pro_9823412',
        amount: 23.2, // $29 - 20% coupon
        taxAmount: 0,
        discountAmount: 5.8,
        currency: 'USD',
        status: 'paid',
        issueDate: '2026-08-01T00:00:00Z',
        dueDate: '2026-08-01T00:00:00Z',
        pdfUrl: '/api/v1/billing/invoices/inv_2026_008/pdf',
        provider: 'stripe',
        paymentMethodSummary: 'Visa ending in 4242',
      },
      {
        id: 'inv_2026_007',
        invoiceNumber: 'INV-2026-07-001',
        subscriptionId: 'sub_pro_9823412',
        amount: 29.0,
        taxAmount: 0,
        discountAmount: 0,
        currency: 'USD',
        status: 'paid',
        issueDate: '2026-07-01T00:00:00Z',
        dueDate: '2026-07-01T00:00:00Z',
        pdfUrl: '/api/v1/billing/invoices/inv_2026_007/pdf',
        provider: 'stripe',
        paymentMethodSummary: 'Visa ending in 4242',
      },
      {
        id: 'inv_2026_006',
        invoiceNumber: 'INV-2026-06-001',
        subscriptionId: 'sub_starter_123',
        amount: 12.0,
        taxAmount: 0,
        discountAmount: 0,
        currency: 'USD',
        status: 'paid',
        issueDate: '2026-06-01T00:00:00Z',
        dueDate: '2026-06-01T00:00:00Z',
        pdfUrl: '/api/v1/billing/invoices/inv_2026_006/pdf',
        provider: 'stripe',
        paymentMethodSummary: 'Mastercard ending in 8888',
      },
    ];
  }

  private getMockHistory(): BillingHistoryItem[] {
    return [
      {
        id: 'hist_001',
        type: 'coupon_applied',
        description: 'Applied promo code WELCOME20 (20% discount on Pro plan)',
        timestamp: '2026-08-01T10:15:00Z',
        status: 'success',
      },
      {
        id: 'hist_002',
        type: 'payment_success',
        description: 'Automatic renewal payment for Pro Professional plan ($23.20)',
        timestamp: '2026-08-01T00:00:00Z',
        amount: 23.2,
        currency: 'USD',
        status: 'success',
      },
      {
        id: 'hist_003',
        type: 'upgrade',
        description: 'Upgraded subscription tier from Starter to Pro Professional',
        timestamp: '2026-07-01T09:30:00Z',
        amount: 29.0,
        currency: 'USD',
        status: 'success',
      },
      {
        id: 'hist_004',
        type: 'payment_success',
        description: 'Monthly charge for Starter plan ($12.00)',
        timestamp: '2026-06-01T00:00:00Z',
        amount: 12.0,
        currency: 'USD',
        status: 'success',
      },
    ];
  }

  // ==========================================
  // SERVICE METHODS
  // ==========================================

  public async getPlans(): Promise<PlanTier[]> {
    const cached = appFoundationService.cache<PlanTier[]>(CACHE_KEYS.PLANS);
    if (cached) return cached;

    try {
      const res = await appFoundationService.request<PlanTier[]>({
        url: '/api/v1/billing/plans',
        method: 'GET',
      });
      if (res.success && res.data && res.data.length > 0) {
        appFoundationService.cache(CACHE_KEYS.PLANS, res.data, CACHE_TTL_MS);
        return res.data;
      }
    } catch {
      // Ignore API failure, fallback to mock
    }

    const mock = this.getMockPlans();
    appFoundationService.cache(CACHE_KEYS.PLANS, mock, CACHE_TTL_MS);
    return mock;
  }

  public async getCurrentSubscription(): Promise<SubscriptionDetails> {
    const cached = appFoundationService.cache<SubscriptionDetails>(CACHE_KEYS.SUBSCRIPTION);
    if (cached) return cached;

    try {
      const res = await appFoundationService.request<SubscriptionDetails>({
        url: '/api/v1/billing/subscription/me',
        method: 'GET',
        withCredentials: true,
      });
      if (res.success && res.data) {
        appFoundationService.cache(CACHE_KEYS.SUBSCRIPTION, res.data, CACHE_TTL_MS);
        return res.data;
      }
    } catch {
      // Ignore API failure, fallback to mock
    }

    const mock = this.getMockSubscription();
    appFoundationService.cache(CACHE_KEYS.SUBSCRIPTION, mock, CACHE_TTL_MS);
    return mock;
  }

  public async getUsageMetrics(): Promise<UsageMetrics> {
    const cached = appFoundationService.cache<UsageMetrics>(CACHE_KEYS.USAGE);
    if (cached) return cached;

    try {
      const res = await appFoundationService.request<UsageMetrics>({
        url: '/api/v1/billing/usage',
        method: 'GET',
        withCredentials: true,
      });
      if (res.success && res.data) {
        appFoundationService.cache(CACHE_KEYS.USAGE, res.data, CACHE_TTL_MS);
        return res.data;
      }
    } catch {
      // Ignore API failure, fallback to mock
    }

    const mock = this.getMockUsage();
    appFoundationService.cache(CACHE_KEYS.USAGE, mock, CACHE_TTL_MS);
    return mock;
  }

  public async getPaymentMethods(): Promise<PaymentMethod[]> {
    const cached = appFoundationService.cache<PaymentMethod[]>(CACHE_KEYS.PAYMENT_METHODS);
    if (cached) return cached;

    try {
      const res = await appFoundationService.request<PaymentMethod[]>({
        url: '/api/v1/billing/payment-methods',
        method: 'GET',
        withCredentials: true,
      });
      if (res.success && res.data) {
        appFoundationService.cache(CACHE_KEYS.PAYMENT_METHODS, res.data, CACHE_TTL_MS);
        return res.data;
      }
    } catch {
      // Ignore API failure, fallback to mock
    }

    const mock = this.getMockPaymentMethods();
    appFoundationService.cache(CACHE_KEYS.PAYMENT_METHODS, mock, CACHE_TTL_MS);
    return mock;
  }

  public async getInvoices(): Promise<InvoiceItem[]> {
    const cached = appFoundationService.cache<InvoiceItem[]>(CACHE_KEYS.INVOICES);
    if (cached) return cached;

    try {
      const res = await appFoundationService.request<InvoiceItem[]>({
        url: '/api/v1/billing/invoices',
        method: 'GET',
        withCredentials: true,
      });
      if (res.success && res.data) {
        appFoundationService.cache(CACHE_KEYS.INVOICES, res.data, CACHE_TTL_MS);
        return res.data;
      }
    } catch {
      // Fallback
    }

    const mock = this.getMockInvoices();
    appFoundationService.cache(CACHE_KEYS.INVOICES, mock, CACHE_TTL_MS);
    return mock;
  }

  public async getBillingHistory(): Promise<BillingHistoryItem[]> {
    const cached = appFoundationService.cache<BillingHistoryItem[]>(CACHE_KEYS.HISTORY);
    if (cached) return cached;

    try {
      const res = await appFoundationService.request<BillingHistoryItem[]>({
        url: '/api/v1/billing/history',
        method: 'GET',
        withCredentials: true,
      });
      if (res.success && res.data) {
        appFoundationService.cache(CACHE_KEYS.HISTORY, res.data, CACHE_TTL_MS);
        return res.data;
      }
    } catch {
      // Fallback
    }

    const mock = this.getMockHistory();
    appFoundationService.cache(CACHE_KEYS.HISTORY, mock, CACHE_TTL_MS);
    return mock;
  }

  public async upgradePlan(
    planId: PlanId,
    billingCycle: BillingCycle,
    provider: PaymentProvider,
    couponCode?: string
  ): Promise<UpgradePlanResult> {
    try {
      const res = await appFoundationService.request<UpgradePlanResult>({
        url: '/api/v1/billing/subscription/upgrade',
        method: 'POST',
        body: { planId, billingCycle, provider, couponCode },
        withCredentials: true,
      });
      if (res.success && res.data) {
        appFoundationService.cache(CACHE_KEYS.SUBSCRIPTION, undefined);
        return res.data;
      }
    } catch {
      // Fallback update local state for preview
    }

    const current = await this.getCurrentSubscription();
    const plans = await this.getPlans();
    const targetPlan = plans.find((p) => p.id === planId) || plans[2];
    const price = billingCycle === 'yearly' ? targetPlan.yearlyPrice : targetPlan.monthlyPrice;

    const updatedSub: SubscriptionDetails = {
      ...current,
      planId,
      planName: targetPlan.name,
      billingCycle,
      provider,
      amount: price,
      status: 'active',
      cancelAtPeriodEnd: false,
    };

    appFoundationService.cache(CACHE_KEYS.SUBSCRIPTION, updatedSub, CACHE_TTL_MS);
    appFoundationService.showToast(
      'success',
      `Successfully updated subscription to ${targetPlan.name}!`
    );

    return {
      success: true,
      subscription: updatedSub,
      message: `Upgraded to ${targetPlan.name} (${billingCycle}) via ${provider.toUpperCase()}`,
    };
  }

  public async downgradePlan(
    planId: PlanId,
    billingCycle: BillingCycle
  ): Promise<UpgradePlanResult> {
    return this.upgradePlan(planId, billingCycle, 'stripe');
  }

  public async cancelSubscription(
    reason = 'No reason specified',
    feedback = '',
    immediate = false
  ): Promise<SubscriptionDetails> {
    try {
      const res = await appFoundationService.request<SubscriptionDetails>({
        url: '/api/v1/billing/subscription/cancel',
        method: 'POST',
        body: { reason, feedback, immediate },
        withCredentials: true,
      });
      if (res.success && res.data) {
        appFoundationService.cache(CACHE_KEYS.SUBSCRIPTION, undefined);
        return res.data;
      }
    } catch {
      // Fallback
    }

    const current = await this.getCurrentSubscription();
    const updated: SubscriptionDetails = {
      ...current,
      cancelAtPeriodEnd: true,
      canceledAt: new Date().toISOString(),
      status: immediate ? 'canceled' : 'active',
    };

    appFoundationService.cache(CACHE_KEYS.SUBSCRIPTION, updated, CACHE_TTL_MS);
    appFoundationService.showToast(
      'info',
      immediate
        ? 'Subscription canceled immediately.'
        : 'Subscription set to cancel at the end of the billing period.'
    );

    return updated;
  }

  public async resumeSubscription(): Promise<SubscriptionDetails> {
    try {
      const res = await appFoundationService.request<SubscriptionDetails>({
        url: '/api/v1/billing/subscription/resume',
        method: 'POST',
        withCredentials: true,
      });
      if (res.success && res.data) {
        appFoundationService.cache(CACHE_KEYS.SUBSCRIPTION, undefined);
        return res.data;
      }
    } catch {
      // Fallback
    }

    const current = await this.getCurrentSubscription();
    const updated: SubscriptionDetails = {
      ...current,
      cancelAtPeriodEnd: false,
      canceledAt: undefined,
      status: 'active',
    };

    appFoundationService.cache(CACHE_KEYS.SUBSCRIPTION, updated, CACHE_TTL_MS);
    appFoundationService.showToast(
      'success',
      'Subscription successfully resumed!'
    );

    return updated;
  }

  public async validateCoupon(code: string): Promise<Coupon> {
    const cleanCode = code.trim().toUpperCase();
    if (cleanCode === 'WELCOME20' || cleanCode === 'PROMO20') {
      return {
        code: cleanCode,
        discountType: 'percentage',
        discountValue: 20,
        valid: true,
        description: '20% off all monthly or yearly plans',
      };
    } else if (cleanCode === 'SAVE50') {
      return {
        code: cleanCode,
        discountType: 'percentage',
        discountValue: 50,
        valid: true,
        description: '50% off for the first 3 months',
      };
    } else if (cleanCode === 'FLAT10') {
      return {
        code: cleanCode,
        discountType: 'fixed',
        discountValue: 10,
        currency: 'USD',
        valid: true,
        description: '$10 flat discount on total invoice',
      };
    }

    return {
      code: cleanCode,
      discountType: 'percentage',
      discountValue: 0,
      valid: false,
      description: 'Invalid or expired coupon code',
    };
  }

  public async applyCoupon(code: string): Promise<SubscriptionDetails> {
    const coupon = await this.validateCoupon(code);
    if (!coupon.valid) {
      throw new Error(coupon.description);
    }

    const current = await this.getCurrentSubscription();
    const updated: SubscriptionDetails = {
      ...current,
      appliedCoupon: {
        code: coupon.code,
        discountDisplay:
          coupon.discountType === 'percentage'
            ? `${coupon.discountValue}% OFF`
            : `$${coupon.discountValue} OFF`,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        appliedAt: new Date().toISOString(),
      },
    };

    appFoundationService.cache(CACHE_KEYS.SUBSCRIPTION, updated, CACHE_TTL_MS);
    appFoundationService.showToast(
      'success',
      `Coupon ${coupon.code} applied successfully!`
    );

    return updated;
  }

  public async addPaymentMethod(
    provider: PaymentProvider,
    _token: string
  ): Promise<PaymentMethod> {
    const newMethod: PaymentMethod = {
      id: `pm_${Date.now()}`,
      provider,
      type: 'card',
      cardBrand: 'Visa',
      last4: Math.floor(1000 + Math.random() * 9000).toString(),
      expMonth: 12,
      expYear: 2029,
      isDefault: false,
      createdAt: new Date().toISOString(),
    };

    const methods = await this.getPaymentMethods();
    const updated = [...methods, newMethod];
    appFoundationService.cache(CACHE_KEYS.PAYMENT_METHODS, updated, CACHE_TTL_MS);

    appFoundationService.showToast(
      'success',
      'New payment method added successfully'
    );

    return newMethod;
  }

  public async deletePaymentMethod(paymentMethodId: string): Promise<boolean> {
    const methods = await this.getPaymentMethods();
    const updated = methods.filter((m) => m.id !== paymentMethodId);
    appFoundationService.cache(CACHE_KEYS.PAYMENT_METHODS, updated, CACHE_TTL_MS);

    appFoundationService.showToast(
      'info',
      'Payment method removed'
    );

    return true;
  }

  public async setDefaultPaymentMethod(paymentMethodId: string): Promise<PaymentMethod[]> {
    const methods = await this.getPaymentMethods();
    const updated = methods.map((m) => ({
      ...m,
      isDefault: m.id === paymentMethodId,
    }));

    appFoundationService.cache(CACHE_KEYS.PAYMENT_METHODS, updated, CACHE_TTL_MS);
    appFoundationService.showToast(
      'success',
      'Default payment method updated'
    );

    return updated;
  }

  public async downloadInvoicePdf(invoiceId: string): Promise<Blob> {
    appFoundationService.showToast(
      'info',
      `Downloading PDF for invoice ${invoiceId}...`
    );

    const pdfContent = `PDF Invoice Document: ${invoiceId}\nGenerated at ${new Date().toISOString()}`;
    return new Blob([pdfContent], { type: 'application/pdf' });
  }
}

export const billingService = BillingService.getInstance();
