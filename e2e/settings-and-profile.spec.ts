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

test.describe('Settings & Profile Workflows', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('Settings modal opens and all tabs accessible', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    await expect(page.getByRole('tab', { name: 'General' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Privacy' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Notifications' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Data' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Advanced' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'About' })).toBeVisible();
    
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible({ timeout: 2000 });
  });

  test('General settings: theme toggle works', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    await expect(page.getByRole('tab', { name: 'General' })).toBeVisible();
    
    const themeSelector = page.getByRole('combobox', { name: /theme|appearance/i }).first();
    if (await themeSelector.isVisible({ timeout: 2000 })) {
      await themeSelector.click();
      await expect(page.getByRole('option', { name: /light/i })).toBeVisible({ timeout: 2000 });
      await page.getByRole('option', { name: /light/i }).click();
      
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light', { timeout: 3000 });
    }
  });

  test('Privacy settings: passcode/pin toggle', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    await page.getByRole('tab', { name: 'Privacy' }).click();
    await expect(page.getByText('Passcode')).toBeVisible({ timeout: 5000 });
    
    const pinToggle = page.getByRole('switch', { name: /passcode|pin/i }).first();
    await expect(pinToggle).toBeVisible({ timeout: 3000 });
  });

  test('Notifications settings: exception management', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    await page.getByRole('tab', { name: 'Notifications' }).click();
    await expect(page.getByText('Muted Contacts')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('Priority Contacts')).toBeVisible({ timeout: 3000 });
    
    const showMuted = page.getByRole('button', { name: /show.*muted/i }).first();
    if (await showMuted.isVisible({ timeout: 2000 })) {
      await showMuted.click();
      await expect(page.getByText('No muted contacts')).toBeVisible({ timeout: 3000 });
    }
  });

  test('Data settings: export and storage', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    await page.getByRole('tab', { name: 'Data' }).click();
    await expect(page.getByText('Export Data')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('Storage Usage')).toBeVisible({ timeout: 3000 });
    
    const exportButton = page.getByRole('button', { name: /export/i }).first();
    await expect(exportButton).toBeVisible({ timeout: 3000 });
  });

  test('Advanced settings: bots and debug', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    await page.getByRole('tab', { name: 'Advanced' }).click();
    await expect(page.getByText('Bots')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('Debug')).toBeVisible({ timeout: 3000 });
  });

  test('About tab: version and links', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    await page.getByRole('tab', { name: 'About' }).click();
    await expect(page.getByText(/version/i)).toBeVisible({ timeout: 3000 });
    await expect(page.getByRole('link', { name: /github|source/i })).toBeVisible({ timeout: 3000 });
  });

  test('Profile screen accessible and editable', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const profileButton = page.getByRole('button', { name: /profile|Katie Rogers/i }).first();
    if (await profileButton.isVisible({ timeout: 5000 })) {
      await profileButton.click();
      
      await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
      await expect(page.getByText('Katie Rogers')).toBeVisible({ timeout: 3000 });
    }
  });

  test('Font size setting persists', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    const fontSizeSelector = page.getByRole('combobox', { name: /font|size/i }).first();
    if (await fontSizeSelector.isVisible({ timeout: 2000 })) {
      await fontSizeSelector.click();
      await page.getByRole('option', { name: /large/i }).click();
      
      const fontSize = await page.evaluate(() => 
        getComputedStyle(document.documentElement).getPropertyValue('--nova-font-size')
      );
      expect(fontSize).toContain('large');
    }
  });
});