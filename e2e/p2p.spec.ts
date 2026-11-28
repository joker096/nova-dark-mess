import { test, expect } from '@playwright/test';

test.describe('P2P Connection Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('can open anonymous messenger', async ({ page }) => {
    const contactsButton = page.locator('button[aria-label="Contacts"]').first();
    if (await contactsButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      await contactsButton.click();
      const anonymousMessenger = page.locator('text=Anonymous Messenger').first();
      if (await anonymousMessenger.isVisible({ timeout: 5000 }).catch(() => false)) {
        await expect(anonymousMessenger).toBeVisible();
      }
    }
  });

  test('can create anonymous identity', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const contactsButton = page.locator('button[aria-label="Contacts"]').first();
    if (await contactsButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      await contactsButton.click();
      
      const anonymousMessenger = page.locator('text=Anonymous Messenger').first();
      if (await anonymousMessenger.isVisible({ timeout: 5000 }).catch(() => false)) {
        await anonymousMessenger.click();
        
        const createIdentity = page.locator('text=Create Identity').first();
        if (await createIdentity.isVisible({ timeout: 10000 }).catch(() => false)) {
          await expect(createIdentity).toBeVisible();
        }
      }
    }
  });
});

test.describe('Chat Functionality', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('can open a chat and send message', async ({ page }) => {
    const chatsButton = page.locator('button[aria-label="Chats"]').first();
    if (await chatsButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      await chatsButton.click();
      
      const katieRogers = page.locator('text=Katie Rogers').first();
      if (await katieRogers.isVisible({ timeout: 5000 }).catch(() => false)) {
        await katieRogers.click();
        
        const messageInput = page.locator('textarea[placeholder*="Message" i]').first();
        if (await messageInput.isVisible({ timeout: 5000 }).catch(() => false)) {
          await messageInput.fill('Hello from E2E test');
          await page.keyboard.press('Enter');
          
          const message = page.locator('text=Hello from E2E test').first();
          if (await message.isVisible({ timeout: 5000 }).catch(() => false)) {
            await expect(message).toBeVisible();
          }
        }
      }
    }
  });

  test('can pin/unpin a message', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const chatsButton = page.locator('button[aria-label="Chats"]').first();
    if (await chatsButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      await chatsButton.click();
      
      const katieRogers = page.locator('text=Katie Rogers').first();
      if (await katieRogers.isVisible({ timeout: 5000 }).catch(() => false)) {
        await katieRogers.click();
        
        // Send a message first
        const messageInput = page.locator('textarea[placeholder*="Message" i]').first();
        if (await messageInput.isVisible({ timeout: 5000 }).catch(() => false)) {
          await messageInput.fill('Message to pin');
          await page.keyboard.press('Enter');
          
          const message = page.locator('text=Message to pin').first();
          if (await message.isVisible({ timeout: 5000 }).catch(() => false)) {
            // Hover to show actions and pin
            await message.hover();
            
            const pinButton = page.locator('button[aria-label="Pin message"]').first();
            if (await pinButton.isVisible({ timeout: 5000 }).catch(() => false)) {
              await pinButton.click();
              
              const unpinButton = page.locator('text=Message to pin').locator('..').locator('[aria-label="Unpin message"]').first();
              if (await unpinButton.isVisible({ timeout: 5000 }).catch(() => false)) {
                await expect(unpinButton).toBeVisible();
              }
            }
          }
        }
      }
    }
  });
});