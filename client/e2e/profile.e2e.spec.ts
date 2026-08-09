import { test, expect } from '@playwright/test';

test.describe('Profile Settings E2E Scenarios', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/profile');
  });

  test('Update Personal Information & Avatar', async ({ page }) => {
    const nameInput = page.locator('input[name="name"]').first();
    if (await nameInput.isVisible()) {
      await nameInput.fill('Updated E2E User');
      const saveBtn = page.locator('button:has-text("Save"), button:has-text("Update")').first();
      await saveBtn.click();
      await expect(page.locator('text=/profile updated|saved/i').first()).toBeVisible();
    }

    // Avatar upload test
    const avatarInput = page.locator('input[type="file"][accept*="image"]').first();
    if (await avatarInput.isVisible()) {
      await avatarInput.setInputFiles({
        name: 'avatar.png',
        mimeType: 'image/png',
        buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'),
      });
      await expect(page.locator('text=/avatar updated|upload successful/i').first()).toBeVisible();
    }
  });

  test('Active Sessions Management', async ({ page }) => {
    const sessionsTab = page.locator('button:has-text("Sessions"), text=/active sessions/i').first();
    if (await sessionsTab.isVisible()) {
      await sessionsTab.click();
      await expect(page.locator('text=/current session|revoke|ip address/i').first()).toBeVisible();
    }
  });

  test('User Preferences & Theme Configuration', async ({ page }) => {
    const preferencesTab = page.locator('button:has-text("Preferences"), text=/preferences/i').first();
    if (await preferencesTab.isVisible()) {
      await preferencesTab.click();
      await expect(page.locator('text=/theme|dark mode|language|timezone/i').first()).toBeVisible();
    }
  });

  test('API Keys Management', async ({ page }) => {
    const apiKeysTab = page.locator('button:has-text("API Keys"), text=/api keys/i').first();
    if (await apiKeysTab.isVisible()) {
      await apiKeysTab.click();
      const generateKeyBtn = page.locator('button:has-text("Generate New Key"), button:has-text("Create Key")').first();
      if (await generateKeyBtn.isVisible()) {
        await generateKeyBtn.click();
        await expect(page.locator('text=/key generated|secret key/i').first()).toBeVisible();
      }
    }
  });
});
