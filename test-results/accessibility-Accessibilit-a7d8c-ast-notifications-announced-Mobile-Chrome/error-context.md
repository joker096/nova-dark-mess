# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: accessibility.spec.ts >> Accessibility & Keyboard Navigation >> Live regions: toast notifications announced
- Location: e2e\accessibility.spec.ts:192:3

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
> 197 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      |                                          ^ Error: expect(locator).toBeVisible() failed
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