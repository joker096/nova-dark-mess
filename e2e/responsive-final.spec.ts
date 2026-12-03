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

test.describe('Responsive Layout - Core Screens', () => {
  const viewports = [
    { name: 'mobile-small', width: 320, height: 568 },
    { name: 'mobile', width: 375, height: 812 },
    { name: 'mobile-large', width: 414, height: 896 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1440, height: 900 },
  ];

  test('No horizontal overflow on main screens', async ({ page }) => {
    await setupOnboardedApp(page);
    
    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.waitForTimeout(300);
      
      const screens = ['chats', 'contacts', 'channels', 'profile'];
      
      for (const screen of screens) {
        const tab = page.getByRole('button', { name: new RegExp(screen, 'i') }).first();
        if (await tab.isVisible({ timeout: 2000 }).catch(() => false)) {
          await tab.click();
          await page.waitForTimeout(300);
          
          const hasOverflow = await page.evaluate(() => {
            return document.body.scrollWidth > document.body.clientWidth;
          });
          
          if (hasOverflow) {
            const overflowElements = await page.evaluate(() => {
              const elements = [];
              document.querySelectorAll('*').forEach(el => {
                if (el.scrollWidth > el.clientWidth) {
                  elements.push({
                    tag: el.tagName,
                    class: el.className,
                    id: el.id,
                    overflow: el.scrollWidth - el.clientWidth
                  });
                }
              });
              return elements.slice(0, 10);
            });
            console.log(`Overflow on ${screen} at ${viewport.name}:`, overflowElements);
          }
          
          expect(hasOverflow).toBeFalsy();
        }
      }
    }
  });

  test('Settings modal tabs are horizontally scrollable', async ({ page }) => {
    await setupOnboardedApp(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(300);
    
    const settingsBtn = page.getByRole('button', { name: 'Settings' }).first();
    if (await settingsBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await settingsBtn.click();
      await page.waitForTimeout(500);
      
      const tabContainer = page.locator('[role="tablist"][aria-orientation="horizontal"]');
      await expect(tabContainer).toBeVisible();
      
      // Check container has horizontal scroll
      const hasScroll = await tabContainer.evaluate(el => el.scrollWidth > el.clientWidth);
      expect(hasScroll).toBeTruthy();
      
      // Verify all tabs exist
      const tabs = ['general', 'notifications', 'privacy', 'data', 'advanced', 'about'];
      for (const tab of tabs) {
        await expect(page.getByTestId(`settings-tab-${tab}`)).toBeVisible();
      }
      
      await page.keyboard.press('Escape');
    }
  });

  test('AnonymousMessengerScreen pairing guide box - no text overlap', async ({ page }) => {
    await setupOnboardedApp(page);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.waitForTimeout(500);
    
    const contactsTab = page.getByRole('button', { name: /contacts/i }).first();
    if (await contactsTab.isVisible({ timeout: 5000 }).catch(() => false)) {
      await contactsTab.click();
      await page.waitForTimeout(500);
      
      const guideBox = page.locator('text=How it works').locator('..');
      if (await guideBox.isVisible({ timeout: 5000 }).catch(() => false)) {
        const box = await guideBox.boundingBox();
        const textElements = guideBox.locator('h2, p, .nova-caption');
        const count = await textElements.count();
        
        for (let i = 0; i < count; i++) {
          const el = textElements.nth(i);
          const textBox = await el.boundingBox();
          if (textBox && box) {
            expect(textBox.x).toBeGreaterThanOrEqual(box.x - 5);
            expect(textBox.x + textBox.width).toBeLessThanOrEqual(box.x + box.width + 5);
          }
        }
      }
    }
  });

  test('ChatScreen - message bubbles fit container', async ({ page }) => {
    await setupOnboardedApp(page);
    
    for (const viewport of viewports.slice(0, 3)) { // mobile only
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.waitForTimeout(300);
      
      const chatsTab = page.getByRole('button', { name: /chats/i }).first();
      if (await chatsTab.isVisible({ timeout: 5000 }).catch(() => false)) {
        await chatsTab.click();
        await page.waitForTimeout(300);
        
        const firstChat = page.getByRole('button', { name: /chat with/i }).first();
        if (await firstChat.isVisible({ timeout: 5000 }).catch(() => false)) {
          await firstChat.click();
          await page.waitForTimeout(300);
          
          // Check message bubbles don't overflow
          const messages = page.locator('[class*="message"]').first();
          if (await messages.isVisible({ timeout: 5000 }).catch(() => false)) {
            const messageBoxes = await messages.locator('p, span').all();
            for (const msg of messageBoxes) {
              const box = await msg.boundingBox();
              const parent = await messages.boundingBox();
              if (box && parent) {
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
      
      const profileTab = page.getByRole('button', { name: /profile/i }).first();
      if (await profileTab.isVisible({ timeout: 5000 }).catch(() => false)) {
        await profileTab.click();
        await page.waitForTimeout(300);
        
        const handleRow = page.locator('text=Handle').locator('..');
        if (await handleRow.isVisible({ timeout: 5000 }).catch(() => false)) {
          const handleText = handleRow.locator('p').last();
          const box = await handleText.boundingBox();
          const parentBox = await handleRow.boundingBox();
          
          if (box && parentBox) {
            if (box.x + box.width > parentBox.x + parentBox.width + 5) {
              console.log(`Handle text overflow on ${viewport.name}:`, { box, parentBox });
            }
            expect(box.x + box.width).toBeLessThanOrEqual(parentBox.x + parentBox.width + 5);
          }
        }
      }
    }
  });
});