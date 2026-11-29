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
    
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    
    // Use first sidebar button instead of specific name
    const sidebarButtons = page.getByRole('navigation').getByRole('button');
    const firstSidebarBtn = sidebarButtons.first();
    await expect(firstSidebarBtn).toBeFocused({ timeout: 3000 });
    
    await page.keyboard.press('ArrowRight');
    const contactsBtn = sidebarButtons.nth(1);
    await expect(contactsBtn).toBeFocused({ timeout: 2000 });
    
    await page.keyboard.press('ArrowLeft');
    await expect(firstSidebarBtn).toBeFocused({ timeout: 2000 });
  });

  test('Keyboard navigation: chat list', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
    
    await page.keyboard.press('Tab');
    const input = page.getByRole('textbox', { name: 'Type a message...' });
    await expect(input).toBeFocused({ timeout: 3000 });
    
    await input.fill('Test message');
    await page.keyboard.press('Enter');
    
    await expect(page.getByText('Test message').first()).toBeVisible({ timeout: 3000 });
  });

  test('Escape closes modals and dialogs', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible({ timeout: 2000 });
    
    await page.getByRole('button', { name: 'Channels' }).click();
    await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    
    const firstPost = page.getByText('Welcome to Real Kyiv Life!').first();
    const postContainer = firstPost.locator('..').locator('..');
    const menuButton = postContainer.getByRole('button', { name: /more|menu|⋮/i }).first();
    if (await menuButton.isVisible({ timeout: 2000 })) {
      await menuButton.click();
      await expect(page.getByRole('menu')).toBeVisible({ timeout: 2000 });
      
      await page.keyboard.press('Escape');
      await expect(page.getByRole('menu')).not.toBeVisible({ timeout: 2000 });
    }
  });

  test('Focus visible on all interactive elements', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const sidebarButtons = page.getByRole('navigation').getByRole('button');
    const count = await sidebarButtons.count();
    
    for (let i = 0; i < count; i++) {
      await page.keyboard.press('Tab');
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
    
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const sidebarButtons = page.getByRole('navigation').getByRole('button');
    const btn = sidebarButtons.first();
    await expect(btn).toBeFocused({ timeout: 3000 });
    
    const boxShadow = await btn.evaluate(el => 
      window.getComputedStyle(el).boxShadow
    );
    expect(boxShadow).toContain('rgb(255, 78, 24)');
  });

  test('Screen reader: ARIA labels present', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const sidebarButtons = page.getByRole('navigation').getByRole('button');
    const chatsBtn = sidebarButtons.first();
    await expect(chatsBtn).toHaveAttribute('aria-label', 'Chats');
    
    const settingsBtn = sidebarButtons.last();
    await expect(settingsBtn).toHaveAttribute('aria-label', 'Settings');
    
    const main = page.getByRole('main');
    await expect(main).toBeVisible();
    
    await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
    
    const sendBtn = page.getByRole('button', { name: /send/i });
    await expect(sendBtn).toHaveAttribute('aria-label', /send/i);
  });

  test('Live regions: toast notifications announced', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    await page.getByRole('button', { name: 'Channels' }).click();
    await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    
    const firstPost = page.getByText('Welcome to Real Kyiv Life!').first();
    const postContainer = firstPost.locator('..').locator('..');
    const menuButton = postContainer.getByRole('button', { name: /more|menu|⋮/i }).first();
    if (await menuButton.isVisible({ timeout: 2000 })) {
      await menuButton.click();
      await page.getByRole('menuitem', { name: /copy link/i }).click();
      
      await expect(page.getByRole('status')).toBeVisible({ timeout: 3000 });
      await expect(page.getByText(/link copied/i)).toBeVisible({ timeout: 3000 });
    }
  });
});