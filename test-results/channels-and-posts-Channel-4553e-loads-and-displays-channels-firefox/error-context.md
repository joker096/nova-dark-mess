# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: channels-and-posts.spec.ts >> Channel Workflows >> Channel list loads and displays channels
- Location: e2e\channels-and-posts.spec.ts:21:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('navigation')
Expected: visible
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('navigation') with timeout 30000ms
  - waiting for getByRole('navigation')
  - Test timeout of 30000ms exceeded.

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
  16  | test.describe('Channel Workflows', () => {
  17  |   test.beforeEach(async ({ page }) => {
  18  |     await setupOnboardedApp(page);
  19  |   });
  20  | 
  21  |   test('Channel list loads and displays channels', async ({ page }) => {
> 22  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
      |                                                ^ Error: expect(locator).toBeVisible() failed
  23  |     
  24  |     await page.getByRole('button', { name: 'Channels' }).click();
  25  |     
  26  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
  27  |     await expect(page.getByText('Kiev Tech News').first()).toBeVisible({ timeout: 5000 });
  28  |   });
  29  | 
  30  |   test('Open channel and view posts', async ({ page }) => {
  31  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  32  |     
  33  |     await page.getByRole('button', { name: 'Channels' }).click();
  34  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
  35  |     
  36  |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
  37  |     
  38  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  39  |     
  40  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 5000 });
  41  |     
  42  |     await expect(page.getByText('Welcome to Real Kyiv Life!')).toBeVisible({ timeout: 5000 });
  43  |   });
  44  | 
  45  |   test('Channel post reactions work', async ({ page }) => {
  46  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  47  |     await page.getByRole('button', { name: 'Channels' }).click();
  48  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
  49  |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
  50  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  51  |     
  52  |     const firstPost = page.getByText('Welcome to Real Kyiv Life!').first();
  53  |     const postContainer = firstPost.locator('..').locator('..');
  54  |     
  55  |     const reactionButton = postContainer.getByRole('button', { name: /👍|like|heart/i }).first();
  56  |     if (await reactionButton.isVisible({ timeout: 2000 })) {
  57  |       await reactionButton.click();
  58  |       await expect(page.getByText('1').first()).toBeVisible({ timeout: 3000 });
  59  |     }
  60  |   });
  61  | 
  62  |   test('Channel comments open and close', async ({ page }) => {
  63  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  64  |     await page.getByRole('button', { name: 'Channels' }).click();
  65  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
  66  |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
  67  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  68  |     
  69  |     const firstPost = page.getByText('Welcome to Real Kyiv Life!').first();
  70  |     const postContainer = firstPost.locator('..').locator('..');
  71  |     const commentsButton = postContainer.getByRole('button', { name: /comment|💬/i }).first();
  72  |     
  73  |     if (await commentsButton.isVisible({ timeout: 2000 })) {
  74  |       await commentsButton.click();
  75  |       
  76  |       await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
  77  |       
  78  |       await page.keyboard.press('Escape');
  79  |       await expect(page.getByRole('dialog')).not.toBeVisible({ timeout: 2000 });
  80  |     }
  81  |   });
  82  | 
  83  |   test('Channel post menu actions accessible', async ({ page }) => {
  84  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  85  |     await page.getByRole('button', { name: 'Channels' }).click();
  86  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
  87  |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
  88  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  89  |     
  90  |     const firstPost = page.getByText('Welcome to Real Kyiv Life!').first();
  91  |     const postContainer = firstPost.locator('..').locator('..');
  92  |     const menuButton = postContainer.getByRole('button', { name: /more|menu|⋮/i }).first();
  93  |     
  94  |     if (await menuButton.isVisible({ timeout: 2000 })) {
  95  |       await menuButton.click();
  96  |       
  97  |       await expect(page.getByRole('menuitem', { name: /copy|share|save|report/i })).toBeVisible({ timeout: 3000 });
  98  |       
  99  |       await page.keyboard.press('Escape');
  100 |     }
  101 |   });
  102 | });
```