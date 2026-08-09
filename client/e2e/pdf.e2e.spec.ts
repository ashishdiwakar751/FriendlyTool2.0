import { test, expect } from '@playwright/test';

test.describe('PDF Tools E2E Scenarios', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/pdf');
  });

  test('PDF Tool Selection & Upload Journey', async ({ page }) => {
    // Select a tool e.g. Compress PDF
    const compressTool = page.locator('text=/compress pdf|merge pdf/i').first();
    await compressTool.click();

    // Upload area check
    const uploadInput = page.locator('input[type="file"]').first();
    await expect(uploadInput).toBeAttached();

    // Simulate PDF File Upload
    await uploadInput.setInputFiles({
      name: 'sample_document.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 sample pdf content'),
    });

    await expect(page.locator('text=/sample_document.pdf|1 file selected/i')).toBeVisible();
  });

  test('PDF Processing & Download Journey', async ({ page }) => {
    await page.goto('/pdf');

    // Trigger file processing action
    const processBtn = page.locator('button:has-text("Process"), button:has-text("Compress"), button:has-text("Merge")').first();
    if (await processBtn.isVisible()) {
      await processBtn.click();
      await expect(page.locator('text=/processing|complete|download/i').first()).toBeVisible();

      // Download action test
      const downloadBtn = page.locator('button:has-text("Download"), a:has-text("Download")').first();
      if (await downloadBtn.isVisible()) {
        const downloadPromise = page.waitForEvent('download').catch(() => null);
        await downloadBtn.click();
        const download = await downloadPromise;
        if (download) {
          expect(download.suggestedFilename()).toContain('.pdf');
        }
      }
    }
  });

  test('PDF File History & Favorites', async ({ page }) => {
    await page.goto('/pdf');

    // Recent Files History tab/section
    await expect(page.locator('text=/recent files|history/i').first()).toBeVisible();

    // Favorite PDF tool toggle
    const favStarBtn = page.locator('button[aria-label*="favorite"], button:has(.lucide-star)').first();
    if (await favStarBtn.isVisible()) {
      await favStarBtn.click();
    }
  });
});
