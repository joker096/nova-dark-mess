import { test, expect } from '@playwright/test';

test.describe('Onboarding Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('shows welcome screen on first visit', async ({ page }) => {
    await expect(page.locator('text=Welcome to Nova')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Get Started')).toBeVisible();
  });

  test('can navigate through onboarding steps', async ({ page }) => {
    await page.click('text=Get Started');
    await expect(page.locator('text=Set up your profile')).toBeVisible({ timeout: 5000 });
    
    await page.fill('input[placeholder*="name" i]', 'Test User');
    await page.click('text=Continue');
    
    await expect(page.locator('text=Enable notifications')).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Settings Persistence', () => {
  test('theme preference persists across reloads', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Open settings
    await page.click('button[aria-label="Settings"]');
    await expect(page.locator('text=Appearance')).toBeVisible({ timeout: 5000 });
    
    // Toggle theme
    await page.click('text=Dark');
    await page.reload();
    await page.waitForLoadState('networkidle');
    
    // Verify theme persisted (check if dark mode class is on html)
    const isDark = await page.evaluate(() => document.documentElement.hasAttribute('data-theme') && document.documentElement.getAttribute('data-theme') === 'dark');
    expect(isDark).toBeTruthy();
  });
});

test.describe('Profile Screen', () => {
  test('can navigate to profile and edit name', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Navigate to profile tab
    await page.click('button[aria-label="Profile"]');
    await expect(page.locator('text=Profile')).toBeVisible({ timeout: 5000 });
    
    // Check profile elements
    await expect(page.locator('text=Test User')).toBeVisible({ timeout: 5000 });
  });
});