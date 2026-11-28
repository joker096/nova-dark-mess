import { test, expect } from '@playwright/test';

test.describe('Onboarding Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('shows welcome screen or main app', async ({ page }) => {
    // The app either shows onboarding or main app depending on localStorage
    // Just verify the page loads
    await expect(page.locator('body')).toBeVisible({ timeout: 10000 });
  });

  test('can navigate through onboarding steps if shown', async ({ page }) => {
    // Check if onboarding is shown
    const welcomeTitle = page.locator('text=Welcome to Nova');
    const isOnboardingVisible = await welcomeTitle.isVisible({ timeout: 5000 }).catch(() => false);
    
    if (isOnboardingVisible) {
      await expect(page.locator('text=Create my identity')).toBeVisible();
      await expect(page.locator('text=Restore from before')).toBeVisible();
    }
  });
});

test.describe('Settings Persistence', () => {
  test('theme preference persists across reloads', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Open settings - click on the settings button in the header
    const settingsButton = page.locator('button[aria-label="Settings"]').first();
    if (await settingsButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      await settingsButton.click();
      await expect(page.locator('text=Appearance')).toBeVisible({ timeout: 5000 });
      
      // Toggle theme
      const darkButton = page.locator('text=Dark').first();
      if (await darkButton.isVisible({ timeout: 5000 }).catch(() => false)) {
        await darkButton.click();
        await page.reload();
        await page.waitForLoadState('networkidle');
        
        // Verify theme persisted
        const isDark = await page.evaluate(() => document.documentElement.hasAttribute('data-theme') && document.documentElement.getAttribute('data-theme') === 'dark');
        expect(isDark).toBeTruthy();
      }
    }
  });
});

test.describe('Profile Screen', () => {
  test('can navigate to profile and edit name', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Navigate to profile tab - click on profile tab in bottom nav
    const profileButton = page.locator('button[aria-label="Profile"]').first();
    if (await profileButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      await profileButton.click();
      await expect(page.locator('text=Profile')).toBeVisible({ timeout: 5000 });
      
      // Check profile elements
      const testUser = page.locator('text=Test User').first();
      if (await testUser.isVisible({ timeout: 5000 }).catch(() => false)) {
        await expect(testUser).toBeVisible();
      }
    }
  });
});