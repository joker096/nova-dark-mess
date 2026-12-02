# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: accessibility.spec.ts >> Accessibility & Keyboard Navigation >> Keyboard navigation: chat list
- Location: e2e\accessibility.spec.ts:58:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.waitFor: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('textbox', { name: 'Type a message...' }) to be visible

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - link "Skip to main content" [ref=e2] [cursor=pointer]:
    - /url: "#main-content"
  - generic [ref=e3]:
    - link "Skip to main content" [ref=e4] [cursor=pointer]:
      - /url: "#main-content"
    - generic [ref=e5]:
      - 'navigation "TODO: common.mainNavigation" [ref=e6]':
        - generic [ref=e7]:
          - button "Chats" [ref=e9] [cursor=pointer]:
            - generic [ref=e12]: "16"
          - button "Channels" [ref=e14] [cursor=pointer]
          - button "Folders" [ref=e17] [cursor=pointer]
        - button "Contacts" [ref=e21] [cursor=pointer]
        - generic [ref=e27]:
          - button "Settings" [ref=e28] [cursor=pointer]
          - button "Nova user (Online)" [ref=e32] [cursor=pointer]:
            - generic [ref=e33]: "NO"
            - generic "Premium active" [ref=e34]
      - generic [ref=e39]:
        - generic [ref=e40]:
          - heading "@nova_user" [level=1] [ref=e41]
          - generic [ref=e42]:
            - button "New Chat" [ref=e43] [cursor=pointer]
            - button "Menu" [ref=e49] [cursor=pointer]
        - generic:
          - generic:
            - textbox "Search chats..."
            - generic: ⌘K
        - generic [ref=e56]:
          - button "Add Story" [ref=e57] [cursor=pointer]
          - button "Story from Melinda" [ref=e61] [cursor=pointer]:
            - generic [ref=e64]: "4"
            - generic [ref=e65]: Melinda
          - button "Story from Sergey" [ref=e68] [cursor=pointer]:
            - generic [ref=e71]: "3"
            - generic [ref=e72]: Sergey
          - button "Story from Veronika" [ref=e75] [cursor=pointer]:
            - generic [ref=e78]: "5"
            - generic [ref=e79]: Veronika
          - button "Story from Miles" [ref=e82] [cursor=pointer]:
            - generic [ref=e85]: "8"
            - generic [ref=e86]: Miles
        - generic [ref=e89]:
          - button "Chat with Katie Rogers" [ref=e91] [cursor=pointer]:
            - generic [ref=e92]: KA
            - generic [ref=e95]:
              - generic [ref=e96]:
                - heading "Katie Rogers" [level=2] [ref=e98]
                - generic [ref=e99]: 17 mins
              - paragraph [ref=e101]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Thailand Trip" [ref=e110] [cursor=pointer]:
            - generic [ref=e116]:
              - generic [ref=e117]:
                - heading "Thailand Trip" [level=2] [ref=e119]
                - generic [ref=e120]: 24 mins
              - paragraph [ref=e122]: Any chance to fo that tomorrow? We going hard, haha
          - button "Chat with Kurt Williamson" [ref=e124] [cursor=pointer]:
            - generic [ref=e125]: KU
            - generic [ref=e128]:
              - generic [ref=e129]:
                - heading "Kurt Williamson" [level=2] [ref=e131]
                - generic [ref=e132]: 38 mins
              - generic [ref=e133]:
                - paragraph [ref=e134]: "Charlotte : Are they still open at sunday? We can give them a visit."
                - generic [ref=e135]: "3"
          - button "Chat with Stacy Roberts" [ref=e138] [cursor=pointer]:
            - generic [ref=e139]: ST
            - generic [ref=e142]:
              - generic [ref=e143]:
                - heading "Stacy Roberts" [level=2] [ref=e145]
                - generic [ref=e146]: 40 mins
              - paragraph [ref=e148]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Daniel Bowey" [ref=e150] [cursor=pointer]:
            - generic [ref=e151]: DA
            - generic [ref=e154]:
              - generic [ref=e155]:
                - heading "Daniel Bowey" [level=2] [ref=e157]
                - generic [ref=e158]: 2 hours
              - paragraph [ref=e160]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Real Kyiv Life" [ref=e162] [cursor=pointer]:
            - generic [ref=e167]:
              - generic [ref=e168]:
                - heading "Real Kyiv Life" [level=2] [ref=e170]
                - generic [ref=e171]: 10:35
              - generic [ref=e172]:
                - paragraph [ref=e173]: Ukraine keeps changing defense ministers. President Volodymyr Zelensky...
                - generic [ref=e174]: "12"
      - main [ref=e176]:
        - generic [ref=e178]:
          - generic [ref=e179]:
            - button "Back" [ref=e180] [cursor=pointer]
            - generic [ref=e184]:
              - button "Edit contact" [ref=e185] [cursor=pointer]
              - button "Share" [ref=e190] [cursor=pointer]
          - generic [ref=e194]:
            - 'button "TODO: profile.viewAvatar" [ref=e197]':
              - img "Katie Rogers" [ref=e198]
            - heading "Katie Rogers" [level=1] [ref=e200]
            - paragraph [ref=e201]: Last seen 2 minutes ago
            - generic [ref=e202]:
              - button "Message" [ref=e203] [cursor=pointer]
              - button "Audio" [ref=e208] [cursor=pointer]
              - button "Video" [ref=e213] [cursor=pointer]
              - button "More" [ref=e219] [cursor=pointer]
          - generic [ref=e227]:
            - generic [ref=e229]:
              - generic [ref=e230]:
                - generic [ref=e231]: "@"
                - generic [ref=e232]:
                  - paragraph [ref=e233]: Nickname
                  - paragraph [ref=e234]: "@Katie_Rogers"
              - generic [ref=e235]:
                - button "Edit" [ref=e236] [cursor=pointer]
                - button "Contact" [ref=e241] [cursor=pointer]
            - generic [ref=e246]:
              - generic [ref=e247]:
                - generic [ref=e248]: "@"
                - generic [ref=e249]:
                  - paragraph [ref=e250]: Handle
                  - paragraph [ref=e251]: nova://katie_rogers
              - button "Copy" [ref=e252] [cursor=pointer]
            - generic [ref=e257]:
              - generic [ref=e262]:
                - paragraph [ref=e263]: Additional phone
                - paragraph [ref=e264]: ●●●●●●●●●●●●●●●●●
              - button "Edit" [ref=e266] [cursor=pointer]
          - generic [ref=e273]:
            - button "Media 256" [pressed] [ref=e274] [cursor=pointer]:
              - text: Media
              - generic [ref=e275]: "256"
            - button "Files 5" [ref=e276] [cursor=pointer]:
              - text: Files
              - generic [ref=e277]: "5"
            - button "Links 18" [ref=e278] [cursor=pointer]:
              - text: Links
              - generic [ref=e279]: "18"
            - button "Voice 42" [ref=e280] [cursor=pointer]:
              - text: Voice
              - generic [ref=e281]: "42"
          - generic [ref=e283]:
            - generic [ref=e284]:
              - generic [ref=e285]:
                - button "All (14)" [ref=e286] [cursor=pointer]
                - button "Photos (9)" [ref=e287] [cursor=pointer]
                - button "Videos (5)" [ref=e288] [cursor=pointer]
              - generic [ref=e291]: From chat history
            - generic [ref=e292]:
              - generic [ref=e293]:
                - heading "June 2024" [level=3] [ref=e294]
                - generic [ref=e295]: 6 items
              - generic [ref=e296]:
                - button "Friends reunion in the park" [ref=e297] [cursor=pointer]:
                  - generic: June 24
                - button "Summer fashion portrait" [ref=e298] [cursor=pointer]:
                  - generic: June 24
                - button "Live jazz session at Harry's bar" [ref=e299] [cursor=pointer]:
                  - generic [ref=e304]: 1:18
                - button "Hangout at the lake pier with John & Rebecca" [ref=e308] [cursor=pointer]:
                  - generic: June 20
                - button "Kyiv electronic music stage" [ref=e309] [cursor=pointer]:
                  - generic [ref=e314]: 0:42
                - button "Neon art exhibition opening" [ref=e318] [cursor=pointer]:
                  - generic: June 12
            - generic [ref=e319]:
              - generic [ref=e320]:
                - heading "May 2024" [level=3] [ref=e321]
                - generic [ref=e322]: 4 items
              - generic [ref=e323]:
                - button "Sunset over Dnipro hills" [ref=e324] [cursor=pointer]:
                  - generic: May 30
                - button "Dnipro speedboat waves" [ref=e325] [cursor=pointer]:
                  - generic [ref=e330]: 0:24
                - button "Podil street architecture and cafe terrace" [ref=e334] [cursor=pointer]:
                  - generic: May 18
                - button "Carpathian mountain road trip timelapse" [ref=e335] [cursor=pointer]:
                  - generic [ref=e340]: 2:04
            - generic [ref=e344]:
              - generic [ref=e345]:
                - heading "April 2024" [level=3] [ref=e346]
                - generic [ref=e347]: 2 items
              - generic [ref=e348]:
                - button "Katie coffee break portrait" [ref=e349] [cursor=pointer]:
                  - generic: April 28
                - button "Rebecca surprise birthday toast" [ref=e350] [cursor=pointer]:
                  - generic [ref=e355]: 0:36
            - generic [ref=e359]:
              - generic [ref=e360]:
                - heading "19:34" [level=3] [ref=e361]
                - generic [ref=e362]: 2 items
              - generic [ref=e363]:
                - button "Remember those days when we all did hang out together?" [ref=e364] [cursor=pointer]:
                  - generic: 19:34
                - button "Remember those days when we all did hang out together?" [ref=e365] [cursor=pointer]:
                  - generic: 19:34
    - status [ref=e366]
    - alert [ref=e367]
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
> 69  |     await input.waitFor({ state: 'visible', timeout: 20000 });
      |                 ^ Error: locator.waitFor: Test timeout of 30000ms exceeded.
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
  163 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  164 |     
  165 |     const sidebarButtons = page.getByRole('navigation').getByRole('button');
  166 |     const chatsBtn = sidebarButtons.first();
  167 |     await expect(chatsBtn).toHaveAttribute('aria-label', 'Chats');
  168 |     
  169 |     const settingsBtn = page.getByRole('button', { name: 'Settings' });
```