# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: search-and-folders.spec.ts >> Search & Folders Workflows >> Search filters: photos, videos, links, files
- Location: e2e\search-and-folders.spec.ts:96:3

# Error details

```
Error: locator.click: Target crashed 
Call log:
  - waiting for getByRole('button', { name: /Real Kyiv Life/i }).first()
    - locator resolved to <div tabindex="0" role="button" data-testid="chat-item-kyiv-channel" aria-label="Chat with Real Kyiv Life" class="group relative border rounded-xl p-2 transition-all duration-150 cursor-pointer flex items-center gap-2 shadow-sm nova-chat-item-density-comfortable   bg-[var(--nova-surface-raised)]/90 hover:bg-[var(--nova-surface-high)] active:bg-[var(--nova-surface-high)] border-[var(--nova-border-color)]">…</div>
  - attempting click action
    - waiting for element to be visible, enabled and stable
    - element is visible, enabled and stable
    - scrolling into view if needed
    - done scrolling
    - <div class="shrink-0 border-t border-[var(--nova-border-color)] p-2.5">…</div> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
  - retrying click action
    - waiting for element to be visible, enabled and stable
    - element is visible, enabled and stable
    - scrolling into view if needed
    - done scrolling
    - <button type="button" class="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/5 py-2 text-xs font-semibold text-[var(--nova-accent-color)] transition hover:bg-[var(--nova-accent-color)]/10 active:scale-[0.99]">…</button> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
  - retrying click action
    - waiting 20ms
    2 × waiting for element to be visible, enabled and stable
      - element is visible, enabled and stable
      - scrolling into view if needed
      - done scrolling
      - <div class="shrink-0 border-t border-[var(--nova-border-color)] p-2.5">…</div> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
    - retrying click action
      - waiting 100ms
    6 × waiting for element to be visible, enabled and stable
      - element is visible, enabled and stable
      - scrolling into view if needed
      - done scrolling
      - <div class="shrink-0 border-t border-[var(--nova-border-color)] p-2.5">…</div> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
    - retrying click action
      - waiting 500ms
      - waiting for element to be visible, enabled and stable
      - element is visible, enabled and stable
      - scrolling into view if needed
      - done scrolling
      - <button type="button" class="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/5 py-2 text-xs font-semibold text-[var(--nova-accent-color)] transition hover:bg-[var(--nova-accent-color)]/10 active:scale-[0.99]">…</button> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
    - retrying click action
      - waiting 500ms
      - waiting for element to be visible, enabled and stable
      - element is visible, enabled and stable
      - scrolling into view if needed
      - done scrolling
      - <div class="shrink-0 border-t border-[var(--nova-border-color)] p-2.5">…</div> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
    - retrying click action
      - waiting 500ms
      - waiting for element to be visible, enabled and stable
      - element is visible, enabled and stable
      - scrolling into view if needed
      - done scrolling
      - <div class="shrink-0 border-t border-[var(--nova-border-color)] p-2.5">…</div> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
    - retrying click action
      - waiting 500ms
    - waiting for element to be visible, enabled and stable

```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | 
  3   | async function setupOnboardedApp(page) {
  4   |   await page.addInitScript(() => {
  5   |     localStorage.setItem(
  6   |       'nova_onboarding_v1',
  7   |       JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
  8   |     );
  9   |     localStorage.setItem('nova_app_theme', 'dark');
  10  |     localStorage.setItem('nova_font_size', 'medium');
  11  |   });
  12  |   await page.goto('/');
  13  |   await page.waitForTimeout(3000);
  14  | }
  15  | 
  16  | test.describe('Search & Folders Workflows', () => {
  17  |   test.beforeEach(async ({ page }) => {
  18  |     await setupOnboardedApp(page);
  19  |   });
  20  | 
  21  |   test('Global message search works', async ({ page }) => {
  22  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  23  |     
  24  |     await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
  25  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
  26  |     
  27  |     await page.keyboard.press('Control+K');
  28  |     const searchButton = page.getByRole('button', { name: /search/i }).first();
  29  |     if (await searchButton.isVisible({ timeout: 2000 })) {
  30  |       await searchButton.click();
  31  |     }
  32  |     
  33  |     const searchInput = page.getByPlaceholder(/search/i).first();
  34  |     await expect(searchInput).toBeVisible({ timeout: 3000 });
  35  |     await searchInput.fill('Hello');
  36  |     
  37  |     await expect(page.getByText('Hello')).toBeVisible({ timeout: 3000 });
  38  |   });
  39  | 
  40  |   test('Channel search filters posts', async ({ page }) => {
  41  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  42  |     await page.getByRole('button', { name: 'Channels' }).click();
  43  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
  44  |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
  45  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  46  |     
  47  |     const searchInput = page.getByPlaceholder(/search/i).first();
  48  |     if (await searchInput.isVisible({ timeout: 3000 })) {
  49  |       await searchInput.fill('Welcome');
  50  |       await expect(page.getByText('Welcome to Real Kyiv Life!')).toBeVisible({ timeout: 3000 });
  51  |       
  52  |       await searchInput.fill('xyz123');
  53  |       await expect(page.getByText('No posts found')).toBeVisible({ timeout: 3000 });
  54  |     }
  55  |   });
  56  | 
  57  |   test('Chat folders: create and switch', async ({ page }) => {
  58  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  59  |     
  60  |     const folderButton = page.getByRole('button', { name: /folder/i }).first();
  61  |     if (await folderButton.isVisible({ timeout: 2000 })) {
  62  |       await folderButton.click();
  63  |       
  64  |       await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
  65  |       await expect(page.getByText('All')).toBeVisible({ timeout: 2000 });
  66  |       
  67  |       const createButton = page.getByRole('button', { name: /create|new folder/i }).first();
  68  |       if (await createButton.isVisible({ timeout: 2000 })) {
  69  |         await createButton.click();
  70  |         
  71  |         const nameInput = page.getByPlaceholder(/folder name/i).first();
  72  |         await nameInput.fill('Work');
  73  |         await page.getByRole('button', { name: /create|save/i }).first().click();
  74  |         
  75  |         await expect(page.getByText('Work')).toBeVisible({ timeout: 3000 });
  76  |       }
  77  |       
  78  |       await page.keyboard.press('Escape');
  79  |     }
  80  |   });
  81  | 
  82  |   test('Folder filtering works', async ({ page }) => {
  83  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  84  |     
  85  |     const folderButton = page.getByRole('button', { name: /folder/i }).first();
  86  |     if (await folderButton.isVisible({ timeout: 2000 })) {
  87  |       await folderButton.click();
  88  |       await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
  89  |       
  90  |       await page.getByRole('button', { name: 'All' }).click();
  91  |       
  92  |       await expect(page.getByRole('navigation')).toBeVisible({ timeout: 3000 });
  93  |     }
  94  |   });
  95  | 
  96  |   test('Search filters: photos, videos, links, files', async ({ page }) => {
  97  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  98  |     await page.getByRole('button', { name: 'Channels' }).click();
  99  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
> 100 |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
      |                                                                         ^ Error: locator.click: Target crashed 
  101 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  102 |     
  103 |     const searchButton = page.getByRole('button', { name: /search/i }).first();
  104 |     if (await searchButton.isVisible({ timeout: 2000 })) {
  105 |       await searchButton.click();
  106 |       
  107 |       await expect(page.getByRole('button', { name: /photos/i })).toBeVisible({ timeout: 3000 });
  108 |       await expect(page.getByRole('button', { name: /videos/i })).toBeVisible({ timeout: 3000 });
  109 |       await expect(page.getByRole('button', { name: /links/i })).toBeVisible({ timeout: 3000 });
  110 |       await expect(page.getByRole('button', { name: /files/i })).toBeVisible({ timeout: 3000 });
  111 |       
  112 |       await page.getByRole('button', { name: /photos/i }).click();
  113 |       await expect(page.getByRole('button', { name: /photos/i })).toHaveAttribute('aria-pressed', 'true', { timeout: 2000 });
  114 |     }
  115 |   });
  116 | });
```