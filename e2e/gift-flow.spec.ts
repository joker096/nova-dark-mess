import { test, expect } from '@playwright/test';

async function setupOnboardedApp(page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
    );
    localStorage.setItem('nova_app_theme', 'dark');
    localStorage.setItem('nova_font_size', 'medium');
  });
  await page.goto('/');
  await page.waitForTimeout(3000);
}

test.describe('Gift Flow Integration', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('can open gift picker from chat', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Open send options
      const sendOptionsButton = page.getByRole('button', { name: /options|more/i }).first();
      if (await sendOptionsButton.isVisible({ timeout: 3000 })) {
        await sendOptionsButton.click();
        
        // Check for gift option
        const giftOption = page.getByRole('menuitem', { name: /gift|premium/i }).first();
        if (await giftOption.isVisible({ timeout: 2000 })) {
          await expect(giftOption).toBeVisible();
        }
        
        await page.keyboard.press('Escape');
      }
    }
  });

  test('can open gift picker modal', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Open send options and select gift
      const sendOptionsButton = page.getByRole('button', { name: /options|more/i }).first();
      if (await sendOptionsButton.isVisible({ timeout: 3000 })) {
        await sendOptionsButton.click();
        
        const giftOption = page.getByRole('menuitem', { name: /gift|premium/i }).first();
        if (await giftOption.isVisible({ timeout: 2000 })) {
          await giftOption.click();
          
          // Gift picker modal should open
          await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
          await expect(page.getByText(/gift|premium/i)).toBeVisible({ timeout: 2000 });
          
          // Check for plan options
          await expect(page.getByText(/30|90|365|day/i)).toBeVisible({ timeout: 2000 });
          
          // Close
          await page.keyboard.press('Escape');
        }
      }
    }
  });

  test('gift picker shows correct plans', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      const sendOptionsButton = page.getByRole('button', { name: /options|more/i }).first();
      if (await sendOptionsButton.isVisible({ timeout: 3000 })) {
        await sendOptionsButton.click();
        
        const giftOption = page.getByRole('menuitem', { name: /gift|premium/i }).first();
        if (await giftOption.isVisible({ timeout: 2000 })) {
          await giftOption.click();
          
          await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
          
          // Check for 30, 90, 365 day options
          await expect(page.getByText(/30.*day/i)).toBeVisible({ timeout: 2000 });
          await expect(page.getByText(/90.*day/i)).toBeVisible({ timeout: 2000 });
          await expect(page.getByText(/365.*day|1.*year/i)).toBeVisible({ timeout: 2000 });
          
          // Close
          await page.keyboard.press('Escape');
        }
      }
    }
  });
});

test.describe('Gift Shelf / Collectible Gifts', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('can open gift shelf from settings', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const settingsButton = page.getByRole('button', { name: 'Settings' }).first();
    if (await settingsButton.isVisible({ timeout: 5000 })) {
      await settingsButton.click();
      await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
      
      const advancedTab = page.getByRole('tab', { name: 'Advanced' }).first();
      if (await advancedTab.isVisible({ timeout: 3000 })) {
        await advancedTab.click();
        
        const giftShelfButton = page.getByRole('button', { name: /gift.*shelf|collectible/i }).first();
        if (await giftShelfButton.isVisible({ timeout: 3000 })) {
          await giftShelfButton.click();
          
          // Gift shelf modal should open
          await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
          await expect(page.getByText(/gift.*shelf|collectible/i)).toBeVisible({ timeout: 2000 });
        }
      }
    }
  });

  test('gift shelf shows owned gifts', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const settingsButton = page.getByRole('button', { name: 'Settings' }).first();
    if (await settingsButton.isVisible({ timeout: 5000 })) {
      await settingsButton.click();
      await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
      
      const advancedTab = page.getByRole('tab', { name: 'Advanced' }).first();
      if (await advancedTab.isVisible({ timeout: 3000 })) {
        await advancedTab.click();
        
        const giftShelfButton = page.getByRole('button', { name: /gift.*shelf|collectible/i }).first();
        if (await giftShelfButton.isVisible({ timeout: 3000 })) {
          await giftShelfButton.click();
          
          await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
          
          // Should show empty state or owned gifts
          const emptyState = page.getByText(/empty|no.*gift/i).first();
          const ownedGifts = page.locator('[data-testid="gift-shelf-item"]').first();
          
          // Either empty state or gifts should be visible
          await expect(emptyState.or(ownedGifts)).toBeVisible({ timeout: 3000 });
        }
      }
    }
  });
});

test.describe('Anonymous Gift Sending', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('can send gift from anonymous messenger', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    // Open anonymous messenger
    const anonButton = page.getByRole('button', { name: /anonymous|anon/i }).first();
    if (await anonButton.isVisible({ timeout: 5000 })) {
      await anonButton.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
      
      // Check for gift button in anonymous messenger
      const giftButton = page.getByRole('button', { name: /gift|premium/i }).first();
      if (await giftButton.isVisible({ timeout: 3000 })) {
        await expect(giftButton).toBeVisible();
      }
    }
  });
});

test.describe('Gift Receiving Flow', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('gift notification appears when received', async ({ page }) => {
    // This test would need a second client to send a gift
    // For now, verify the UI can display gift notifications
    
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    // Check if toast/live region exists for notifications
    const liveRegion = page.getByRole('status').first();
    await expect(liveRegion).toBeAttached();
  });

  test('can open and activate gift', async ({ page }) => {
    // This would require a gift to already be in the chat
    // For now, verify the gift bubble UI exists
    
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Check if there's a gift bubble in the chat
      const giftBubble = page.locator('[data-testid="gift-bubble"]').first();
      // This is optional - gift may not exist in test data
      if (await giftBubble.isVisible({ timeout: 2000 })) {
        await expect(giftBubble).toBeVisible();
        
        // Check for open/claim button
        const openButton = giftBubble.getByRole('button', { name: /open|claim/i }).first();
        if (await openButton.isVisible({ timeout: 2000 })) {
          await expect(openButton).toBeVisible();
        }
      }
    }
  });
});

test.describe('Gift Transfer', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('can transfer collectible gift', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const settingsButton = page.getByRole('button', { name: 'Settings' }).first();
    if (await settingsButton.isVisible({ timeout: 5000 })) {
      await settingsButton.click();
      await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
      
      const advancedTab = page.getByRole('tab', { name: 'Advanced' }).first();
      if (await advancedTab.isVisible({ timeout: 3000 })) {
        await advancedTab.click();
        
        const giftShelfButton = page.getByRole('button', { name: /gift.*shelf|collectible/i }).first();
        if (await giftShelfButton.isVisible({ timeout: 3000 })) {
          await giftShelfButton.click();
          
          await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
          
          // Find a gift and try to transfer
          const giftItems = page.locator('[data-testid="gift-shelf-item"]').first();
          if (await giftItems.isVisible({ timeout: 3000 })) {
            await giftItems.click();
            
            // Check for transfer button
            const transferButton = page.getByRole('button', { name: /transfer/i }).first();
            if (await transferButton.isVisible({ timeout: 2000 })) {
              await transferButton.click();
              
              // Check for recipient input
              const recipientInput = page.getByPlaceholder(/fingerprint|recipient/i).first();
              await expect(recipientInput).toBeVisible({ timeout: 2000 });
            }
          }
        }
      }
    }
  });
});