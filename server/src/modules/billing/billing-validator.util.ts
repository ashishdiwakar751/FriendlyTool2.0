/**
 * Phase 11.1 — Billing Foundation
 * Billing Validator Utilities
 * Pure input validation and schema boundary checking for Plans, Subscriptions, Payments, Coupons, Tax, and Webhooks.
 */

import {
  BILLING_INTERVALS,
  SUPPORTED_CURRENCIES,
  SUPPORTED_PROVIDERS,
} from './billing.constants.js';
import {
  CalculateTaxInput,
  CouponType,
  CreateCouponInput,
  CreatePaymentInput,
  CreatePlanInput,
  CreateSubscriptionInput,
  PaymentProvider,
  SupportedCurrency,
} from './billing.types.js';

export interface ValidationResult<T> {
  isValid: boolean;
  errors: string[];
  data?: T;
}

export class BillingValidatorUtil {
  /**
   * Validates provider string
   */
  public static validateProvider(provider: unknown): provider is PaymentProvider {
    return (
      typeof provider === 'string' &&
      SUPPORTED_PROVIDERS.includes(provider.toLowerCase() as PaymentProvider)
    );
  }

  /**
   * Validates currency string
   */
  public static validateCurrency(currency: unknown): currency is SupportedCurrency {
    return (
      typeof currency === 'string' &&
      Object.keys(SUPPORTED_CURRENCIES).includes(currency.toLowerCase() as SupportedCurrency)
    );
  }

  /**
   * Validates plan creation payload
   */
  public static validatePlanInput(input: unknown): ValidationResult<CreatePlanInput> {
    const errors: string[] = [];
    if (!input || typeof input !== 'object') {
      return { isValid: false, errors: ['Input must be a non-null object.'] };
    }

    const payload = input as Record<string, any>;

    if (!payload.name || typeof payload.name !== 'string' || payload.name.trim().length === 0) {
      errors.push('Plan name is required and must be a non-empty string.');
    }

    if (!payload.code || typeof payload.code !== 'string' || payload.code.trim().length === 0) {
      errors.push('Plan code is required and must be a non-empty string.');
    }

    if (!this.validateCurrency(payload.currency)) {
      errors.push(
        `Invalid currency "${payload.currency}". Supported: ${Object.keys(SUPPORTED_CURRENCIES).join(', ')}.`
      );
    }

    if (typeof payload.amount !== 'number' || payload.amount < 0 || !Number.isFinite(payload.amount)) {
      errors.push('Plan amount must be a finite non-negative number.');
    }

    if (!payload.interval || !BILLING_INTERVALS.includes(payload.interval)) {
      errors.push(
        `Invalid billing interval "${payload.interval}". Supported: ${BILLING_INTERVALS.join(', ')}.`
      );
    }

    if (payload.trialDays !== undefined && (typeof payload.trialDays !== 'number' || payload.trialDays < 0)) {
      errors.push('Trial days must be a non-negative number.');
    }

    return {
      isValid: errors.length === 0,
      errors,
      data: errors.length === 0 ? (payload as CreatePlanInput) : undefined,
    };
  }

  /**
   * Validates subscription creation payload
   */
  public static validateSubscriptionInput(input: unknown): ValidationResult<CreateSubscriptionInput> {
    const errors: string[] = [];
    if (!input || typeof input !== 'object') {
      return { isValid: false, errors: ['Subscription input must be an object.'] };
    }

    const payload = input as Record<string, any>;

    if (!payload.userId || typeof payload.userId !== 'string') {
      errors.push('userId is required.');
    }

    if (!this.validateProvider(payload.provider)) {
      errors.push(`Invalid provider "${payload.provider}".`);
    }

    if (!payload.planId || typeof payload.planId !== 'string') {
      errors.push('planId is required.');
    }

    if (payload.quantity !== undefined && (typeof payload.quantity !== 'number' || payload.quantity < 1)) {
      errors.push('Quantity must be an integer greater than or equal to 1.');
    }

    return {
      isValid: errors.length === 0,
      errors,
      data: errors.length === 0 ? (payload as CreateSubscriptionInput) : undefined,
    };
  }

