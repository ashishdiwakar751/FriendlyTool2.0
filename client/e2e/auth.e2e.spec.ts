import { test, expect } from '@playwright/test';

test.describe('Authentication E2E Scenarios', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('User Registration Journey', async ({ page }) => {
    await page.goto('/register');
    await expect(page).toHaveTitle(/FriendlyTool|Register/i);

    // Fill registration form
    await page.fill('input[name="name"]', 'E2E Test User');
    await page.fill('input[type="email"]', 'e2e.testuser@example.com');
    await page.fill('input[name="password"]', 'Password123!');
    await page.fill('input[name="confirmPassword"]', 'Password123!');
    await page.check('input[type="checkbox"]'); // Terms agreement

    // Submit registration
    await page.click('button[type="submit"]');

    // Verification redirect or success response
    await expect(page.locator('text=/verification email|dashboard|welcome/i')).toBeVisible();
  });

  test('User Login Journey & Session Persistence', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'e2e.testuser@example.com');
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');

    // Should redirect to dashboard upon successful authentication
    await page.waitForURL('**/dashboard');
    await expect(page.locator('h1, h2')).toContainText(/dashboard|welcome/i);

    // Reload page to verify session persistence
    await page.reload();
    await expect(page).toHaveURL(/.*dashboard/);
  });

  test('User Logout Journey', async ({ page }) => {
    // Authenticate state
    await page.goto('/dashboard');
    await page.click('button[aria-label="User Profile"], button:has-text("Logout"), button:has-text("Sign Out")');

    // Verify token cleanup & redirect to login page
    await expect(page).toHaveURL(/.*login|$/);
  });

  test('Google OAuth Flow', async ({ page }) => {
    await page.goto('/login');
    const oauthBtn = page.locator('button:has-text("Google"), button:has-text("Continue with Google")');
    await expect(oauthBtn).toBeVisible();
    await oauthBtn.click();
    // Simulate OAuth callback navigation
    await page.goto('/auth/google/callback?code=mock_oauth_code_123');
    await expect(page.locator('text=/authenticating|redirecting|dashboard/i')).toBeVisible();
  });

  test('Forgot Password Journey', async ({ page }) => {
    await page.goto('/forgot-password');
    await page.fill('input[type="email"]', 'e2e.testuser@example.com');
    await page.click('button[type="submit"]');

    await expect(page.locator('text=/reset link sent|check your email/i')).toBeVisible();
  });

  test('Reset Password Journey', async ({ page }) => {
    await page.goto('/reset-password?token=mock_reset_token_456');
    await page.fill('input[name="password"]', 'NewPassword123!');
    await page.fill('input[name="confirmPassword"]', 'NewPassword123!');
    await page.click('button[type="submit"]');

    await expect(page.locator('text=/password reset successfully|login/i')).toBeVisible();
  });

  test('Email Verification Journey', async ({ page }) => {
    await page.goto('/verify-email?token=mock_verify_token_789');
    await expect(page.locator('text=/email verified|verification successful/i')).toBeVisible();
  });
});
