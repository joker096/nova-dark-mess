# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: accessibility.spec.ts >> Accessibility & Keyboard Navigation >> Keyboard navigation: chat list
- Location: e2e\accessibility.spec.ts:58:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('main')
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('main') with timeout 10000ms
  - waiting for getByRole('main')

```

```yaml
- link "Skip to main content":
  - /url: "#main-content"
- link "Skip to main content":
  - /url: "#main-content"
- banner:
  - button "Back to chats":
    - img
  - button "Profile":
    - img "Katie Rogers"
  - button "Katie Rogers Last seen 2 minutes ago"
  - button "Search":
    - img
  - button "Pinned Messages":
    - img
  - button "Reactions":
    - img
  - 'button "TODO: chat.moreActions"':
    - img
- text: Today, 24 June
- img
- paragraph: First message from Katie Rogers
- paragraph: You haven't chatted with Katie Rogers before and their encryption key isn't verified. Make sure this is the right person.
- button "Got it"
- button "Verify contact"
- log "Messages":
  - text: NU
  - paragraph: Kyiv Independent Digest - summer series https://kyivindependent.com
  - list "Link previews":
    - text: kyivindependent.com
    - img
    - heading "https://kyivindependent.com" [level=4]
    - text: https://kyivindependent.com
  - button "Reply":
    - img
    - text: Reply
  - button "Edit":
    - img
    - text: Edit
  - text: 3 days ago
  - img
  - text: KR
  - 'button "TODO: a11y.playVoice"':
    - img
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - text: 0:42 0:42
  - button "Reply":
    - img
    - text: Reply
  - button "Add reaction":
    - img
  - text: Today at 18:20 NU
  - 'button "TODO: a11y.playVoice"':
    - img
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - button
  - text: 1:15 1:15
  - button "Reply":
    - img
    - text: Reply
  - button "Voice Transcription":
    - img
    - text: Voice Transcription
  - text: Yesterday at 14:10
  - img
- button "Send options":
  - img
- button "Attach":
  - img
- textbox "Type a message..."
- button "React":
  - img
- button "Tap to record":
  - img
