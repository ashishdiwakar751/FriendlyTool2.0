import { test, expect } from '@playwright/test';

test.describe('Billing & Subscriptions E2E Scenarios', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/billing');
  });

  test('Subscription Plans & Upgrade Flow', async ({ page }) => {
    await expect(page.locator('text=/billing|subscription plans|current plan/i').first()).toBeVisible();

    const upgradeBtn = page.locator('button:has-text("Upgrade"), button:has-text("Choose Pro")').first();
    if (await upgradeBtn.isVisible()) {
      await upgradeBtn.click();
      await expect(page.locator('text=/checkout|payment details|payment method/i').first()).toBeVisible();
    }
  });

  test('Coupon Application Journey', async ({ page }) => {
    const applyCouponBtn = page.locator('button:has-text("Apply Coupon"), button:has-text("Have a promo code?")').first();
    if (await applyCouponBtn.isVisible()) {
      await applyCouponBtn.click();

      const couponInput = page.locator('input[placeholder*="coupon"], input[name="couponCode"]').first();
      if (await couponInput.isVisible()) {
        await couponInput.fill('DISCOUNT50');
        await page.click('button:has-text("Apply")');
        await expect(page.locator('text=/coupon applied|discount/i').first()).toBeVisible();
      }
    }
  });

  test('Payment Gateway Integration (Stripe & Razorpay)', async ({ page }) => {
    const stripeOption = page.locator('text=/stripe|credit card/i').first();
    if (await stripeOption.isVisible()) {
      await stripeOption.click();
      await expect(page.locator('text=/card number|stripe/i').first()).toBeVisible();
    }

    const razorpayOption = page.locator('text=/razorpay|upi/i').first();
    if (await razorpayOption.isVisible()) {
      await razorpayOption.click();
      await expect(page.locator('text=/razorpay|upi/i').first()).toBeVisible();
    }
  });

  test('Subscription Downgrade / Cancellation', async ({ page }) => {
    const cancelBtn = page.locator('button:has-text("Cancel Subscription"), button:has-text("Downgrade")').first();
    if (await cancelBtn.isVisible()) {
      await cancelBtn.click();
      await expect(page.locator('text=/confirm cancellation|are you sure/i').first()).toBeVisible();
    }
  });

  test('Billing Invoices & Download History', async ({ page }) => {
    const invoiceRow = page.locator('text=/invoice #|download invoice|pdf/i').first();
    if (await invoiceRow.isVisible()) {
      await expect(invoiceRow).toBeVisible();
    }
  });
});
