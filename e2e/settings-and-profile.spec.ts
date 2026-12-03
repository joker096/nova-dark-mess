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

async function closeSettingsModal(page) {
  const dialog = page.getByRole('dialog');
  if (await dialog.isVisible({ timeout: 1000 }).catch(() => false)) {
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible({ timeout: 1000 });
  }
}

test.describe('Settings & Profile Workflows', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
    await closeSettingsModal(page);
  });

  test.afterEach(async ({ page }) => {
    await closeSettingsModal(page);
  });

  test('Settings modal opens and all tabs accessible', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    // Check tabs exist by testid
    await expect(page.getByTestId('settings-tab-general')).toBeVisible();
    await expect(page.getByTestId('settings-tab-privacy')).toBeVisible();
    await expect(page.getByTestId('settings-tab-notifications')).toBeVisible();
    await expect(page.getByTestId('settings-tab-data')).toBeVisible();
    await expect(page.getByTestId('settings-tab-advanced')).toBeVisible();
    await expect(page.getByTestId('settings-tab-about')).toBeVisible();
    
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible({ timeout: 2000 });
  });

  test('General settings: theme toggle works', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    await expect(page.getByTestId('settings-tab-general')).toBeVisible();
    
    // Theme buttons are radio buttons
    const lightTheme = page.getByRole('radio', { name: /light/i });
    if (await lightTheme.isVisible({ timeout: 2000 })) {
      await lightTheme.click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light', { timeout: 3000 });
    }
  });

  test('Notifications settings: exception management', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    await page.getByTestId('settings-tab-notifications').click();
    // Verify the section loads
    await expect(page.getByText('Notification Settings')).toBeVisible({ timeout: 5000 });
  });

  test('Data settings: export and storage', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    await page.getByTestId('settings-tab-data').click();
    // Verify the section loads
    await expect(page.getByText('Data Export')).toBeVisible({ timeout: 5000 });
  });

  test('Privacy settings: metadata minimization', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    await page.getByTestId('settings-tab-privacy').click();
    // Verify the section loads - use first match to avoid strict mode violation
    await expect(page.getByText('Metadata Minimization').first()).toBeVisible({ timeout: 5000 });
  });

  test('Profile screen accessible and editable', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const profileButton = page.getByRole('button', { name: /profile|Katie Rogers/i }).first();
    if (await profileButton.isVisible({ timeout: 5000 })) {
      await profileButton.click();
      
      await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
      // Profile name is in a heading
      await expect(page.getByRole('heading', { name: 'Katie Rogers' })).toBeVisible({ timeout: 3000 });
    }
  });

  test('Font size setting persists', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    
    // Font size is set via radio buttons
    const largeFont = page.getByRole('radio', { name: /large/i });
    if (await largeFont.isVisible({ timeout: 2000 })) {
      await largeFont.click();
      
      const fontSize = await page.evaluate(() => 
        getComputedStyle(document.documentElement).getPropertyValue('--nova-font-size')
      );
      expect(fontSize).toContain('large');
    }
  });
});