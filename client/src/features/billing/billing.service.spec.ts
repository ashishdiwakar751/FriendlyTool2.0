import { describe, it, expect, beforeEach, vi } from 'vitest';
import { billingService } from './billing.service.js';
import { appFoundationService } from '../../services/app.service.js';

describe('BillingService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('getPlans', () => {
    it('returns cached plans if available', async () => {
      const mockPlans = [{ id: 'pro' }];
      vi.spyOn(appFoundationService, 'cache').mockReturnValue(mockPlans);
      
      const result = await billingService.getPlans();
      expect(result).toEqual(mockPlans);
    });

    it('fetches from API', async () => {
      const mockPlans = [{ id: 'pro' }];
      vi.spyOn(appFoundationService, 'cache').mockReturnValue(undefined);
      vi.spyOn(appFoundationService, 'request').mockResolvedValue({ success: true, data: mockPlans });
      
      const result = await billingService.getPlans();
      expect(result).toEqual(mockPlans);
      expect(appFoundationService.request).toHaveBeenCalledWith(expect.objectContaining({ url: '/api/v1/billing/plans' }));
    });
  });

  describe('upgradePlan', () => {
    it('calls API and caches result', async () => {
      const mockSub = { id: 'sub_1' };
      vi.spyOn(appFoundationService, 'request').mockResolvedValue({ success: true, data: { success: true, subscription: mockSub } });
      const cacheSpy = vi.spyOn(appFoundationService, 'cache');
      
      const result = await billingService.upgradePlan('pro', 'monthly', 'stripe');
      expect(result.success).toBe(true);
      expect(cacheSpy).toHaveBeenCalledWith('billing_current_subscription', undefined);
    });

    it('falls back to mock if API fails', async () => {
      vi.spyOn(appFoundationService, 'request').mockRejectedValue(new Error());
      vi.spyOn(appFoundationService, 'cache').mockReturnValue(undefined);
      vi.spyOn(appFoundationService, 'showToast').mockImplementation(() => {});

      const result = await billingService.upgradePlan('pro', 'monthly', 'stripe');
      expect(result.success).toBe(true);
      expect(appFoundationService.showToast).toHaveBeenCalledWith('success', expect.stringContaining('Successfully updated'));
    });
  });

  describe('validateCoupon', () => {
    it('returns valid coupon for WELCOME20', async () => {
      const coupon = await billingService.validateCoupon('welcome20');
      expect(coupon.valid).toBe(true);
      expect(coupon.discountValue).toBe(20);
    });

    it('returns invalid coupon for unknown code', async () => {
      const coupon = await billingService.validateCoupon('unknown');
      expect(coupon.valid).toBe(false);
    });
  });

  describe('addPaymentMethod', () => {
    it('adds new method and returns it', async () => {
      vi.spyOn(appFoundationService, 'cache').mockReturnValue([]);
      vi.spyOn(appFoundationService, 'showToast').mockImplementation(() => {});

      const method = await billingService.addPaymentMethod('stripe', 'token');
      expect(method.provider).toBe('stripe');
      expect(method.type).toBe('card');
      expect(appFoundationService.showToast).toHaveBeenCalledWith('success', expect.stringContaining('added successfully'));
    });
  });
});
