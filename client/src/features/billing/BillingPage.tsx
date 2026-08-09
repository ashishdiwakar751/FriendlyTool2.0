/**
 * Phase 11.5 — Billing UI
 * Main Billing Page Component
 * Assembles all subcomponents, manages state, integrates with billing service & foundations
 */

import React, { useEffect, useState } from 'react';
import { billingService } from './billing.service.js';
import { BillingLayout } from './BillingLayout.js';
import { CurrentPlanCard } from './CurrentPlanCard.js';
import { SubscriptionCard } from './SubscriptionCard.js';
import { UsageCard } from './UsageCard.js';
import { PlansSection } from './PlansSection.js';
import { PaymentMethods } from './PaymentMethods.js';
import { InvoicesTable } from './InvoicesTable.js';
import { BillingHistory } from './BillingHistory.js';
import { UpgradeDialog } from './UpgradeDialog.js';
import { CancelSubscriptionDialog } from './CancelSubscriptionDialog.js';
import { CouponDialog } from './CouponDialog.js';

import type {
  BillingCycle,
  BillingTab,
  InvoiceItem,
  PaymentMethod,
  PaymentProvider,
  PlanId,
  PlanTier,
  SubscriptionDetails,
  UsageMetrics,
  BillingHistoryItem,
} from './billing.types.js';