- status
- alert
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
  16  | test.describe('Accessibility & Keyboard Navigation', () => {
  17  |   test.beforeEach(async ({ page }) => {
  18  |     await setupOnboardedApp(page);
  19  |   });
  20  | 
  21  |   test('Skip link works', async ({ page }) => {
  22  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  23  |     
  24  |     await page.keyboard.press('Tab');
  25  |     
  26  |     const skipLink = page.getByRole('link', { name: /skip to main/i }).first();
  27  |     await expect(skipLink).toBeFocused({ timeout: 3000 });
  28  |     
  29  |     await page.keyboard.press('Enter');
  30  |     
  31  |     const main = page.getByRole('main');
  32  |     await expect(main).toBeFocused({ timeout: 2000 });
  33  |   });
  34  | 
  35  |   test('Keyboard navigation: sidebar tabs', async ({ page }) => {
  36  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  37  |     
  38  |     // Tab 1: skip link, Tab 2: another sr-only link, Tab 3: first sidebar button
  39  |     await page.keyboard.press('Tab');
  40  |     await page.keyboard.press('Tab');
  41  |     await page.keyboard.press('Tab');
  42  |     
  43  |     // Use first sidebar button instead of specific name
  44  |     const sidebarButtons = page.getByRole('navigation').getByRole('button');
  45  |     const firstSidebarBtn = sidebarButtons.first();
  46  |     await expect(firstSidebarBtn).toBeFocused({ timeout: 3000 });
  47  |     
  48  |     // Tab to next button (standard keyboard nav for button groups)
  49  |     await page.keyboard.press('Tab');
  50  |     const contactsBtn = sidebarButtons.nth(1);
  51  |     await expect(contactsBtn).toBeFocused({ timeout: 2000 });
  52  |     
  53  |     // Shift+Tab to go back
  54  |     await page.keyboard.press('Shift+Tab');
  55  |     await expect(firstSidebarBtn).toBeFocused({ timeout: 2000 });
  56  |   });
  57  | 
  58  |   test('Keyboard navigation: chat list', async ({ page }) => {
  59  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  60  |     
  61  |     await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
> 62  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      |                                          ^ Error: expect(locator).toBeVisible() failed
  63  |     
  64  |     // Wait for chat screen to fully load (composer at bottom)
  65  |     await page.waitForTimeout(5000);
  66  |     
  67  |     // Focus the message input directly (composer is at bottom after many messages)
  68  |     const input = page.getByRole('textbox', { name: 'Type a message...' });
  69  |     await input.waitFor({ state: 'visible', timeout: 20000 });
  70  |     await input.click();
  71  |     await expect(input).toBeFocused({ timeout: 3000 });
  72  |     
  73  |     await input.fill('Test message');
  74  |     await page.keyboard.press('Enter');
  75  |     
  76  |     await expect(page.getByText('Test message').first()).toBeVisible({ timeout: 5000 });
  77  |   });
  78  | 
  79  |   test('Escape closes modals and dialogs', async ({ page }) => {
  80  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  81  |     
  82  |     // Test Settings modal
  83  |     await page.getByRole('button', { name: 'Settings' }).first().click();
  84  |     await expect(page.getByRole('dialog')).toBeVisible({ timeout: 10000 });
  85  |     
  86  |     await page.keyboard.press('Escape');
  87  |     await expect(page.getByRole('dialog')).not.toBeVisible({ timeout: 2000 });
  88  |   });
  89  | 
  90  |   test('Focus visible on all interactive elements', async ({ page }) => {
  91  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  92  |     
  93  |     const sidebarButtons = page.getByRole('navigation').getByRole('button');
  94  |     const count = await sidebarButtons.count();
  95  |     
  96  |     // Tab 1: skip link, Tab 2: another sr-only link, Tab 3: first sidebar button
  97  |     await page.keyboard.press('Tab');
  98  |     await page.keyboard.press('Tab');
  99  |     await page.keyboard.press('Tab');
  100 |     
  101 |     for (let i = 0; i < count; i++) {
  102 |       if (i > 0) {
  103 |         await page.keyboard.press('Tab');
  104 |       }
  105 |       const btn = sidebarButtons.nth(i);
  106 |       await expect(btn).toBeFocused({ timeout: 3000 });
  107 |       
  108 |       const focusRing = await btn.evaluate(el => 
  109 |         window.getComputedStyle(el).boxShadow
  110 |       );
  111 |       expect(focusRing).not.toBe('none');
  112 |     }
  113 |   });
  114 | 
  115 |   test('Reduced motion: animations disabled', async ({ page }) => {
  116 |     await page.addInitScript(() => {
  117 |       const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  118 |       Object.defineProperty(mediaQuery, 'matches', { value: true, writable: true });
  119 |       mediaQuery.addEventListener = () => {};
  120 |       mediaQuery.removeEventListener = () => {};
  121 |     });
  122 |     
  123 |     await setupOnboardedApp(page);
  124 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  125 |     
  126 |     await page.getByRole('button', { name: 'Settings' }).first().click();
  127 |     await expect(page.getByRole('dialog')).toBeVisible({ timeout: 1000 });
  128 |     
  129 |     const modal = page.getByRole('dialog');
  130 |     const transition = await modal.evaluate(el => 
  131 |       window.getComputedStyle(el).transitionDuration
  132 |     );
  133 |     expect(transition).toBe('0s');
  134 |   });
  135 | 
  136 |   test('High contrast: focus indicators enhanced', async ({ page }) => {
  137 |     await page.addInitScript(() => {
  138 |       const mediaQuery = window.matchMedia('(prefers-contrast: more)');
  139 |       Object.defineProperty(mediaQuery, 'matches', { value: true, writable: true });
  140 |       mediaQuery.addEventListener = () => {};
  141 |       mediaQuery.removeEventListener = () => {};
  142 |     });
  143 |     
  144 |     await setupOnboardedApp(page);
  145 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  146 |     
  147 |     // Tab 1: skip link, Tab 2: another sr-only link, Tab 3: first sidebar button
  148 |     await page.keyboard.press('Tab');
  149 |     await page.keyboard.press('Tab');
  150 |     await page.keyboard.press('Tab');
  151 |     const sidebarButtons = page.getByRole('navigation').getByRole('button');
  152 |     const btn = sidebarButtons.first();
  153 |     await expect(btn).toBeFocused({ timeout: 3000 });
  154 |     
  155 |     const boxShadow = await btn.evaluate(el => 
  156 |       window.getComputedStyle(el).boxShadow
  157 |     );
  158 |     // High contrast mode uses rgba with accent color (255, 78, 24)
  159 |     expect(boxShadow).toContain('255, 78, 24');
  160 |   });
  161 | 
  162 |   test('Screen reader: ARIA labels present', async ({ page }) => {
```