  /**
   * Validates payment input payload
   */
  public static validatePaymentInput(input: unknown): ValidationResult<CreatePaymentInput> {
    const errors: string[] = [];
    if (!input || typeof input !== 'object') {
      return { isValid: false, errors: ['Payment input must be an object.'] };
    }

    const payload = input as Record<string, any>;

    if (!payload.userId || typeof payload.userId !== 'string') {
      errors.push('userId is required.');
    }

    if (!this.validateProvider(payload.provider)) {
      errors.push(`Invalid provider "${payload.provider}".`);
    }

    if (!this.validateCurrency(payload.currency)) {
      errors.push(`Invalid currency "${payload.currency}".`);
    }

    if (typeof payload.amount !== 'number' || payload.amount <= 0 || !Number.isFinite(payload.amount)) {
      errors.push('Payment amount must be a positive number.');
    }

    return {
      isValid: errors.length === 0,
      errors,
      data: errors.length === 0 ? (payload as CreatePaymentInput) : undefined,
    };
  }

  /**
   * Validates coupon input payload
   */
  public static validateCouponInput(input: unknown): ValidationResult<CreateCouponInput> {
    const errors: string[] = [];
    if (!input || typeof input !== 'object') {
      return { isValid: false, errors: ['Coupon input must be an object.'] };
    }

    const payload = input as Record<string, any>;

    if (!payload.code || typeof payload.code !== 'string' || payload.code.trim().length === 0) {
      errors.push('Coupon code is required.');
    }

    if (!payload.name || typeof payload.name !== 'string') {
      errors.push('Coupon name is required.');
    }

    const validTypes: CouponType[] = ['percentage', 'fixed_amount'];
    if (!payload.type || !validTypes.includes(payload.type)) {
      errors.push('Coupon type must be either "percentage" or "fixed_amount".');
    }

    if (payload.type === 'percentage') {
      if (typeof payload.percentOff !== 'number' || payload.percentOff <= 0 || payload.percentOff > 100) {
        errors.push('percentOff must be a number between 1 and 100.');
      }
    } else if (payload.type === 'fixed_amount') {
      if (typeof payload.amountOff !== 'number' || payload.amountOff <= 0) {
        errors.push('amountOff must be a positive number.');
      }
    }

    if (payload.validFrom && payload.validUntil) {
      const from = new Date(payload.validFrom).getTime();
      const until = new Date(payload.validUntil).getTime();
      if (until <= from) {
        errors.push('validUntil must be after validFrom.');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      data: errors.length === 0 ? (payload as CreateCouponInput) : undefined,
    };
  }

  /**
   * Validates tax calculation payload
   */
  public static validateTaxInput(input: unknown): ValidationResult<CalculateTaxInput> {
    const errors: string[] = [];
    if (!input || typeof input !== 'object') {
      return { isValid: false, errors: ['Tax calculation input must be an object.'] };
    }

    const payload = input as Record<string, any>;

    if (typeof payload.amount !== 'number' || payload.amount < 0) {
      errors.push('Taxable amount must be a non-negative number.');
    }

    if (!this.validateCurrency(payload.currency)) {
      errors.push(`Invalid currency "${payload.currency}".`);
    }

    if (
      typeof payload.taxRatePercentage !== 'number' ||
      payload.taxRatePercentage < 0 ||
      payload.taxRatePercentage > 100
    ) {
      errors.push('taxRatePercentage must be a number between 0 and 100.');
    }

    return {
      isValid: errors.length === 0,
      errors,
      data: errors.length === 0 ? (payload as CalculateTaxInput) : undefined,
    };
  }

  /**
   * Validates webhook header signature and secret
   */
  public static validateWebhookHeader(
    signatureHeader?: string,
    secret?: string
  ): { isValid: boolean; error?: string } {
    if (!signatureHeader || signatureHeader.trim().length === 0) {
      return { isValid: false, error: 'Missing webhook signature header.' };
    }

    if (!secret || secret.trim().length === 0) {
      return { isValid: false, error: 'Missing webhook signing secret.' };
    }

    return { isValid: true };
  }
}
