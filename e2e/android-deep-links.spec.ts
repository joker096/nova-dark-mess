import { test, expect } from '@playwright/test';

/**
 * Android deep link handling tests.
 * These tests verify that the app correctly handles various deep link formats
 * including universal links, custom scheme links, and invite links.
 */

test.describe('Android Deep Links', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'nova_onboarding_v1',
        JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
      );
      localStorage.setItem('nova_app_theme', 'dark');
      localStorage.setItem('nova_font_size', 'medium');
    });
  });

  test('handles custom scheme chat link', async ({ page }) => {
    await page.goto('/#nova://chat/katie');
    await page.waitForTimeout(2000);
    
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/katie/i)).toBeVisible({ timeout: 5000 });
  });

  test('handles custom scheme channel link', async ({ page }) => {
    await page.goto('/#nova://channel/kyiv-channel');
    await page.waitForTimeout(2000);
    
    await expect(page.getByText('Kyiv')).toBeVisible({ timeout: 10000 });
  });

  test('handles custom scheme profile link', async ({ page }) => {
    await page.goto('/#nova://profile/katie');
    await page.waitForTimeout(2000);
    
    await expect(page.getByText('Katie Rogers')).toBeVisible({ timeout: 10000 });
  });

  test('handles universal link for chat', async ({ page }) => {
    await page.goto('/#https://nova.app/chat/katie');
    await page.waitForTimeout(2000);
    
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  });

  test('handles universal link for profile', async ({ page }) => {
    await page.goto('/#https://nova.app/profile/katie');
    await page.waitForTimeout(2000);
    
    await expect(page.getByText('Katie Rogers')).toBeVisible({ timeout: 10000 });
  });

  test('handles invite link with confirmation dialog', async ({ page }) => {
    await page.goto('/#nova://chat/thailand?invite=abcdef123456');
    await page.waitForTimeout(2000);
    
    const dialog = page.getByTestId('join-group-dialog');
    await expect(dialog).toBeVisible({ timeout: 5000 });
    await expect(dialog).toContainText('Thailand Trip');
    
    // Accept invite
    await page.getByRole('button', { name: /chat\.joinAccept/i }).click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  });

  test('handles invite link decline', async ({ page }) => {
    await page.goto('/#nova://chat/thailand?invite=abcdef123456');
    await page.waitForTimeout(2000);
    
    const dialog = page.getByTestId('join-group-dialog');
    await expect(dialog).toBeVisible({ timeout: 5000 });
    
    // Decline invite
    await page.getByRole('button', { name: /chat\.joinDecline/i }).click();
    await expect(dialog).not.toBeVisible({ timeout: 3000 });
  });

  test('handles bot deep link', async ({ page }) => {
    await page.goto('/#nova://bot/echo_bot');
    await page.waitForTimeout(2000);
    
    // Should open settings with bot install prompt
    await expect(page.getByTestId('settings-modal')).toBeVisible({ timeout: 10000 });
  });

  test('handles site handoff link', async ({ page }) => {
    await page.goto('/#nova://site-handoff/test-token');
    await page.waitForTimeout(2000);
    
    // Should navigate to sites screen
    await expect(page.getByText(/site|handoff/i)).toBeVisible({ timeout: 10000 });
  });

  test('handles referral link', async ({ page }) => {
    await page.goto('/#nova://referral/REF123');
    await page.waitForTimeout(1000);
    
    // Should store referral code in localStorage
    const referrerCode = await page.evaluate(() => localStorage.getItem('nova_referrer_code'));
    expect(referrerCode).toBe('REF123');
  });

  test('ignores unknown channel deep link', async ({ page }) => {
    await page.goto('/#nova://channel/does-not-exist');
    await page.waitForTimeout(2000);
    
    // Should not navigate to channel screen
    await expect(page.getByTestId('channel-screen')).not.toBeVisible({ timeout: 3000 });
  });

  test('handles contact invite link', async ({ page }) => {
    await page.goto('/#nova://contact-invite/abc123');
    await page.waitForTimeout(2000);
    
    // Should navigate to anonymous/contact screen
    await expect(page.getByTestId('anonymous-screen')).toBeVisible({ timeout: 10000 });
  });

  test('deep link survives page reload', async ({ page }) => {
    await page.goto('/#nova://chat/katie');
    await page.waitForTimeout(2000);
    
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    
    // Reload page
    await page.reload();
    await page.waitForTimeout(2000);
    
    // Should still be on chat screen
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  });

  test('multiple deep links in sequence', async ({ page }) => {
    // First deep link
    await page.goto('/#nova://chat/katie');
    await page.waitForTimeout(1000);
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    
    // Second deep link via hash change
    await page.evaluate(() => {
      window.location.hash = '#nova://channel/kyiv-channel';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    await page.waitForTimeout(1000);
    
    await expect(page.getByText('Kyiv')).toBeVisible({ timeout: 10000 });
  });
});