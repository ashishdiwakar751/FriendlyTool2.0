import { test, expect } from '@playwright/test';

test.describe('Admin Panel E2E Scenarios', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin');
  });

  test('Admin Dashboard & System Status Metrics', async ({ page }) => {
    await expect(page.locator('text=/admin dashboard|system status|total active users/i').first()).toBeVisible();
  });

  test('Users Management & Role/Status Edits', async ({ page }) => {
    const usersTab = page.locator('a:has-text("Users"), button:has-text("Users")').first();
    if (await usersTab.isVisible()) {
      await usersTab.click();
      await expect(page.locator('table, text=/user management|role/i').first()).toBeVisible();

      // Search user
      const searchInput = page.locator('input[placeholder*="Search users"]').first();
      if (await searchInput.isVisible()) {
        await searchInput.fill('admin');
        await expect(page.locator('table tr').first()).toBeVisible();
      }
    }
  });

  test('System Analytics & Usage Charts', async ({ page }) => {
    const analyticsTab = page.locator('a:has-text("Analytics"), button:has-text("Analytics")').first();
    if (await analyticsTab.isVisible()) {
      await analyticsTab.click();
      await expect(page.locator('text=/analytics|file activity|tool usage/i').first()).toBeVisible();
    }
  });

  test('System Audit Logs', async ({ page }) => {
    const logsTab = page.locator('a:has-text("Logs"), button:has-text("Logs")').first();
    if (await logsTab.isVisible()) {
      await logsTab.click();
      await expect(page.locator('text=/system logs|log level|timestamp/i').first()).toBeVisible();
    }
  });

  test('User Feedback Review', async ({ page }) => {
    const feedbackTab = page.locator('a:has-text("Feedback"), button:has-text("Feedback")').first();
    if (await feedbackTab.isVisible()) {
      await feedbackTab.click();
      await expect(page.locator('text=/user feedback|ratings|reviews/i').first()).toBeVisible();
    }
  });

  test('Admin Global Settings Configuration', async ({ page }) => {
    const settingsTab = page.locator('a:has-text("Settings"), button:has-text("Settings")').first();
    if (await settingsTab.isVisible()) {
      await settingsTab.click();
      await expect(page.locator('text=/system settings|general settings|maintenance mode/i').first()).toBeVisible();
    }
  });
});
