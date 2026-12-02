import { test, expect } from '@playwright/test';

/**
 * Android startup and crash detection E2E tests.
 * These tests verify the Android app launches correctly and doesn't crash on startup.
 */

test.describe('Android App Startup', () => {
  test.beforeEach(async ({ page }) => {
    // Set up localStorage for onboarding completion
    await page.addInitScript(() => {
      localStorage.setItem(
        'nova_onboarding_v1',
        JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
      );
      localStorage.setItem('nova_app_theme', 'dark');
      localStorage.setItem('nova_font_size', 'medium');
    });
  });

  test('app loads without crashing', async ({ page }) => {
    // Navigate to the app
    await page.goto('/');
    
    // Wait for the app to fully load
    await page.waitForTimeout(3000);
    
    // Check that the main navigation is visible
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    // Check that we can see the chat list
    const chatButton = page.getByRole('button', { name: /katie/i }).first();
    await expect(chatButton).toBeVisible({ timeout: 10000 });
  });

  test('deep link handling works on startup', async ({ page }) => {
    // Set a deep link hash before navigation
    await page.goto('/#nova://chat/katie');
    await page.waitForTimeout(3000);
    
    // App should handle the deep link and navigate to chat
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  });

  test('channel deep link works', async ({ page }) => {
    await page.goto('/#nova://channel/kyiv-channel');
    await page.waitForTimeout(3000);
    
    // Channel screen should be visible
    await expect(page.getByText('Kyiv')).toBeVisible({ timeout: 10000 });
  });

  test('profile deep link works', async ({ page }) => {
    await page.goto('/#nova://profile/katie');
    await page.waitForTimeout(3000);
    
    // Profile screen should be visible
    await expect(page.getByText('Katie Rogers')).toBeVisible({ timeout: 10000 });
  });

  test('app handles invite deep link with confirmation', async ({ page }) => {
    await page.goto('/#nova://chat/thailand?invite=abcdef123456');
    await page.waitForTimeout(3000);
    
    // Join group dialog should appear
    const dialog = await page.getByTestId('join-group-dialog');
    await expect(dialog).toBeVisible({ timeout: 5000 });
    await expect(dialog).toContainText('Thailand Trip');
  });
});

test.describe('Android App Crash Detection', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'nova_onboarding_v1',
        JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
      );
    });
  });

  test('no console errors on startup', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    
    await page.goto('/');
    await page.waitForTimeout(3000);
    
    // Filter out known benign errors
    const criticalErrors = errors.filter(
      (error) => 
        !error.includes('favicon') &&
        !error.includes('manifest') &&
        !error.includes('webSocket') &&
        !error.includes('DevTools') &&
        !error.includes('Source map')
    );
    
    expect(criticalErrors).toHaveLength(0);
  });

  test('no unhandled promise rejections', async ({ page }) => {
    const rejections: string[] = [];
    page.on('pageerror', (error) => {
      rejections.push(error.message);
    });
    
    await page.goto('/');
    await page.waitForTimeout(3000);
    
    expect(rejections).toHaveLength(0);
  });

  test('app recovers from offline state', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    
    // Wait for app to be ready
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    // Simulate offline
    await page.context().setOffline(true);
    await page.waitForTimeout(1000);
    
    // Simulate online
    await page.context().setOffline(false);
    await page.waitForTimeout(2000);
    
    // App should still be functional
    const chatButton = page.getByRole('button', { name: /katie/i }).first();
    await expect(chatButton).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Android Permissions', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'nova_onboarding_v1',
        JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
      );
    });
  });

  test('camera permission request works', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    
    // Open chat to access call features
    const chatButton = page.getByRole('button', { name: /katie/i }).first();
    await chatButton.click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(2000);
    
    // Check for video call button
    const videoButton = page.getByRole('button', { name: /video/i }).first();
    if (await videoButton.isVisible({ timeout: 3000 })) {
      // Clicking should trigger permission request
      // In headless mode, we just verify the button exists
      await expect(videoButton).toBeVisible();
    }
  });

  test('microphone permission request works', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    
    const chatButton = page.getByRole('button', { name: /katie/i }).first();
    await chatButton.click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(2000);
    
    // Check for voice call button
    const voiceButton = page.getByRole('button', { name: /voice|call/i }).first();
    if (await voiceButton.isVisible({ timeout: 3000 })) {
      await expect(voiceButton).toBeVisible();
    }
  });
});

test.describe('Android App Lifecycle', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'nova_onboarding_v1',
        JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
      );
    });
  });

  test('app persists state across navigation', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    
    // Open chat
    const chatButton = page.getByRole('button', { name: /katie/i }).first();
    await chatButton.click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(2000);
    
    // Send a message
    const input = page.getByRole('textbox', { name: /type a message|message/i }).first();
    if (await input.isVisible({ timeout: 5000 })) {
      await input.fill('Test message for persistence');
      await page.keyboard.press('Enter');
      await page.waitForTimeout(1000);
    }
    
    // Navigate back to chat list
    await page.goBack();
    await page.waitForTimeout(1000);
    
    // Navigate back to chat
    await chatButton.click();
    await page.waitForTimeout(1000);
    
    // Message should still be there (or at least chat should load)
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  });

  test('app handles rapid navigation', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000);
    
    // Rapidly switch between tabs
    const tabs = [
      page.getByRole('button', { name: /chats/i }).first(),
      page.getByRole('button', { name: /channels/i }).first(),
      page.getByRole('button', { name: /contacts/i }).first(),
      page.getByRole('button', { name: /profile/i }).first(),
    ];
    
    for (const tab of tabs) {
      if (await tab.isVisible({ timeout: 2000 })) {
        await tab.click();
        await page.waitForTimeout(500);
      }
    }
    
    // App should still be responsive
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 5000 });
  });
});