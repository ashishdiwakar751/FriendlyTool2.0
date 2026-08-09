import { test, expect } from '@playwright/test';

test.describe('Landing Page E2E Scenarios', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('Navbar Navigation & Smooth Scroll', async ({ page }) => {
    await expect(page.locator('header')).toBeVisible();

    // Verify nav link clicks scroll to sections
    const featuresBtn = page.locator('header button:has-text("Features")');
    await featuresBtn.click();
    await expect(page.locator('#features')).toBeInViewport();

    const pricingBtn = page.locator('header button:has-text("Pricing")');
    await pricingBtn.click();
    await expect(page.locator('#pricing')).toBeInViewport();
  });

  test('Tool Discovery & Filtering', async ({ page }) => {
    const toolsSection = page.locator('#tools');
    await expect(toolsSection).toBeVisible();

    // Test tool category filters
    const pdfFilter = page.locator('button:has-text("PDF Tools"), button:has-text("PDF")').first();
    if (await pdfFilter.isVisible()) {
      await pdfFilter.click();
      await expect(page.locator('text=/merge|compress|split|pdf/i').first()).toBeVisible();
    }

    const imageFilter = page.locator('button:has-text("Image Tools"), button:has-text("Image")').first();
    if (await imageFilter.isVisible()) {
      await imageFilter.click();
      await expect(page.locator('text=/resize|crop|convert|image/i').first()).toBeVisible();
    }
  });

  test('Pricing Toggles & Plan Details', async ({ page }) => {
    const pricingSection = page.locator('#pricing');
    await expect(pricingSection).toBeVisible();

    // Check billing toggle (Monthly / Annual)
    const annualToggle = page.locator('button:has-text("Annual"), button:has-text("Yearly")');
    if (await annualToggle.isVisible()) {
      await annualToggle.click();
      await expect(page.locator('text=/save|discount|20%/i').first()).toBeVisible();
    }
  });

  test('FAQ Accordions', async ({ page }) => {
    const faqSection = page.locator('#faq');
    await expect(faqSection).toBeVisible();

    // Click first FAQ item to expand
    const faqQuestion = page.locator('#faq button, #faq [role="button"]').first();
    await faqQuestion.click();
    await expect(page.locator('#faq p, #faq div.answer').first()).toBeVisible();
  });

  test('Call To Action (CTA) Navigation', async ({ page }) => {
    const ctaBtn = page.locator('a:has-text("Get Started"), button:has-text("Get Started")').first();
    await ctaBtn.click();
    await expect(page).toHaveURL(/.*register|.*dashboard/);
  });
});
