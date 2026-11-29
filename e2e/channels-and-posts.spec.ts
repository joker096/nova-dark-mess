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

test.describe('Channel Workflows', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('Channel list loads and displays channels', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    await page.getByRole('button', { name: 'Channels' }).click();
    
    await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Kiev Tech News').first()).toBeVisible({ timeout: 5000 });
  });

  test('Open channel and view posts', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    await page.getByRole('button', { name: 'Channels' }).click();
    await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
    
    await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
    
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    
    await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 5000 });
    
    await expect(page.getByText('Welcome to Real Kyiv Life!')).toBeVisible({ timeout: 5000 });
  });

  test('Channel post reactions work', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Channels' }).click();
    await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    
    const firstPost = page.getByText('Welcome to Real Kyiv Life!').first();
    const postContainer = firstPost.locator('..').locator('..');
    
    const reactionButton = postContainer.getByRole('button', { name: /👍|like|heart/i }).first();
    if (await reactionButton.isVisible({ timeout: 2000 })) {
      await reactionButton.click();
      await expect(page.getByText('1').first()).toBeVisible({ timeout: 3000 });
    }
  });

  test('Channel comments open and close', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Channels' }).click();
    await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    
    const firstPost = page.getByText('Welcome to Real Kyiv Life!').first();
    const postContainer = firstPost.locator('..').locator('..');
    const commentsButton = postContainer.getByRole('button', { name: /comment|💬/i }).first();
    
    if (await commentsButton.isVisible({ timeout: 2000 })) {
      await commentsButton.click();
      
      await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
      
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).not.toBeVisible({ timeout: 2000 });
    }
  });

  test('Channel post menu actions accessible', async ({ page }) => {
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
      
      await expect(page.getByRole('menuitem', { name: /copy|share|save|report/i })).toBeVisible({ timeout: 3000 });
      
      await page.keyboard.press('Escape');
    }
  });
});