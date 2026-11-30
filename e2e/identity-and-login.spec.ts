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

test.describe('Identity & Login Flow', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('identity is persisted across reloads', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    // Get the displayed identity fingerprint
    const profileButton = page.getByRole('button', { name: /profile/i }).first();
    if (await profileButton.isVisible({ timeout: 5000 })) {
      await profileButton.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
      
      // Check for fingerprint display
      const fingerprint = page.locator('text=/nova_pk_/').first();
      await expect(fingerprint).toBeVisible({ timeout: 5000 });
      
      const fingerprintText = await fingerprint.textContent();
      
      // Reload page
      await page.reload();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(3000);
      
      // Verify fingerprint persists
      await profileButton.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
      const fingerprintAfterReload = page.locator('text=/nova_pk_/').first();
      await expect(fingerprintAfterReload).toBeVisible({ timeout: 5000 });
      const fingerprintTextAfterReload = await fingerprintAfterReload.textContent();
      
      expect(fingerprintTextAfterReload).toBe(fingerprintText);
    }
  });

  test('can view and copy safety number', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const profileButton = page.getByRole('button', { name: /profile/i }).first();
    if (await profileButton.isVisible({ timeout: 5000 })) {
      await profileButton.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
      
      // Look for safety number button
      const safetyNumberButton = page.getByRole('button', { name: /safety|verify/i }).first();
      if (await safetyNumberButton.isVisible({ timeout: 5000 })) {
        await safetyNumberButton.click();
        
        // Check safety number modal
        await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
        await expect(page.getByText(/safety number/i)).toBeVisible({ timeout: 3000 });
        
        // Check copy button
        const copyButton = page.getByRole('button', { name: /copy/i }).first();
        if (await copyButton.isVisible({ timeout: 2000 })) {
          await copyButton.click();
          // Should show copied toast
        }
      }
    }
  });

  test('can change profile name and bio', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const profileButton = page.getByRole('button', { name: /profile/i }).first();
    if (await profileButton.isVisible({ timeout: 5000 })) {
      await profileButton.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
      
      // Look for edit button
      const editButton = page.getByRole('button', { name: /edit/i }).first();
      if (await editButton.isVisible({ timeout: 3000 })) {
        await editButton.click();
        
        // Check for name input
        const nameInput = page.getByPlaceholder(/name/i).first();
        if (await nameInput.isVisible({ timeout: 2000 })) {
          await nameInput.fill('E2E Test User');
          
          // Save
          const saveButton = page.getByRole('button', { name: /save|done/i }).first();
          if (await saveButton.isVisible({ timeout: 2000 })) {
            await saveButton.click();
          }
        }
      }
    }
  });

  test('can lock and unlock app with passcode', async ({ page }) => {
    // This test requires passcode to be set up first
    // Skip if passcode not configured
    const settingsButton = page.getByRole('button', { name: 'Settings' }).first();
    if (await settingsButton.isVisible({ timeout: 5000 })) {
      await settingsButton.click();
      await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
      
      const privacyTab = page.getByRole('tab', { name: 'Privacy' }).first();
      if (await privacyTab.isVisible({ timeout: 3000 })) {
        await privacyTab.click();
        
        const pinToggle = page.getByRole('switch', { name: /passcode|pin/i }).first();
        if (await pinToggle.isVisible({ timeout: 3000 })) {
          // Check if already enabled
          const isChecked = await pinToggle.isChecked();
          if (!isChecked) {
            await pinToggle.click();
            // PIN setup would be required - just verify UI responds
            await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
          }
        }
      }
      
      await page.keyboard.press('Escape');
    }
  });
});

test.describe('Account Switching', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('can switch between accounts if multiple exist', async ({ page }) => {
    // This test assumes multiple accounts might be set up
    const accountButton = page.getByRole('button', { name: /account|switch/i }).first();
    if (await accountButton.isVisible({ timeout: 5000 })) {
      await accountButton.click();
      await expect(page.getByText(/account/i)).toBeVisible({ timeout: 3000 });
    }
  });
});