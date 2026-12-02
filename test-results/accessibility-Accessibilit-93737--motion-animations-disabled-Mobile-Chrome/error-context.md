# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: accessibility.spec.ts >> Accessibility & Keyboard Navigation >> Reduced motion: animations disabled
- Location: e2e\accessibility.spec.ts:115:3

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
- generic [active] [ref=f1e1]:
  - link "Skip to main content" [ref=f1e2] [cursor=pointer]:
    - /url: "#main-content"
  - generic [ref=f1e3]:
    - link "Skip to main content" [ref=f1e4] [cursor=pointer]:
      - /url: "#main-content"
    - generic [ref=f1e6]:
      - generic [ref=f1e9]:
        - banner [ref=f1e10]:
          - heading "Chats" [level=1] [ref=f1e11]
          - generic [ref=f1e12]:
            - button "New Chat" [ref=f1e13] [cursor=pointer]
            - 'button "TODO: chats.search" [ref=f1e19] [cursor=pointer]'
            - button "Menu" [ref=f1e24] [cursor=pointer]
        - generic:
          - generic:
            - textbox "Search chats..."
        - generic [ref=f1e31]:
          - button "Add Story" [ref=f1e32] [cursor=pointer]
          - button "Story from Melinda" [ref=f1e36] [cursor=pointer]:
            - generic [ref=f1e39]: "4"
            - generic [ref=f1e40]: Melinda
          - button "Story from Sergey" [ref=f1e43] [cursor=pointer]:
            - generic [ref=f1e46]: "3"
            - generic [ref=f1e47]: Sergey
          - button "Story from Veronika" [ref=f1e50] [cursor=pointer]:
            - generic [ref=f1e53]: "5"
            - generic [ref=f1e54]: Veronika
          - button "Story from Miles" [ref=f1e57] [cursor=pointer]:
            - generic [ref=f1e60]: "8"
            - generic [ref=f1e61]: Miles
        - generic [ref=f1e64]:
          - textbox "Search chats..." [ref=f1e67]
          - button "Chat with Katie Rogers" [ref=f1e69] [cursor=pointer]:
            - generic [ref=f1e70]: KA
            - generic [ref=f1e73]:
              - generic [ref=f1e74]:
                - heading "Katie Rogers" [level=2] [ref=f1e76]
                - generic [ref=f1e77]: 17 mins
              - paragraph [ref=f1e79]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Thailand Trip" [ref=f1e88] [cursor=pointer]:
            - generic [ref=f1e94]:
              - generic [ref=f1e95]:
                - heading "Thailand Trip" [level=2] [ref=f1e97]
                - generic [ref=f1e98]: 24 mins
              - paragraph [ref=f1e100]: Any chance to fo that tomorrow? We going hard, haha
          - button "Chat with Kurt Williamson" [ref=f1e102] [cursor=pointer]:
            - generic [ref=f1e103]: KU
            - generic [ref=f1e106]:
              - generic [ref=f1e107]:
                - heading "Kurt Williamson" [level=2] [ref=f1e109]
                - generic [ref=f1e110]: 38 mins
              - generic [ref=f1e111]:
                - paragraph [ref=f1e112]: "Charlotte : Are they still open at sunday? We can give them a visit."
                - generic [ref=f1e113]: "3"
          - button "Chat with Stacy Roberts" [ref=f1e116] [cursor=pointer]:
            - generic [ref=f1e117]: ST
            - generic [ref=f1e120]:
              - generic [ref=f1e121]:
                - heading "Stacy Roberts" [level=2] [ref=f1e123]
                - generic [ref=f1e124]: 40 mins
              - paragraph [ref=f1e126]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Daniel Bowey" [ref=f1e128] [cursor=pointer]:
            - generic [ref=f1e129]: DA
            - generic [ref=f1e132]:
              - generic [ref=f1e133]:
                - heading "Daniel Bowey" [level=2] [ref=f1e135]
                - generic [ref=f1e136]: 2 hours
              - paragraph [ref=f1e138]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Real Kyiv Life" [ref=f1e140] [cursor=pointer]:
            - generic [ref=f1e145]:
              - generic [ref=f1e146]:
                - heading "Real Kyiv Life" [level=2] [ref=f1e148]
                - generic [ref=f1e149]: 10:35
              - generic [ref=f1e150]:
                - paragraph [ref=f1e151]: Ukraine keeps changing defense ministers. President Volodymyr Zelensky...
                - generic [ref=f1e152]: "12"
      - 'navigation "TODO: common.navigation" [ref=f1e154]':
        - generic [ref=f1e156]:
          - 'button "All: 15 Unread chats" [pressed] [ref=f1e157] [cursor=pointer]':
            - generic [ref=f1e158]: All
            - generic [aria-hidden] [ref=f1e159]: "15"
          - 'button "Personal: 3 Unread chats" [ref=f1e160] [cursor=pointer]':
            - generic [ref=f1e161]: Personal
            - generic [aria-hidden] [ref=f1e162]: "3"
          - 'button "Work: 3 Unread chats" [ref=f1e163] [cursor=pointer]':
            - generic [ref=f1e164]: Work
            - generic [aria-hidden] [ref=f1e165]: "3"
          - button "Favorites" [ref=f1e166] [cursor=pointer]
          - button "Archive" [ref=f1e168] [cursor=pointer]
          - button "Add Another Folder" [ref=f1e170] [cursor=pointer]
        - generic [ref=f1e173]:
          - button "Chats" [ref=f1e174] [cursor=pointer]:
            - generic [ref=f1e178]: "16"
          - button "Contacts" [ref=f1e179] [cursor=pointer]
          - button "Channels" [ref=f1e186] [cursor=pointer]
          - 'button "TODO: common.saved" [ref=f1e192] [cursor=pointer]'
          - button "Profile" [ref=f1e196] [cursor=pointer]
      - 'button "TODO: chats.fabLabel" [ref=f1e203] [cursor=pointer]'
    - status [ref=f1e205]
    - alert [ref=f1e206]
```

# Test source

```ts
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
> 126 |     await page.getByRole('button', { name: 'Settings' }).first().click();
      |                                                                  ^ Error: locator.click: Test timeout of 30000ms exceeded.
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
  184 |     await input.click();
  185 |     await input.fill('Test');
  186 |     
  187 |     // Use exact match for "Send" button (not "Send options")
  188 |     const sendBtn = page.getByRole('button', { name: 'Send', exact: true });
  189 |     await expect(sendBtn).toHaveAttribute('aria-label', 'Send');
  190 |   });
  191 | 
  192 |   test('Live regions: toast notifications announced', async ({ page }) => {
  193 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  194 |     
  195 |     // Open a chat and send a message to trigger toast
  196 |     await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
  197 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  198 |     await page.waitForTimeout(3000);
  199 |     
  200 |     const input = page.getByRole('textbox', { name: 'Type a message...' });
  201 |     await input.waitFor({ state: 'visible', timeout: 20000 });
  202 |     await input.click();
  203 |     await input.fill('Test message for toast');
  204 |     await page.keyboard.press('Enter');
  205 |     
  206 |     // Toast (live region with role="status") should appear
  207 |     await expect(page.getByRole('status')).toBeVisible({ timeout: 5000 });
  208 |   });
  209 | });
```