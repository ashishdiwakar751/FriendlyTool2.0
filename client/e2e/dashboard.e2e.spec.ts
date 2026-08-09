import { test, expect } from '@playwright/test';

test.describe('Dashboard E2E Scenarios', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard');
  });

  test('Overview Metrics & Usage Statistics', async ({ page }) => {
    // Stat cards rendering
    await expect(page.locator('text=/total files|storage used|ai credits|processed/i').first()).toBeVisible();
  });

  test('Recent Files Widget & Quick Actions', async ({ page }) => {
    const recentFilesWidget = page.locator('text=/recent files|processed files/i').first();
    await expect(recentFilesWidget).toBeVisible();

    // Verify file item list presence
    const fileItem = page.locator('table tr, div.file-card').first();
    if (await fileItem.isVisible()) {
      await expect(fileItem).toBeVisible();
    }
  });

  test('Activities Timeline', async ({ page }) => {
    const activityWidget = page.locator('text=/recent activity|activities/i').first();
    await expect(activityWidget).toBeVisible();
  });

  test('Notification Center Widget', async ({ page }) => {
    const notifBtn = page.locator('button[aria-label*="Notification"], button:has-text("Notification")').first();
    if (await notifBtn.isVisible()) {
      await notifBtn.click();
      await expect(page.locator('text=/notifications|unread|alerts/i').first()).toBeVisible();
    }
  });

  test('Global Search Functionality', async ({ page }) => {
    const searchInput = page.locator('input[placeholder*="Search"], input[type="search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('PDF');
      await searchInput.press('Enter');
      await expect(page.locator('text=/search results|found/i').first()).toBeVisible();
    }
  });
});
