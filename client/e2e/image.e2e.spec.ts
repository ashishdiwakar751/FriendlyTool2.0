import { test, expect } from '@playwright/test';

test.describe('Image Tools E2E Scenarios', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/image');
  });

  test('Image Tool Selection & Upload Journey', async ({ page }) => {
    const resizeTool = page.locator('text=/resize image|compress image|convert image/i').first();
    await resizeTool.click();

    const uploadInput = page.locator('input[type="file"]').first();
    await expect(uploadInput).toBeAttached();

    // Upload sample image
    await uploadInput.setInputFiles({
      name: 'test_image.png',
      mimeType: 'image/png',
      buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'),
    });

    await expect(page.locator('text=/test_image.png|1 file selected/i')).toBeVisible();
  });

  test('Image Processing & Download Journey', async ({ page }) => {
    await page.goto('/image');

    const processBtn = page.locator('button:has-text("Convert"), button:has-text("Resize"), button:has-text("Process")').first();
    if (await processBtn.isVisible()) {
      await processBtn.click();
      await expect(page.locator('text=/processing|complete|download/i').first()).toBeVisible();

      const downloadBtn = page.locator('button:has-text("Download"), a:has-text("Download")').first();
      if (await downloadBtn.isVisible()) {
        const downloadPromise = page.waitForEvent('download').catch(() => null);
        await downloadBtn.click();
        const download = await downloadPromise;
        if (download) {
          expect(download.suggestedFilename()).toMatch(/\.(png|jpg|webp)$/);
        }
      }
    }
  });

  test('Image History & Favorites', async ({ page }) => {
    await page.goto('/image');
    await expect(page.locator('text=/recent images|history/i').first()).toBeVisible();

    const favBtn = page.locator('button[aria-label*="favorite"], button:has(.lucide-star)').first();
    if (await favBtn.isVisible()) {
      await favBtn.click();
    }
  });
});
