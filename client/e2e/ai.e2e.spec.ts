import { test, expect } from '@playwright/test';

test.describe('AI Tools E2E Scenarios', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/ai');
  });

  test('AI Chat & Streaming Prompt Journey', async ({ page }) => {
    const promptInput = page.locator('textarea[placeholder*="Ask"], input[placeholder*="Ask"]').first();
    await expect(promptInput).toBeVisible();

    await promptInput.fill('Hello AI Assistant, summarize the benefits of FriendlyTool.');
    const sendBtn = page.locator('button[type="submit"], button:has-text("Send")').first();
    await sendBtn.click();

    await expect(page.locator('text=/friendlytool|assistant|response/i').first()).toBeVisible();
  });

  test('AI Provider & Model Switching', async ({ page }) => {
    const providerDropdown = page.locator('button:has-text("OpenAI"), button:has-text("Anthropic"), select[name="provider"]').first();
    if (await providerDropdown.isVisible()) {
      await providerDropdown.click();
      const nextProvider = page.locator('text=/gemini|claude|gpt-4/i').first();
      if (await nextProvider.isVisible()) {
        await nextProvider.click();
      }
    }
  });

  test('AI Assistant Tools (OCR, Translation, Summarization)', async ({ page }) => {
    // OCR Tab / Tool
    const ocrTab = page.locator('button:has-text("OCR"), text=/ocr/i').first();
    if (await ocrTab.isVisible()) {
      await ocrTab.click();
      await expect(page.locator('text=/extract text|upload/i').first()).toBeVisible();
    }

    // Translation Tab / Tool
    const translateTab = page.locator('button:has-text("Translation"), text=/translate/i').first();
    if (await translateTab.isVisible()) {
      await translateTab.click();
      await expect(page.locator('text=/target language|translate/i').first()).toBeVisible();
    }

    // Summarization Tab / Tool
    const summarizeTab = page.locator('button:has-text("Summarize"), text=/summarizer/i').first();
    if (await summarizeTab.isVisible()) {
      await summarizeTab.click();
      await expect(page.locator('text=/summary|summary length/i').first()).toBeVisible();
    }
  });

  test('Conversation History Panel', async ({ page }) => {
    const historyItem = page.locator('button:has-text("Previous Chat"), div.conversation-item').first();
    if (await historyItem.isVisible()) {
      await historyItem.click();
      await expect(page.locator('text=/chat history|messages/i').first()).toBeVisible();
    }
  });
});
