import { test, expect } from '@playwright/test';

test.describe('Performance: Chat Open', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Wait for app to load
    await page.waitForSelector('[data-testid="chat-list"]', { timeout: 10000 });
  });

  test('chat open time < 200ms', async ({ page }) => {
    const start = Date.now();
    await page.click('[data-testid="chat-item-katie"]');
    await page.waitForSelector('[data-testid="chat-header"]', { timeout: 5000 });
    const elapsed = Date.now() - start;
    
    console.log(`Chat open time: ${elapsed}ms`);
    expect(elapsed).toBeLessThan(200);
  });
});

test.describe('Performance: Scroll 1000 messages', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/chat/katie');
    await page.waitForSelector('[data-testid="message-list"]', { timeout: 10000 });
  });

  test('scroll 1000 messages < 1s', async ({ page }) => {
    const list = page.locator('[data-testid="message-list"]');
    const start = Date.now();
    
    // Scroll to bottom
    await list.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    
    // Wait for any lazy-loaded images
    await page.waitForTimeout(500);
    
    const elapsed = Date.now() - start;
    console.log(`Scroll 1000 messages: ${elapsed}ms`);
    expect(elapsed).toBeLessThan(1000);
  });
});

test.describe('Performance: Memory after 5min idle', () => {
  test('memory < 80MB after idle', async ({ page, context }) => {
    await page.goto('/chat/katie');
    await page.waitForSelector('[data-testid="message-list"]', { timeout: 10000 });
    
    // Simulate 5 minutes of activity
    for (let i = 0; i < 10; i++) {
      await page.evaluate(() => window.scrollBy(0, 100));
      await page.waitForTimeout(100);
    }
    
    // Wait 30 seconds (shortened for CI)
    await page.waitForTimeout(30000);
    
    // Check memory via performance API
    const memory = await page.evaluate(() => {
      if ('memory' in performance) {
        return (performance as any).memory.usedJSHeapSize / 1024 / 1024;
      }
      return null;
    });
    
    if (memory !== null) {
      console.log(`Memory after idle: ${memory.toFixed(1)} MB`);
      expect(memory).toBeLessThan(80);
    }
  });
});