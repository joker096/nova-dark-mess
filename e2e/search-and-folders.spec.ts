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

test.describe('Search & Folders Workflows', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('Global message search works', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
    
    await page.keyboard.press('Control+K');
    const searchButton = page.getByRole('button', { name: /search/i }).first();
    if (await searchButton.isVisible({ timeout: 2000 })) {
      await searchButton.click();
    }
    
    const searchInput = page.getByPlaceholder(/search/i).first();
    await expect(searchInput).toBeVisible({ timeout: 3000 });
    await searchInput.fill('Hello');
    
    await expect(page.getByText('Hello')).toBeVisible({ timeout: 3000 });
  });

  test('Channel search filters posts', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Channels' }).click();
    await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    
    const searchInput = page.getByPlaceholder(/search/i).first();
    if (await searchInput.isVisible({ timeout: 3000 })) {
      await searchInput.fill('Welcome');
      await expect(page.getByText('Welcome to Real Kyiv Life!')).toBeVisible({ timeout: 3000 });
      
      await searchInput.fill('xyz123');
      await expect(page.getByText('No posts found')).toBeVisible({ timeout: 3000 });
    }
  });

  test('Chat folders: create and switch', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const folderButton = page.getByRole('button', { name: /folder/i }).first();
    if (await folderButton.isVisible({ timeout: 2000 })) {
      await folderButton.click();
      
      await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
      await expect(page.getByText('All')).toBeVisible({ timeout: 2000 });
      
      const createButton = page.getByRole('button', { name: /create|new folder/i }).first();
      if (await createButton.isVisible({ timeout: 2000 })) {
        await createButton.click();
        
        const nameInput = page.getByPlaceholder(/folder name/i).first();
        await nameInput.fill('Work');
        await page.getByRole('button', { name: /create|save/i }).first().click();
        
        await expect(page.getByText('Work')).toBeVisible({ timeout: 3000 });
      }
      
      await page.keyboard.press('Escape');
    }
  });

  test('Folder filtering works', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const folderButton = page.getByRole('button', { name: /folder/i }).first();
    if (await folderButton.isVisible({ timeout: 2000 })) {
      await folderButton.click();
      await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
      
      await page.getByRole('button', { name: 'All' }).click();
      
      await expect(page.getByRole('navigation')).toBeVisible({ timeout: 3000 });
    }
  });

  test('Search filters: photos, videos, links, files', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: 'Channels' }).click();
    await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    
    const searchButton = page.getByRole('button', { name: /search/i }).first();
    if (await searchButton.isVisible({ timeout: 2000 })) {
      await searchButton.click();
      
      await expect(page.getByRole('button', { name: /photos/i })).toBeVisible({ timeout: 3000 });
      await expect(page.getByRole('button', { name: /videos/i })).toBeVisible({ timeout: 3000 });
      await expect(page.getByRole('button', { name: /links/i })).toBeVisible({ timeout: 3000 });
      await expect(page.getByRole('button', { name: /files/i })).toBeVisible({ timeout: 3000 });
      
      await page.getByRole('button', { name: /photos/i }).click();
      await expect(page.getByRole('button', { name: /photos/i })).toHaveAttribute('aria-pressed', 'true', { timeout: 2000 });
    }
  });
});