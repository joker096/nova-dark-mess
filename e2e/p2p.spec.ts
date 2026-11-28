import { test, expect } from '@playwright/test';

test.describe('P2P Connection Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('can open anonymous messenger', async ({ page }) => {
    await page.click('button[aria-label="Contacts"]');
    await expect(page.locator('text=Anonymous Messenger')).toBeVisible({ timeout: 5000 });
    
    await page.click('text=Anonymous Messenger');
    await expect(page.locator('text=Start anonymous chat')).toBeVisible({ timeout: 5000 });
  });

  test('can create anonymous identity', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    await page.click('button[aria-label="Contacts"]');
    await page.click('text=Anonymous Messenger');
    
    await page.click('text=Create Identity');
    await expect(page.locator('text=Your anonymous ID')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Chat Functionality', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('can open a chat and send message', async ({ page }) => {
    await page.click('button[aria-label="Chats"]');
    await expect(page.locator('text=Katie Rogers')).toBeVisible({ timeout: 5000 });
    
    await page.click('text=Katie Rogers');
    await expect(page.locator('textarea[placeholder*="Message" i]')).toBeVisible({ timeout: 5000 });
    
    await page.fill('textarea[placeholder*="Message" i]', 'Hello from E2E test');
    await page.keyboard.press('Enter');
    
    await expect(page.locator('text=Hello from E2E test')).toBeVisible({ timeout: 5000 });
  });

  test('can pin/unpin a message', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    await page.click('button[aria-label="Chats"]');
    await page.click('text=Katie Rogers');
    
    // Send a message first
    await page.fill('textarea[placeholder*="Message" i]', 'Message to pin');
    await page.keyboard.press('Enter');
    
    await expect(page.locator('text=Message to pin')).toBeVisible({ timeout: 5000 });
    
    // Hover to show actions and pin
    await page.hover('text=Message to pin');
    await page.click('button[aria-label="Pin message"]');
    
    await expect(page.locator('text=Message to pin').locator('..').locator('[aria-label="Unpin message"]')).toBeVisible({ timeout: 5000 });
  });
});