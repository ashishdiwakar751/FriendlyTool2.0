import { test, expect } from '@playwright/test';

test.describe('Notification System E2E Scenarios', () => {
  test('Email & Push Notification Preferences', async ({ page }) => {
    await page.goto('/profile');

    const notifSettingsTab = page.locator('button:has-text("Notification Settings"), text=/notifications/i').first();
    if (await notifSettingsTab.isVisible()) {
      await notifSettingsTab.click();

      // Email notifications toggle
      const emailToggle = page.locator('input[name="emailNotifications"], input[aria-label*="Email"]').first();
      if (await emailToggle.isVisible()) {
        await emailToggle.click();
      }

      // Push notifications toggle
      const pushToggle = page.locator('input[name="pushNotifications"], input[aria-label*="Push"]').first();
      if (await pushToggle.isVisible()) {
        await pushToggle.click();
      }

      await expect(page.locator('text=/preferences saved|settings updated/i').first()).toBeVisible();
    }
  });

  test('In-App Notification Drawer & Unread Count Badge', async ({ page }) => {
    await page.goto('/dashboard');

    const notifBell = page.locator('button[aria-label*="Notification"], button:has(.lucide-bell)').first();
    if (await notifBell.isVisible()) {
      await notifBell.click();
      await expect(page.locator('text=/notifications|mark all as read/i').first()).toBeVisible();

      const markReadBtn = page.locator('button:has-text("Mark all as read")').first();
      if (await markReadBtn.isVisible()) {
        await markReadBtn.click();
        await expect(page.locator('text=/0 unread|all caught up/i').first()).toBeVisible();
      }
    }
  });
});
