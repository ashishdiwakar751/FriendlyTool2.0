/**
 * Phase 11.1 — Billing Foundation
 * Billing Foundation Service
 * Foundation logic ONLY (Plans, Subscriptions, Invoices, Payments, Coupons, Tax, Currencies, Webhooks abstraction, Provider abstraction, Retry policies).
 * NO payment endpoints. NO checkout logic. NO subscription APIs. NO webhook routes.
 */

import { HTTP_STATUS } from '../../constants/httpStatusCodes.js';
import { ApiError } from '../../utils/ApiError.js';
import { BillingValidatorUtil } from './billing-validator.util.js';
import { BILLING_ERROR_CODES } from './billing.constants.js';
import { BillingFactory, billingFactory } from './billing.factory.js';
import { IBillingService } from './billing.interface.js';
import {
  BillingPlan,
  CalculateProrationInput,
  CalculateTaxInput,
  Coupon,
  CouponValidationResult,
  Discount,
  PaymentProvider,
  ProrationResult,
  RetryConfig,
  RetryPolicyResult,
  SupportedCurrency,
  TaxCalculationResult,
  ValidateCouponInput,
  WebhookEvent,
} from './billing.types.js';
import { BillingUtil } from './billing.util.js';

export class BillingService implements IBillingService {
  private static instance: BillingService;
  private readonly factory: BillingFactory;

  constructor(factory?: BillingFactory) {
    this.factory = factory || billingFactory;
  }

  public static getInstance(): BillingService {
    if (!BillingService.instance) {
      BillingService.instance = new BillingService();
    }
    return BillingService.instance;
  }

  // ==========================================
  // Plan Totals Calculations
  // ==========================================

  /**
   * Calculates subtotal, coupon discount, tax amount, and total for a billing plan
   */
  public calculatePlanTotals(
    plan: BillingPlan,
    coupon?: Coupon,
    taxRatePercentage?: number
  ): { subtotal: number; discount: number; tax: number; total: number } {
    if (!plan || typeof plan.amount !== 'number') {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid plan payload.');
    }

    const res = BillingUtil.calculateInvoiceTotals(
      [{ unitPrice: plan.amount, quantity: 1 }],
      coupon,
      taxRatePercentage
    );

    return {
      subtotal: res.subtotal,
      discount: res.discountAmount,
      tax: res.taxAmount,
      total: res.total,
    };
  }

  // ==========================================
  // Subscription Proration & Billing Date Helpers
  // ==========================================

  /**
   * Calculates subscription proration credit/charge when switching plans
   */
  public calculateProration(input: CalculateProrationInput): ProrationResult {
    if (input.currentPlanAmount < 0 || input.newPlanAmount < 0) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Plan amounts must be non-negative for proration calculation.'
      );
    }
    return BillingUtil.calculateProration(input);
  }

  /**
   * Calculates next billing date given start date and billing interval
   */
  public calculateNextBillingDate(startDate: Date, interval: string): Date {
    return BillingUtil.calculateNextBillingDate(startDate, interval as any);
  }

  // ==========================================
  // Invoice Totals Calculations
  // ==========================================

  /**
   * Calculates line items subtotal, coupon discount, tax, and final amount
   */
  public calculateInvoiceTotals(
    lineItems: Array<{ unitPrice: number; quantity: number }>,
    coupon?: Coupon,
    taxRatePercentage?: number
  ): { subtotal: number; discountAmount: number; taxAmount: number; total: number } {
    if (!lineItems || !Array.isArray(lineItems) || lineItems.length === 0) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Line items array must contain at least one item.'
      );
    }
    return BillingUtil.calculateInvoiceTotals(lineItems, coupon, taxRatePercentage);
  }

  // ==========================================
  // Coupon & Discount Validation & Processing
  // ==========================================

  /**
   * Validates coupon eligibility against an amount and currency
   */
  public validateCoupon(input: ValidateCouponInput, coupon: Coupon): CouponValidationResult {
    const val = BillingValidatorUtil.validateCurrency(input.currency);
    if (!val) {
      return {
        isValid: false,
        discountAmount: 0,
        error: `Unsupported currency "${input.currency}".`,
      };
    }

    if (!coupon || !coupon.isActive) {
      return {
        isValid: false,
        discountAmount: 0,
        error: BILLING_ERROR_CODES.INVALID_COUPON,
      };
    }

    const now = new Date();
    if (coupon.validFrom && now < new Date(coupon.validFrom)) {
      return {
        isValid: false,
        discountAmount: 0,
        error: 'Coupon is not yet active.',
      };
    }

    if (coupon.validUntil && now > new Date(coupon.validUntil)) {
      return {
        isValid: false,
        discountAmount: 0,
        error: BILLING_ERROR_CODES.EXPIRED_COUPON,
      };
    }

    if (
      coupon.maxRedemptions !== undefined &&
      coupon.redemptionsCount >= coupon.maxRedemptions
    ) {
      return {
        isValid: false,
        discountAmount: 0,
        error: BILLING_ERROR_CODES.COUPON_LIMIT_REACHED,
      };
    }

    const discount = BillingUtil.calculateDiscount(input.amount, coupon);

    return {
      isValid: true,
      coupon,
      discountAmount: discount.calculatedDiscountAmount,
    };
  }

  /**
   * Calculates discount for a given amount and coupon
   */
  public calculateDiscount(amount: number, coupon: Coupon): Discount {
    if (amount <= 0) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Amount must be greater than zero for discount calculation.'
      );
    }
    return BillingUtil.calculateDiscount(amount, coupon);
  }

  // ==========================================
  // Tax Calculations
  // ==========================================

  /**
   * Calculates tax amount and total with inclusive/exclusive tax rates
   */
  public calculateTax(input: CalculateTaxInput): TaxCalculationResult {
    const val = BillingValidatorUtil.validateTaxInput(input);
    if (!val.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Tax calculation validation failed: ${val.errors.join(', ')}`
      );
    }
    return BillingUtil.calculateTax(input);
  }

  // ==========================================
  // Currency Utility Helpers
  // ==========================================

  /**
   * Formats currency amount to localized currency string
   */
  public formatCurrencyAmount(amount: number, currency: SupportedCurrency): string {
    return BillingUtil.formatCurrency(amount, currency);
  }

  /**
   * Converts currency amount from one currency to another
   */
  public convertCurrencyAmount(
    amount: number,
    from: SupportedCurrency,
    to: SupportedCurrency,
    exchangeRates?: Record<string, number>
  ): number {
    return BillingUtil.convertCurrency(amount, from, to, exchangeRates);
  }

  // ==========================================
  // Webhook Abstraction Parsing
  // ==========================================

  /**
   * Verifies and constructs normalized WebhookEvent using configured provider adapter
   */
  public async parseWebhookEvent(
    rawBody: string | Buffer,
    signature: string,
    secret: string,
    provider: PaymentProvider
  ): Promise<WebhookEvent> {
    const adapter = this.factory.getAdapter(provider);
    return adapter.constructWebhookEvent(rawBody, signature, secret);
  }

  // ==========================================
  // Retry Policy Execution
  // ==========================================

  /**
   * Executes any async billing operation with configured exponential backoff retry policy
   */
  public async executeWithRetry<T>(
    operation: () => Promise<T>,
    customRetryConfig?: Partial<RetryConfig>
  ): Promise<RetryPolicyResult<T>> {
    return BillingUtil.executeWithRetry(operation, customRetryConfig);
  }
}

export const billingService = BillingService.getInstance();
