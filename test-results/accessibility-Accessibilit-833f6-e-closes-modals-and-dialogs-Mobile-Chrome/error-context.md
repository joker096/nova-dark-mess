# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: accessibility.spec.ts >> Accessibility & Keyboard Navigation >> Escape closes modals and dialogs
- Location: e2e\accessibility.spec.ts:79:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: 'Settings' }).first()

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - link "Skip to main content" [ref=e2] [cursor=pointer]:
    - /url: "#main-content"
  - generic [ref=e3]:
    - link "Skip to main content" [ref=e4] [cursor=pointer]:
      - /url: "#main-content"
    - generic [ref=e6]:
      - generic [ref=e9]:
        - banner [ref=e10]:
          - heading "Chats" [level=1] [ref=e11]
          - generic [ref=e12]:
            - button "New Chat" [ref=e13] [cursor=pointer]
            - 'button "TODO: chats.search" [ref=e19] [cursor=pointer]'
            - button "Menu" [ref=e24] [cursor=pointer]
        - generic:
          - generic:
            - textbox "Search chats..."
        - generic [ref=e31]:
          - button "Add Story" [ref=e32] [cursor=pointer]
          - button "Story from Melinda" [ref=e36] [cursor=pointer]:
            - generic [ref=e39]: "4"
            - generic [ref=e40]: Melinda
          - button "Story from Sergey" [ref=e43] [cursor=pointer]:
            - generic [ref=e46]: "3"
            - generic [ref=e47]: Sergey
          - button "Story from Veronika" [ref=e50] [cursor=pointer]:
            - generic [ref=e53]: "5"
            - generic [ref=e54]: Veronika
          - button "Story from Miles" [ref=e57] [cursor=pointer]:
            - generic [ref=e60]: "8"
            - generic [ref=e61]: Miles
        - generic [ref=e64]:
          - textbox "Search chats..." [ref=e67]
          - button "Chat with Katie Rogers" [ref=e69] [cursor=pointer]:
            - generic [ref=e70]: KA
            - generic [ref=e73]:
              - generic [ref=e74]:
                - heading "Katie Rogers" [level=2] [ref=e76]
                - generic [ref=e77]: 17 mins
              - paragraph [ref=e79]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Thailand Trip" [ref=e88] [cursor=pointer]:
            - generic [ref=e94]:
              - generic [ref=e95]:
                - heading "Thailand Trip" [level=2] [ref=e97]
                - generic [ref=e98]: 24 mins
              - paragraph [ref=e100]: Any chance to fo that tomorrow? We going hard, haha
          - button "Chat with Kurt Williamson" [ref=e102] [cursor=pointer]:
            - generic [ref=e103]: KU
            - generic [ref=e106]:
              - generic [ref=e107]:
                - heading "Kurt Williamson" [level=2] [ref=e109]
                - generic [ref=e110]: 38 mins
              - generic [ref=e111]:
                - paragraph [ref=e112]: "Charlotte : Are they still open at sunday? We can give them a visit."
                - generic [ref=e113]: "3"
          - button "Chat with Stacy Roberts" [ref=e116] [cursor=pointer]:
            - generic [ref=e118]:
              - generic [ref=e119]: ST
              - 'generic "TODO: chats.online" [ref=e120]'
            - generic [ref=e121]:
              - generic [ref=e122]:
                - heading "Stacy Roberts" [level=2] [ref=e124]
                - generic [ref=e125]: 40 mins
              - paragraph [ref=e127]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Daniel Bowey" [ref=e129] [cursor=pointer]:
            - generic [ref=e130]: DA
            - generic [ref=e133]:
              - generic [ref=e134]:
                - heading "Daniel Bowey" [level=2] [ref=e136]
                - generic [ref=e137]: 2 hours
              - paragraph [ref=e139]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Real Kyiv Life" [ref=e141] [cursor=pointer]:
            - generic [ref=e146]:
              - generic [ref=e147]:
                - heading "Real Kyiv Life" [level=2] [ref=e149]
                - generic [ref=e150]: 10:35
              - generic [ref=e151]:
                - paragraph [ref=e152]: Ukraine keeps changing defense ministers. President Volodymyr Zelensky...
                - generic [ref=e153]: "12"
      - 'navigation "TODO: common.navigation" [ref=e155]':
        - generic [ref=e157]:
          - 'button "All: 15 Unread chats" [pressed] [ref=e158] [cursor=pointer]':
            - generic [ref=e159]: All
            - generic [aria-hidden] [ref=e160]: "15"
          - 'button "Personal: 3 Unread chats" [ref=e161] [cursor=pointer]':
            - generic [ref=e162]: Personal
            - generic [aria-hidden] [ref=e163]: "3"
          - 'button "Work: 3 Unread chats" [ref=e164] [cursor=pointer]':
            - generic [ref=e165]: Work
            - generic [aria-hidden] [ref=e166]: "3"
          - button "Favorites" [ref=e167] [cursor=pointer]
          - button "Archive" [ref=e169] [cursor=pointer]
          - button "Add Another Folder" [ref=e171] [cursor=pointer]
        - generic [ref=e174]:
          - button "Chats" [ref=e175] [cursor=pointer]:
            - generic [ref=e179]: "16"
          - button "Contacts" [ref=e180] [cursor=pointer]
          - button "Channels" [ref=e187] [cursor=pointer]
          - 'button "TODO: common.saved" [ref=e193] [cursor=pointer]'
          - button "Profile" [ref=e197] [cursor=pointer]
      - 'button "TODO: chats.fabLabel" [ref=e204] [cursor=pointer]'
    - status [ref=e206]
    - alert [ref=e207]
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
  62  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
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
> 83  |     await page.getByRole('button', { name: 'Settings' }).first().click();
      |                                                                  ^ Error: locator.click: Test timeout of 30000ms exceeded.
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
  163 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  164 |     
  165 |     const sidebarButtons = page.getByRole('navigation').getByRole('button');
  166 |     const chatsBtn = sidebarButtons.first();
  167 |     await expect(chatsBtn).toHaveAttribute('aria-label', 'Chats');
  168 |     
  169 |     const settingsBtn = page.getByRole('button', { name: 'Settings' });
  170 |     await expect(settingsBtn).toHaveAttribute('aria-label', 'Settings');
  171 |     
  172 |     const main = page.getByRole('main');
  173 |     await expect(main).toBeVisible();
  174 |     
  175 |     await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
  176 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  177 |     
  178 |     // Wait for chat screen to fully load
  179 |     await page.waitForTimeout(5000);
  180 |     
  181 |     // Fill input to make send button visible
  182 |     const input = page.getByRole('textbox', { name: 'Type a message...' });
  183 |     await input.waitFor({ state: 'visible', timeout: 20000 });
```