export const BillingPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<BillingTab>('overview');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Core Billing Data State
  const [plans, setPlans] = useState<PlanTier[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionDetails | null>(null);
  const [usage, setUsage] = useState<UsageMetrics | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [history, setHistory] = useState<BillingHistoryItem[]>([]);

  // UI Interactive Controls State
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('yearly');
  const [selectedPlanForUpgrade, setSelectedPlanForUpgrade] = useState<PlanTier | null>(null);

  // Dialog State
  const [isUpgradeOpen, setIsUpgradeOpen] = useState<boolean>(false);
  const [isCancelOpen, setIsCancelOpen] = useState<boolean>(false);
  const [isCouponOpen, setIsCouponOpen] = useState<boolean>(false);

  // Load all initial data from billingService
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [
        plansData,
        subData,
        usageData,
        methodsData,
        invoicesData,
        historyData,
      ] = await Promise.all([
        billingService.getPlans(),
        billingService.getCurrentSubscription(),
        billingService.getUsageMetrics(),
        billingService.getPaymentMethods(),
        billingService.getInvoices(),
        billingService.getBillingHistory(),
      ]);

      setPlans(plansData);
      setSubscription(subData);
      setUsage(usageData);
      setPaymentMethods(methodsData);
      setInvoices(invoicesData);
      setHistory(historyData);
      if (subData) {
        setBillingCycle(subData.billingCycle);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handlers
  const handleSelectPlan = (plan: PlanTier) => {
    setSelectedPlanForUpgrade(plan);
    setIsUpgradeOpen(true);
  };

  const handleConfirmUpgrade = async (
    planId: PlanId,
    cycle: BillingCycle,
    provider: PaymentProvider,
    couponCode?: string
  ) => {
    const res = await billingService.upgradePlan(planId, cycle, provider, couponCode);
    if (res.subscription) {
      setSubscription(res.subscription);
      setBillingCycle(cycle);
    }
  };

  const handleConfirmCancel = async (reason: string, feedback: string, immediate: boolean) => {
    const updated = await billingService.cancelSubscription(reason, feedback, immediate);
    setSubscription(updated);
  };

  const handleResumeSubscription = async () => {
    const updated = await billingService.resumeSubscription();
    setSubscription(updated);
  };

  const handleApplyCoupon = async (code: string) => {
    const updated = await billingService.applyCoupon(code);
    setSubscription(updated);
  };

  const handleAddPaymentMethod = async (provider: PaymentProvider) => {
    await billingService.addPaymentMethod(provider, 'dummy_token');
    const updatedMethods = await billingService.getPaymentMethods();
    setPaymentMethods(updatedMethods);
  };

  const handleDeletePaymentMethod = async (id: string) => {
    await billingService.deletePaymentMethod(id);
    const updatedMethods = await billingService.getPaymentMethods();
    setPaymentMethods(updatedMethods);
  };

  const handleSetDefaultPaymentMethod = async (id: string) => {
    const updatedMethods = await billingService.setDefaultPaymentMethod(id);
    setPaymentMethods(updatedMethods);
  };

  const handleDownloadInvoice = async (invoice: InvoiceItem) => {
    const blob = await billingService.downloadInvoicePdf(invoice.id);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoice.invoiceNumber}.pdf`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  };

  const handleToggleAutoRenew = async (autoRenew: boolean) => {
    if (!subscription) return;
    setSubscription({ ...subscription, autoRenew });
  };

  return (
    <BillingLayout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      subscription={subscription}
      isLoading={isLoading}
    >
      {/* Overview Tab */}
      {activeTab === 'overview' && subscription && usage && (
        <div className="space-y-8">
          <CurrentPlanCard
            subscription={subscription}
            onOpenUpgrade={() => {
              const target = plans.find((p) => p.id === 'pro') || plans[0];
              setSelectedPlanForUpgrade(target);
              setIsUpgradeOpen(true);
            }}
            onOpenCancel={() => setIsCancelOpen(true)}
            onResumeSubscription={handleResumeSubscription}
            onOpenCoupon={() => setIsCouponOpen(true)}
            isLoading={isLoading}
          />

          <SubscriptionCard
            subscription={subscription}
            onToggleAutoRenew={handleToggleAutoRenew}
            isLoading={isLoading}
          />

          <UsageCard
            usage={usage}
            planId={subscription.planId}
            onUpgradePrompt={() => setActiveTab('plans')}
            isLoading={isLoading}
          />
        </div>
      )}

      {/* Plans & Pricing Tab */}
      {activeTab === 'plans' && subscription && (
        <PlansSection
          plans={plans}
          currentPlanId={subscription.planId}
          billingCycle={billingCycle}
          onToggleBillingCycle={setBillingCycle}
          onSelectPlan={handleSelectPlan}
          isLoading={isLoading}
        />
      )}

      {/* Usage Tab */}
      {activeTab === 'usage' && usage && subscription && (
        <UsageCard
          usage={usage}
          planId={subscription.planId}
          onUpgradePrompt={() => setActiveTab('plans')}
          isLoading={isLoading}
        />
      )}

      {/* Payment Methods Tab */}
      {activeTab === 'payment-methods' && (
        <PaymentMethods
          methods={paymentMethods}
          onAddMethod={handleAddPaymentMethod}
          onDeleteMethod={handleDeletePaymentMethod}
          onSetDefault={handleSetDefaultPaymentMethod}
          isLoading={isLoading}
        />
      )}

      {/* Invoices Tab */}
      {activeTab === 'invoices' && (
        <InvoicesTable
          invoices={invoices}
          onDownloadInvoice={handleDownloadInvoice}
          isLoading={isLoading}
        />
      )}

      {/* Billing History Tab */}
      {activeTab === 'history' && (
        <BillingHistory history={history} isLoading={isLoading} />
      )}

      {/* Dialog Modals */}
      <UpgradeDialog
        isOpen={isUpgradeOpen}
        onClose={() => setIsUpgradeOpen(false)}
        targetPlan={selectedPlanForUpgrade}
        currentSubscription={subscription}
        onConfirmUpgrade={handleConfirmUpgrade}
      />

      {subscription && (
        <CancelSubscriptionDialog
          isOpen={isCancelOpen}
          onClose={() => setIsCancelOpen(false)}
          subscription={subscription}
          onConfirmCancel={handleConfirmCancel}
        />
      )}

      <CouponDialog
        isOpen={isCouponOpen}
        onClose={() => setIsCouponOpen(false)}
        onApplyCoupon={handleApplyCoupon}
      />
    </BillingLayout>
  );
};

export default BillingPage;
