# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: accessibility.spec.ts >> Accessibility & Keyboard Navigation >> High contrast: focus indicators enhanced
- Location: e2e\accessibility.spec.ts:136:3

# Error details

```
Error: expect(locator).toBeFocused() failed

Locator:  getByRole('navigation').getByRole('button').first()
Expected: focused
Received: inactive
Timeout:  3000ms

Call log:
  - Expect "toBeFocused" getByRole('navigation').getByRole('button').first() with timeout 3000ms
  - waiting for getByRole('navigation').getByRole('button').first()
    10 × locator resolved to <button type="button" aria-pressed="true" aria-label="All: 15 Unread chats" class="shrink-0 inline-flex items-center rounded-full px-3 py-1.5 transition active:scale-95 cursor-pointer min-h-[32px] bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-sm shadow-[var(--nova-accent-color)]/25">…</button>
       - unexpected value "inactive"

```

```yaml
- 'button "All: 15 Unread chats" [pressed]': All
```

# Test source

```ts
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
> 153 |     await expect(btn).toBeFocused({ timeout: 3000 });
      |                       ^ Error: expect(locator).toBeFocused() failed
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