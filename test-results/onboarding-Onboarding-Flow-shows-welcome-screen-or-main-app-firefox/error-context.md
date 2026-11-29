# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: onboarding.spec.ts >> Onboarding Flow >> shows welcome screen or main app
- Location: e2e\onboarding.spec.ts:9:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  locator('body')
Expected: visible
Received: hidden
Timeout:  10000ms

Call log:
  - Expect "toBeVisible" locator('body') with timeout 10000ms
  - waiting for locator('body')
    23 × locator resolved to <body class="antialiased selection:bg-[var(--nova-accent-color)]/30 selection:text-white">…</body>
       - unexpected value "hidden"

```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Onboarding Flow', () => {
  4  |   test.beforeEach(async ({ page }) => {
  5  |     await page.goto('/');
  6  |     await page.waitForLoadState('networkidle');
  7  |   });
  8  | 
  9  |   test('shows welcome screen or main app', async ({ page }) => {
  10 |     // The app either shows onboarding or main app depending on localStorage
  11 |     // Just verify the page loads
> 12 |     await expect(page.locator('body')).toBeVisible({ timeout: 10000 });
     |                                        ^ Error: expect(locator).toBeVisible() failed
  13 |   });
  14 | 
  15 |   test('can navigate through onboarding steps if shown', async ({ page }) => {
  16 |     // Check if onboarding is shown
  17 |     const welcomeTitle = page.locator('text=Welcome to Nova');
  18 |     const isOnboardingVisible = await welcomeTitle.isVisible({ timeout: 5000 }).catch(() => false);
  19 |     
  20 |     if (isOnboardingVisible) {
  21 |       await expect(page.locator('text=Create my identity')).toBeVisible();
  22 |       await expect(page.locator('text=Restore from before')).toBeVisible();
  23 |     }
  24 |   });
  25 | });
  26 | 
  27 | test.describe('Settings Persistence', () => {
  28 |   test('theme preference persists across reloads', async ({ page }) => {
  29 |     await page.goto('/');
  30 |     await page.waitForLoadState('networkidle');
  31 |     
  32 |     // Open settings - click on the settings button in the header
  33 |     const settingsButton = page.locator('button[aria-label="Settings"]').first();
  34 |     if (await settingsButton.isVisible({ timeout: 5000 }).catch(() => false)) {
  35 |       await settingsButton.click();
  36 |       await expect(page.locator('text=Appearance')).toBeVisible({ timeout: 5000 });
  37 |       
  38 |       // Toggle theme
  39 |       const darkButton = page.locator('text=Dark').first();
  40 |       if (await darkButton.isVisible({ timeout: 5000 }).catch(() => false)) {
  41 |         await darkButton.click();
  42 |         await page.reload();
  43 |         await page.waitForLoadState('networkidle');
  44 |         
  45 |         // Verify theme persisted
  46 |         const isDark = await page.evaluate(() => document.documentElement.hasAttribute('data-theme') && document.documentElement.getAttribute('data-theme') === 'dark');
  47 |         expect(isDark).toBeTruthy();
  48 |       }
  49 |     }
  50 |   });
  51 | });
  52 | 
  53 | test.describe('Profile Screen', () => {
  54 |   test('can navigate to profile and edit name', async ({ page }) => {
  55 |     await page.goto('/');
  56 |     await page.waitForLoadState('networkidle');
  57 |     
  58 |     // Navigate to profile tab - click on profile tab in bottom nav
  59 |     const profileButton = page.locator('button[aria-label="Profile"]').first();
  60 |     if (await profileButton.isVisible({ timeout: 5000 }).catch(() => false)) {
  61 |       await profileButton.click();
  62 |       await expect(page.locator('text=Profile')).toBeVisible({ timeout: 5000 });
  63 |       
  64 |       // Check profile elements
  65 |       const testUser = page.locator('text=Test User').first();
  66 |       if (await testUser.isVisible({ timeout: 5000 }).catch(() => false)) {
  67 |         await expect(testUser).toBeVisible();
  68 |       }
  69 |     }
  70 |   });
  71 | });
```