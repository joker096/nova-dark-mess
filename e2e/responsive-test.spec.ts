import { test, expect } from '@playwright/test';

test.describe('Responsive Layout Tests', () => {
  const viewports = [
    { name: 'mobile', width: 375, height: 812 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1440, height: 900 },
  ];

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

  for (const viewport of viewports) {
    test(`AnonymousMessengerScreen - ${viewport.name} (${viewport.width}x${viewport.height})`, async ({ page }) => {
      await setupOnboardedApp(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.waitForTimeout(1000);

      // Navigate to Anonymous/Contacts screen
      const contactsTab = page.getByRole('button', { name: /contacts/i }).first();
      if (await contactsTab.isVisible({ timeout: 5000 }).catch(() => false)) {
        await contactsTab.click();
        await page.waitForTimeout(1000);
      }

      // Check for horizontal overflow on body
      const hasHorizontalOverflow = await page.evaluate(() => {
        return document.body.scrollWidth > document.body.clientWidth;
      });
      
      if (hasHorizontalOverflow) {
        const overflowElements = await page.evaluate(() => {
          const elements = [];
          document.querySelectorAll('*').forEach(el => {
            if (el.scrollWidth > el.clientWidth) {
              elements.push({
                tag: el.tagName,
                class: el.className,
                id: el.id,
                scrollWidth: el.scrollWidth,
                clientWidth: el.clientWidth,
                overflow: el.scrollWidth - el.clientWidth
              });
            }
          });
          return elements;
        });
        console.log(`Horizontal overflow elements on ${viewport.name}:`, overflowElements);
      }
      
      expect(hasHorizontalOverflow).toBeFalsy();
    });
  }

  test('AnonymousMessengerScreen - pairing guide box no text overlap', async ({ page }) => {
    await setupOnboardedApp(page);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(1000);

    // Navigate to Anonymous/Contacts screen
    const contactsTab = page.getByRole('button', { name: /contacts/i }).first();
    if (await contactsTab.isVisible({ timeout: 5000 }).catch(() => false)) {
      await contactsTab.click();
      await page.waitForTimeout(1000);
    }

    // Check the pairing guide box
    const guideBox = page.locator('text=How it works').locator('..');
    if (await guideBox.isVisible({ timeout: 5000 }).catch(() => false)) {
      // Check text doesn't overlap
      const textElements = guideBox.locator('h2, p, .nova-caption');
      const count = await textElements.count();
      
      for (let i = 0; i < count; i++) {
        const el = textElements.nth(i);
        const box = await el.boundingBox();
        if (box) {
          // Verify text is within container
          const parentBox = await guideBox.boundingBox();
          if (parentBox) {
            expect(box.x).toBeGreaterThanOrEqual(parentBox.x - 5);
            expect(box.x + box.width).toBeLessThanOrEqual(parentBox.x + parentBox.width + 5);
          }
        }
      }
    }
  });

  test('Main app layout - no horizontal overflow on all screens', async ({ page }) => {
    await setupOnboardedApp(page);
    
    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.waitForTimeout(500);
      
      // Check main screens
      const screens = ['chats', 'contacts', 'profile', 'channels'];
      
      for (const screen of screens) {
        const tab = page.getByRole('button', { name: new RegExp(screen, 'i') }).first();
        if (await tab.isVisible({ timeout: 2000 }).catch(() => false)) {
          await tab.click();
          await page.waitForTimeout(500);
          
          const hasOverflow = await page.evaluate(() => {
            return document.body.scrollWidth > document.body.clientWidth;
          });
          
          if (hasOverflow) {
            console.log(`Overflow on ${screen} at ${viewport.name} (${viewport.width}x${viewport.height})`);
          }
          
          expect(hasOverflow).toBeFalsy();
        }
      }
    }
  });
});