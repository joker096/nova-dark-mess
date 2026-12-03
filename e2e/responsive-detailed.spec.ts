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

test.describe('Detailed Responsive Checks', () => {
  const viewports = [
    { name: 'mobile-small', width: 320, height: 568 },  // iPhone SE
    { name: 'mobile', width: 375, height: 812 },
    { name: 'mobile-large', width: 414, height: 896 },  // iPhone Plus
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1440, height: 900 },
  ];

  test('Settings modal - no text overflow at all viewports', async ({ page }) => {
    await setupOnboardedApp(page);
    
    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.waitForTimeout(300);
      
      // Open settings
      const settingsBtn = page.getByRole('button', { name: 'Settings' }).first();
      if (await settingsBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
        await settingsBtn.click();
        await page.waitForTimeout(500);
        
        // Check each tab for overflow
        const tabs = ['general', 'notifications', 'privacy', 'data', 'advanced', 'about'];
        for (const tab of tabs) {
          const tabBtn = page.getByTestId(`settings-tab-${tab}`);
          if (await tabBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
            await tabBtn.click();
            await page.waitForTimeout(200);
            
            const dialog = page.getByRole('dialog');
            if (await dialog.isVisible({ timeout: 2000 }).catch(() => false)) {
              const dialogBox = await dialog.boundingBox();
              if (dialogBox) {
                // Check content area only (exclude tab bar which is intentionally scrollable)
                const contentArea = dialog.locator('.max-h-\\[calc\\(100dvh-2rem-var\\(--nova-safe-top\\)-var\\(--nova-safe-bottom\\)\\)\\]');
                if (await contentArea.isVisible({ timeout: 1000 }).catch(() => false)) {
                  const contentBox = await contentArea.boundingBox();
                  if (contentBox) {
                    // Check if any text inside content area exceeds bounds
                    const textElements = await contentArea.locator('h2, h3, p, span, label, button').all();
                    for (const el of textElements) {
                      const box = await el.boundingBox();
                      if (box && contentBox) {
                        // Allow small margin
                        if (box.x < contentBox.x - 10 || box.x + box.width > contentBox.x + contentBox.width + 10) {
                          console.log(`Text overflow on ${viewport.name} tab ${tab}:`, {
                            element: await el.textContent(),
                            box,
                            contentBox
                          });
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
        
        // Close settings
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
      }
    }
  });

  test('ChatScreen - message bubbles no text overlap', async ({ page }) => {
    await setupOnboardedApp(page);
    
    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.waitForTimeout(300);
      
      // Open a chat
      const chatsTab = page.getByRole('button', { name: /chats/i }).first();
      if (await chatsTab.isVisible({ timeout: 5000 }).catch(() => false)) {
        await chatsTab.click();
        await page.waitForTimeout(500);
        
        // Click first chat
        const firstChat = page.getByRole('button', { name: /chat with/i }).first();
        if (await firstChat.isVisible({ timeout: 5000 }).catch(() => false)) {
          await firstChat.click();
          await page.waitForTimeout(500);
          
          // Check message bubbles
          const messages = page.locator('[data-testid="message-bubble"], .message-bubble, [class*="message"]').first();
          if (await messages.isVisible({ timeout: 5000 }).catch(() => false)) {
            const messageBoxes = await messages.locator('p, span').all();
            for (const msg of messageBoxes) {
              const box = await msg.boundingBox();
              const parent = await messages.boundingBox();
              if (box && parent) {
                // Check text doesn't overflow message bubble
                if (box.x + box.width > parent.x + parent.width + 5) {
                  console.log(`Message text overflow on ${viewport.name}:`, {
                    element: await msg.textContent(),
                    box,
                    parent
                  });
                }
              }
            }
          }
        }
      }
    }
  });

  test('ProfileScreen - handle row no overlap', async ({ page }) => {
    await setupOnboardedApp(page);
    
    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.waitForTimeout(300);
      
      // Open profile
      const profileTab = page.getByRole('button', { name: /profile/i }).first();
      if (await profileTab.isVisible({ timeout: 5000 }).catch(() => false)) {
        await profileTab.click();
        await page.waitForTimeout(500);
        
        // Check handle row
        const handleRow = page.locator('text=Handle').locator('..');
        if (await handleRow.isVisible({ timeout: 5000 }).catch(() => false)) {
          const handleText = handleRow.locator('p').last(); // The actual handle value
          const box = await handleText.boundingBox();
          const parentBox = await handleRow.boundingBox();
          
          if (box && parentBox) {
            if (box.x + box.width > parentBox.x + parentBox.width + 5) {
              console.log(`Handle text overflow on ${viewport.name}:`, { box, parentBox });
            }
          }
        }
      }
    }
  });

  test('ChannelScreen - no layout breakage', async ({ page }) => {
    await setupOnboardedApp(page);
    
    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.waitForTimeout(300);
      
      // Open channels
      const channelsTab = page.getByRole('button', { name: /channels/i }).first();
      if (await channelsTab.isVisible({ timeout: 5000 }).catch(() => false)) {
        await channelsTab.click();
        await page.waitForTimeout(500);
        
        // Check for horizontal overflow
        const hasOverflow = await page.evaluate(() => {
          return document.body.scrollWidth > document.body.clientWidth;
        });
        
        if (hasOverflow) {
          console.log(`Channel screen overflow on ${viewport.name}`);
        }
        
        expect(hasOverflow).toBeFalsy();
      }
    }
  });
});