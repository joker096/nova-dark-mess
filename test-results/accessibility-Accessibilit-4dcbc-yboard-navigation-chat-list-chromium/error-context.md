# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: accessibility.spec.ts >> Accessibility & Keyboard Navigation >> Keyboard navigation: chat list
- Location: e2e\accessibility.spec.ts:54:3

# Error details

```
Error: expect(locator).toBeFocused() failed

Locator: getByRole('textbox', { name: 'Type a message...' })
Expected: focused
Timeout: 3000ms
Error: element(s) not found

Call log:
  - Expect "toBeFocused" getByRole('textbox', { name: 'Type a message...' }) with timeout 3000ms
  - waiting for getByRole('textbox', { name: 'Type a message...' })

```

```yaml
- link "Skip to main content":
  - /url: "#main-content"
- link "Skip to main content":
  - /url: "#main-content"
- complementary:
  - navigation:
    - button "16":
      - img
      - text: "16"
    - button "Channels":
      - img
    - button "Folders":
      - img
  - button "Settings":
    - img
  - button "NO Premium active":
    - text: "NO"
    - img
- heading "@nova_user" [level=1]
- button "New Chat":
  - img
- button "Menu":
  - img
- img
- textbox "Search chats..."
- text: ⌘K
- button "Add Story":
  - img
  - text: Add Story
- button "Story from Melinda": 4 Melinda
- button "Story from Sergey": 3 Sergey
- button "Story from Veronika": 5 Veronika
- button "Story from Miles": 8 Miles
- button "Chat with Katie Rogers":
  - text: KA
  - heading "Katie Rogers" [level=2]
  - text: 17 mins
  - paragraph: "Charlotte : Are they still open at sunday? We can give them a visit."
- button "Chat with Thailand Trip":
  - heading "Thailand Trip" [level=2]
  - text: 24 mins
  - paragraph: Any chance to fo that tomorrow? We going hard, haha
- button "Chat with Kurt Williamson":
  - text: KU
  - heading "Kurt Williamson" [level=2]
  - text: 38 mins
  - paragraph: "Charlotte : Are they still open at sunday? We can give them a visit."
  - text: "3"
- button "Chat with Stacy Roberts":
  - text: ST
  - heading "Stacy Roberts" [level=2]
  - text: 40 mins
  - paragraph: "Charlotte : Are they still open at sunday? We can give them a visit."
- button "Chat with Daniel Bowey":
  - text: DA
  - heading "Daniel Bowey" [level=2]
  - text: 2 hours
  - paragraph: "Charlotte : Are they still open at sunday? We can give them a visit."
- button "Chat with Real Kyiv Life":
  - img
  - heading "Real Kyiv Life" [level=2]
  - text: 10:35
  - paragraph: Ukraine keeps changing defense ministers. President Volodymyr Zelensky...
  - text: "12"
- main:
  - button "Back":
    - img
  - button "Edit contact":
    - img
  - button "Share":
    - img
  - button "View profile photo":
    - img "Katie Rogers"
  - heading "Katie Rogers" [level=1]
  - paragraph: Last seen 2 minutes ago
  - button "Message":
    - img
    - text: Message
  - button "Audio":
    - img
    - text: Audio
  - button "Video":
    - img
    - text: Video
  - button "More":
    - img
    - text: More
  - text: "@"
  - paragraph: Nickname
  - paragraph: "@Katie_Rogers"
  - button "Edit":
    - img
  - button "Contact":
    - img
  - text: "@"
  - paragraph: Handle
  - paragraph: nova://katie_rogers
  - button "Copy":
    - img
  - img
  - paragraph: Additional phone
  - paragraph: ●●●●●●●●●●●●●●●●●
  - button "Edit":
    - img
  - button "Media 256" [pressed]
  - button "Files 5"
  - button "Links 18"
  - button "Voice 42"
  - button "All (14)"
  - button "Photos (9)"
  - button "Videos (5)":
    - img
    - text: Videos (5)
  - text: From chat history
  - heading "June 2024" [level=3]
  - text: 6 items
  - button "Friends reunion in the park": June 24
  - button "Summer fashion portrait": June 24
  - button "Live jazz session at Harry's bar":
    - img
    - img
    - text: 1:18
  - button "Hangout at the lake pier with John & Rebecca": June 20
  - button "Kyiv electronic music stage":
    - img
    - img
    - text: 0:42
  - button "Neon art exhibition opening": June 12
  - heading "May 2024" [level=3]
  - text: 4 items
  - button "Sunset over Dnipro hills": May 30
  - button "Dnipro speedboat waves":
    - img
    - img
    - text: 0:24
  - button "Podil street architecture and cafe terrace": May 18
  - button "Carpathian mountain road trip timelapse":
    - img
    - img
    - text: 2:04
  - heading "April 2024" [level=3]
  - text: 2 items
  - button "Katie coffee break portrait": April 28
  - button "Rebecca surprise birthday toast":
    - img
    - img
    - text: 0:36
  - heading "19:34" [level=3]
  - text: 2 items
  - button "Remember those days when we all did hang out together?": 19:34
  - button "Remember those days when we all did hang out together?": 19:34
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
  38  |     await page.keyboard.press('Tab');
  39  |     await page.keyboard.press('Tab');
  40  |     
  41  |     // Use first sidebar button instead of specific name
  42  |     const sidebarButtons = page.getByRole('navigation').getByRole('button');
  43  |     const firstSidebarBtn = sidebarButtons.first();
  44  |     await expect(firstSidebarBtn).toBeFocused({ timeout: 3000 });
  45  |     
  46  |     await page.keyboard.press('ArrowRight');
  47  |     const contactsBtn = sidebarButtons.nth(1);
  48  |     await expect(contactsBtn).toBeFocused({ timeout: 2000 });
  49  |     
  50  |     await page.keyboard.press('ArrowLeft');
  51  |     await expect(firstSidebarBtn).toBeFocused({ timeout: 2000 });
  52  |   });
  53  | 
  54  |   test('Keyboard navigation: chat list', async ({ page }) => {
  55  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  56  |     
  57  |     await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
  58  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
  59  |     
  60  |     await page.keyboard.press('Tab');
  61  |     const input = page.getByRole('textbox', { name: 'Type a message...' });
> 62  |     await expect(input).toBeFocused({ timeout: 3000 });
      |                         ^ Error: expect(locator).toBeFocused() failed
  63  |     
  64  |     await input.fill('Test message');
  65  |     await page.keyboard.press('Enter');
  66  |     
  67  |     await expect(page.getByText('Test message').first()).toBeVisible({ timeout: 3000 });
  68  |   });
  69  | 
  70  |   test('Escape closes modals and dialogs', async ({ page }) => {
  71  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  72  |     
  73  |     await page.getByRole('button', { name: 'Settings' }).first().click();
  74  |     await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
  75  |     
  76  |     await page.keyboard.press('Escape');
  77  |     await expect(page.getByRole('dialog')).not.toBeVisible({ timeout: 2000 });
  78  |     
  79  |     await page.getByRole('button', { name: 'Channels' }).click();
  80  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
  81  |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
  82  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  83  |     
  84  |     const firstPost = page.getByText('Welcome to Real Kyiv Life!').first();
  85  |     const postContainer = firstPost.locator('..').locator('..');
  86  |     const menuButton = postContainer.getByRole('button', { name: /more|menu|⋮/i }).first();
  87  |     if (await menuButton.isVisible({ timeout: 2000 })) {
  88  |       await menuButton.click();
  89  |       await expect(page.getByRole('menu')).toBeVisible({ timeout: 2000 });
  90  |       
  91  |       await page.keyboard.press('Escape');
  92  |       await expect(page.getByRole('menu')).not.toBeVisible({ timeout: 2000 });
  93  |     }
  94  |   });
  95  | 
  96  |   test('Focus visible on all interactive elements', async ({ page }) => {
  97  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  98  |     
  99  |     const sidebarButtons = page.getByRole('navigation').getByRole('button');
  100 |     const count = await sidebarButtons.count();
  101 |     
  102 |     for (let i = 0; i < count; i++) {
  103 |       await page.keyboard.press('Tab');
  104 |       const btn = sidebarButtons.nth(i);
  105 |       await expect(btn).toBeFocused({ timeout: 3000 });
  106 |       
  107 |       const focusRing = await btn.evaluate(el => 
  108 |         window.getComputedStyle(el).boxShadow
  109 |       );
  110 |       expect(focusRing).not.toBe('none');
  111 |     }
  112 |   });
  113 | 
  114 |   test('Reduced motion: animations disabled', async ({ page }) => {
  115 |     await page.addInitScript(() => {
  116 |       const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  117 |       Object.defineProperty(mediaQuery, 'matches', { value: true, writable: true });
  118 |       mediaQuery.addEventListener = () => {};
  119 |       mediaQuery.removeEventListener = () => {};
  120 |     });
  121 |     
  122 |     await setupOnboardedApp(page);
  123 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  124 |     
  125 |     await page.getByRole('button', { name: 'Settings' }).first().click();
  126 |     await expect(page.getByRole('dialog')).toBeVisible({ timeout: 1000 });
  127 |     
  128 |     const modal = page.getByRole('dialog');
  129 |     const transition = await modal.evaluate(el => 
  130 |       window.getComputedStyle(el).transitionDuration
  131 |     );
  132 |     expect(transition).toBe('0s');
  133 |   });
  134 | 
  135 |   test('High contrast: focus indicators enhanced', async ({ page }) => {
  136 |     await page.addInitScript(() => {
  137 |       const mediaQuery = window.matchMedia('(prefers-contrast: more)');
  138 |       Object.defineProperty(mediaQuery, 'matches', { value: true, writable: true });
  139 |       mediaQuery.addEventListener = () => {};
  140 |       mediaQuery.removeEventListener = () => {};
  141 |     });
  142 |     
  143 |     await setupOnboardedApp(page);
  144 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  145 |     
  146 |     await page.keyboard.press('Tab');
  147 |     await page.keyboard.press('Tab');
  148 |     const sidebarButtons = page.getByRole('navigation').getByRole('button');
  149 |     const btn = sidebarButtons.first();
  150 |     await expect(btn).toBeFocused({ timeout: 3000 });
  151 |     
  152 |     const boxShadow = await btn.evaluate(el => 
  153 |       window.getComputedStyle(el).boxShadow
  154 |     );
  155 |     expect(boxShadow).toContain('rgb(255, 78, 24)');
  156 |   });
  157 | 
  158 |   test('Screen reader: ARIA labels present', async ({ page }) => {
  159 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  160 |     
  161 |     const sidebarButtons = page.getByRole('navigation').getByRole('button');
  162 |     const chatsBtn = sidebarButtons.first();
```