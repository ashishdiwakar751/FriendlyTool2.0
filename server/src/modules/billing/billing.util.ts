/**
 * Phase 11.1 — Billing Foundation
 * Billing Utility Functions
 * Reusable, pure utility functions for currency, tax, coupon, proration, invoice, retry policies, and signatures.
 */

import crypto from 'node:crypto';
import {
  DEFAULT_CURRENCY,
  DEFAULT_RETRY_CONFIG,
  SUPPORTED_CURRENCIES,
} from './billing.constants.js';
import {
  BillingInterval,
  CalculateProrationInput,
  CalculateTaxInput,
  Coupon,
  Discount,
  ProrationResult,
  RetryConfig,
  RetryPolicyResult,
  SupportedCurrency,
  TaxCalculationResult,
} from './billing.types.js';

export class BillingUtil {
  // ==========================================
  // Currency Helpers
  // ==========================================

  /**
   * Formats raw amount (smallest currency unit or decimal depending on context) into locale string
   */
  public static formatCurrency(
    amount: number,
    currency: SupportedCurrency = DEFAULT_CURRENCY
  ): string {
    const currDetails = SUPPORTED_CURRENCIES[currency] || SUPPORTED_CURRENCIES[DEFAULT_CURRENCY];
    const displayAmount = currDetails.decimalPlaces > 0 ? amount / Math.pow(10, currDetails.decimalPlaces) : amount;

    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currDetails.code.toUpperCase(),
      minimumFractionDigits: currDetails.decimalPlaces,
      maximumFractionDigits: currDetails.decimalPlaces,
    }).format(displayAmount);
  }

  /**
   * Converts standard decimal amount to smallest currency unit (e.g. $10.50 -> 1050 cents)
   */
  public static toSmallestUnit(amount: number, currency: SupportedCurrency = DEFAULT_CURRENCY): number {
    const currDetails = SUPPORTED_CURRENCIES[currency] || SUPPORTED_CURRENCIES[DEFAULT_CURRENCY];
    return Math.round(amount * Math.pow(10, currDetails.decimalPlaces));
  }

  /**
   * Converts smallest currency unit to standard decimal amount (e.g. 1050 cents -> $10.50)
   */
  public static fromSmallestUnit(amount: number, currency: SupportedCurrency = DEFAULT_CURRENCY): number {
    const currDetails = SUPPORTED_CURRENCIES[currency] || SUPPORTED_CURRENCIES[DEFAULT_CURRENCY];
    return amount / Math.pow(10, currDetails.decimalPlaces);
  }

  /**
   * Converts currency amount using exchange rate map or 1:1 fallback
   */
  public static convertCurrency(
    amount: number,
    from: SupportedCurrency,
    to: SupportedCurrency,
    exchangeRates: Record<string, number> = {}
  ): number {
    if (from === to) return amount;
    const rateKey = `${from.toLowerCase()}_to_${to.toLowerCase()}`;
    const reverseRateKey = `${to.toLowerCase()}_to_${from.toLowerCase()}`;

    let rate = exchangeRates[rateKey];
    if (!rate && exchangeRates[reverseRateKey]) {
      rate = 1 / exchangeRates[reverseRateKey];
    }
    if (!rate) {
      // Fallback relative rates against USD baseline
      const usdRates: Record<SupportedCurrency, number> = {
        usd: 1.0,
        eur: 0.92,
        gbp: 0.78,
        inr: 83.5,
        cad: 1.36,
        aud: 1.52,
        jpy: 155.0,
      };
      const fromUsd = usdRates[from] || 1;
      const toUsd = usdRates[to] || 1;
      rate = toUsd / fromUsd;
    }

    return Math.round(amount * rate);
  }

  // ==========================================
  // Tax Calculations
  // ==========================================

  /**
   * Calculates tax amount and taxable breakdown (inclusive or exclusive)
   */
  public static calculateTax(input: CalculateTaxInput): TaxCalculationResult {
    const { amount, taxRatePercentage, isInclusive = false } = input;
    const rateFraction = taxRatePercentage / 100;

    if (rateFraction <= 0 || amount <= 0) {
      return {
        taxableAmount: amount,
        taxAmount: 0,
        totalAmount: amount,
        effectiveRatePercentage: 0,
      };
    }

    if (isInclusive) {
      const taxableAmount = Math.round(amount / (1 + rateFraction));
      const taxAmount = amount - taxableAmount;
      return {
        taxableAmount,
        taxAmount,
        totalAmount: amount,
        effectiveRatePercentage: taxRatePercentage,
      };
    } else {
      const taxAmount = Math.round(amount * rateFraction);
      const totalAmount = amount + taxAmount;
      return {
        taxableAmount: amount,
        taxAmount,
        totalAmount,
        effectiveRatePercentage: taxRatePercentage,
      };
    }
  }

  // ==========================================
  // Coupon & Discount Calculations
  // ==========================================

  /**
   * Calculates exact discount object for a given amount and coupon
   */
  public static calculateDiscount(amount: number, coupon: Coupon): Discount {
    let calculatedDiscountAmount = 0;

    if (coupon.type === 'percentage' && coupon.percentOff) {
      calculatedDiscountAmount = Math.round((amount * coupon.percentOff) / 100);
    } else if (coupon.type === 'fixed_amount' && coupon.amountOff) {
      calculatedDiscountAmount = coupon.amountOff;
    }

    // Discount cannot exceed the transaction amount
    calculatedDiscountAmount = Math.min(calculatedDiscountAmount, amount);

    return {
      couponId: coupon.id,
      code: coupon.code,
      type: coupon.type,
      amountOff: coupon.amountOff,
      percentOff: coupon.percentOff,
      calculatedDiscountAmount,
    };
  }

  /**
   * Applies coupon to amount and returns summary breakdown
   */
  public static applyCoupon(
    amount: number,
    coupon: Coupon
  ): { originalAmount: number; discountAmount: number; finalAmount: number } {
    const discount = this.calculateDiscount(amount, coupon);
    const finalAmount = Math.max(0, amount - discount.calculatedDiscountAmount);

    return {
      originalAmount: amount,
      discountAmount: discount.calculatedDiscountAmount,
      finalAmount,
    };
  }

  // ==========================================
  // Subscription Proration & Date Calculations
  // ==========================================

  /**
   * Calculates subscription proration credit/charge when switching plans mid-cycle
   */
  public static calculateProration(input: CalculateProrationInput): ProrationResult {
    const { currentPlanAmount, newPlanAmount, periodStart, periodEnd, changeDate = new Date() } = input;

    const totalPeriodMs = Math.max(1, periodEnd.getTime() - periodStart.getTime());
    const remainingMs = Math.max(0, periodEnd.getTime() - changeDate.getTime());

    const totalDaysInPeriod = Math.ceil(totalPeriodMs / (1000 * 60 * 60 * 24));
    const remainingDays = Math.ceil(remainingMs / (1000 * 60 * 60 * 24));
    const remainingFraction = remainingMs / totalPeriodMs;

    const unusedAmount = Math.round(currentPlanAmount * remainingFraction);
    const newPlanProratedCharge = Math.round(newPlanAmount * remainingFraction);
    const netProratedAmount = newPlanProratedCharge - unusedAmount;

    return {
      unusedAmount,
      remainingDays,
      totalDaysInPeriod,
      proratedCredit: unusedAmount,
      newPlanProratedCharge,
      netProratedAmount,
    };
  }

  /**
   * Calculates next billing date given a start date and interval
   */
  public static calculateNextBillingDate(startDate: Date, interval: BillingInterval): Date {
    const nextDate = new Date(startDate.getTime());

    switch (interval) {
      case 'weekly':
        nextDate.setDate(nextDate.getDate() + 7);
        break;
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1);
        break;
      case 'quarterly':
        nextDate.setMonth(nextDate.getMonth() + 3);
        break;
      case 'yearly':
        nextDate.setFullYear(nextDate.getFullYear() + 1);
        break;
      case 'one_time':
      default:
        break;
    }

    return nextDate;
  }

  // ==========================================
  // Invoice Totals Calculation
  // ==========================================

  /**
   * Calculates line items subtotal, coupon discount, tax amount, and total
   */
  public static calculateInvoiceTotals(
    lineItems: Array<{ unitPrice: number; quantity: number }>,
    coupon?: Coupon,
    taxRatePercentage?: number
  ): { subtotal: number; discountAmount: number; taxAmount: number; total: number } {
    const subtotal = lineItems.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);

    let discountAmount = 0;
    if (coupon) {
      const discountObj = this.calculateDiscount(subtotal, coupon);
      discountAmount = discountObj.calculatedDiscountAmount;
    }

    const amountAfterDiscount = Math.max(0, subtotal - discountAmount);

    let taxAmount = 0;
    if (taxRatePercentage && taxRatePercentage > 0) {
      const taxRes = this.calculateTax({
        amount: amountAfterDiscount,
        currency: DEFAULT_CURRENCY,
        taxRatePercentage,
        isInclusive: false,
      });
      taxAmount = taxRes.taxAmount;
    }

    const total = amountAfterDiscount + taxAmount;

    return {
      subtotal,
      discountAmount,
      taxAmount,
      total,
    };
  }

  // ==========================================
  // Retry Policy Execution Engine
  // ==========================================

  /**
   * Executes an async operation with configurable retry policy (exponential backoff)
   */
  public static async executeWithRetry<T>(
    operation: () => Promise<T>,
    customRetryConfig?: Partial<RetryConfig>
  ): Promise<RetryPolicyResult<T>> {
    const config: RetryConfig = {
      ...DEFAULT_RETRY_CONFIG,
      ...customRetryConfig,
    };

    const attempts: Array<{
      attemptNumber: number;
      timestamp: Date;
      error?: string;
      durationMs: number;
    }> = [];

    let currentDelay = config.initialDelayMs;

    for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
      const startTime = Date.now();
      try {
        const result = await operation();
        attempts.push({
          attemptNumber: attempt,
          timestamp: new Date(),
          durationMs: Date.now() - startTime,
        });

        return {
          success: true,
          data: result,
          attempts,
        };
      } catch (err: any) {
        const durationMs = Date.now() - startTime;
        const errorMessage = err?.message || String(err);

        attempts.push({
          attemptNumber: attempt,
          timestamp: new Date(),
          error: errorMessage,
          durationMs,
        });

        if (attempt === config.maxAttempts) {
          return {
            success: false,
            attempts,
            error: err instanceof Error ? err : new Error(errorMessage),
          };
        }

        // Exponential backoff delay
        await new Promise((resolve) => setTimeout(resolve, currentDelay));
        currentDelay = Math.min(currentDelay * config.backoffFactor, config.maxDelayMs);
      }
    }

    return {
      success: false,
      attempts,
      error: new Error('Retry exhausted without result'),
    };
  }

  // ==========================================
  // Signature Verification
  // ==========================================

  /**
   * Verifies HMAC signature for webhooks
   */
  public static verifyHmacSignature(
    payload: string | Buffer,
    signature: string,
    secret: string,
    algorithm: string = 'sha256'
  ): boolean {
    if (!payload || !signature || !secret) return false;

    try {
      const hmac = crypto.createHmac(algorithm, secret);
      hmac.update(payload);
      const computedSignature = hmac.digest('hex');

      const expectedBuffer = Buffer.from(computedSignature, 'utf-8');
      const actualBuffer = Buffer.from(signature.replace(/^v\d+=/, ''), 'utf-8');

      if (expectedBuffer.length !== actualBuffer.length) {
        return false;
      }

      return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
    } catch {
      return false;
    }
  }
}
