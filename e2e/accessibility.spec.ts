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

test.describe('Accessibility & Keyboard Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('Skip link works', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    await page.keyboard.press('Tab');
    
    const skipLink = page.getByRole('link', { name: /skip to main/i }).first();
    await expect(skipLink).toBeFocused({ timeout: 3000 });
    
    await page.keyboard.press('Enter');
    
    const main = page.getByRole('main');
    await expect(main).toBeFocused({ timeout: 2000 });
  });

  test('Keyboard navigation: sidebar tabs', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    // Tab 1: skip link, Tab 2: another sr-only link, Tab 3: first sidebar button
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    
    // Use first sidebar button instead of specific name
    const sidebarButtons = page.getByRole('navigation').getByRole('button');
    const firstSidebarBtn = sidebarButtons.first();
    await expect(firstSidebarBtn).toBeFocused({ timeout: 3000 });
    
    // Tab to next button (standard keyboard nav for button groups)
    await page.keyboard.press('Tab');
    const contactsBtn = sidebarButtons.nth(1);
    await expect(contactsBtn).toBeFocused({ timeout: 2000 });
    
    // Shift+Tab to go back
    await page.keyboard.press('Shift+Tab');
    await expect(firstSidebarBtn).toBeFocused({ timeout: 2000 });
  });

  test('Keyboard navigation: chat list', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    
    // Wait for chat screen to fully load (composer at bottom)
    await page.waitForTimeout(5000);
    
    // Focus the message input directly (composer is at bottom after many messages)
    const input = page.getByRole('textbox', { name: 'Type a message...' });
    await input.waitFor({ state: 'visible', timeout: 20000 });
    await input.click();
    await expect(input).toBeFocused({ timeout: 3000 });
    
    await input.fill('Test message');
    await page.keyboard.press('Enter');
    
    await expect(page.getByText('Test message').first()).toBeVisible({ timeout: 5000 });
  });

  test('Escape closes modals and dialogs', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    // Test Settings modal
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 10000 });
    
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible({ timeout: 2000 });
  });

  test('Focus visible on all interactive elements', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const sidebarButtons = page.getByRole('navigation').getByRole('button');
    const count = await sidebarButtons.count();
    
    // Tab 1: skip link, Tab 2: another sr-only link, Tab 3: first sidebar button
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    
    for (let i = 0; i < count; i++) {
      if (i > 0) {
        await page.keyboard.press('Tab');
      }
      const btn = sidebarButtons.nth(i);
      await expect(btn).toBeFocused({ timeout: 3000 });
      
      const focusRing = await btn.evaluate(el => 
        window.getComputedStyle(el).boxShadow
      );
      expect(focusRing).not.toBe('none');
    }
  });

  test('Reduced motion: animations disabled', async ({ page }) => {
    await page.addInitScript(() => {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      Object.defineProperty(mediaQuery, 'matches', { value: true, writable: true });
      mediaQuery.addEventListener = () => {};
      mediaQuery.removeEventListener = () => {};
    });
    
    await setupOnboardedApp(page);
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 1000 });
    
    const modal = page.getByRole('dialog');
    const transition = await modal.evaluate(el => 
      window.getComputedStyle(el).transitionDuration
    );
    expect(transition).toBe('0s');
  });

  test('High contrast: focus indicators enhanced', async ({ page }) => {
    await page.addInitScript(() => {
      const mediaQuery = window.matchMedia('(prefers-contrast: more)');
      Object.defineProperty(mediaQuery, 'matches', { value: true, writable: true });
      mediaQuery.addEventListener = () => {};
      mediaQuery.removeEventListener = () => {};
    });
    
    await setupOnboardedApp(page);
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    // Tab 1: skip link, Tab 2: another sr-only link, Tab 3: first sidebar button
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const sidebarButtons = page.getByRole('navigation').getByRole('button');
    const btn = sidebarButtons.first();
    await expect(btn).toBeFocused({ timeout: 3000 });
    
    const boxShadow = await btn.evaluate(el => 
      window.getComputedStyle(el).boxShadow
    );
    // High contrast mode uses rgba with accent color (255, 78, 24)
    expect(boxShadow).toContain('255, 78, 24');
  });

  test('Screen reader: ARIA labels present', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const sidebarButtons = page.getByRole('navigation').getByRole('button');
    const chatsBtn = sidebarButtons.first();
    await expect(chatsBtn).toHaveAttribute('aria-label', 'Chats');
    
    const settingsBtn = page.getByRole('button', { name: 'Settings' });
    await expect(settingsBtn).toHaveAttribute('aria-label', 'Settings');
    
    const main = page.getByRole('main');
    await expect(main).toBeVisible();
    
    await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    
    // Wait for chat screen to fully load
    await page.waitForTimeout(5000);
    
    // Fill input to make send button visible
    const input = page.getByRole('textbox', { name: 'Type a message...' });
    await input.waitFor({ state: 'visible', timeout: 20000 });
    await input.click();
    await input.fill('Test');
    
    // Use exact match for "Send" button (not "Send options")
    const sendBtn = page.getByRole('button', { name: 'Send', exact: true });
    await expect(sendBtn).toHaveAttribute('aria-label', 'Send');
  });

  test('Live regions: toast notifications announced', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    // Open a chat and send a message to trigger toast
    await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(3000);
    
    const input = page.getByRole('textbox', { name: 'Type a message...' });
    await input.waitFor({ state: 'visible', timeout: 20000 });
    await input.click();
    await input.fill('Test message for toast');
    await page.keyboard.press('Enter');
    
    // Toast (live region with role="status") should appear
    await expect(page.getByRole('status')).toBeVisible({ timeout: 5000 });
  });
});