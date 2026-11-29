# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: accessibility.spec.ts >> Accessibility & Keyboard Navigation >> High contrast: focus indicators enhanced
- Location: e2e\accessibility.spec.ts:135:3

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
    10 × locator resolved to <button title="Chats" class="w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer relative group bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/30">…</button>
       - unexpected value "inactive"

```

```yaml
- button "16":
  - img
  - text: "16"
```

# Test source

```ts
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
  62  |     await expect(input).toBeFocused({ timeout: 3000 });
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
> 150 |     await expect(btn).toBeFocused({ timeout: 3000 });
      |                       ^ Error: expect(locator).toBeFocused() failed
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
  163 |     await expect(chatsBtn).toHaveAttribute('aria-label', 'Chats');
  164 |     
  165 |     const settingsBtn = sidebarButtons.last();
  166 |     await expect(settingsBtn).toHaveAttribute('aria-label', 'Settings');
  167 |     
  168 |     const main = page.getByRole('main');
  169 |     await expect(main).toBeVisible();
  170 |     
  171 |     await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
  172 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
  173 |     
  174 |     const sendBtn = page.getByRole('button', { name: /send/i });
  175 |     await expect(sendBtn).toHaveAttribute('aria-label', /send/i);
  176 |   });
  177 | 
  178 |   test('Live regions: toast notifications announced', async ({ page }) => {
  179 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  180 |     
  181 |     await page.getByRole('button', { name: 'Channels' }).click();
  182 |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
  183 |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
  184 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  185 |     
  186 |     const firstPost = page.getByText('Welcome to Real Kyiv Life!').first();
  187 |     const postContainer = firstPost.locator('..').locator('..');
  188 |     const menuButton = postContainer.getByRole('button', { name: /more|menu|⋮/i }).first();
  189 |     if (await menuButton.isVisible({ timeout: 2000 })) {
  190 |       await menuButton.click();
  191 |       await page.getByRole('menuitem', { name: /copy link/i }).click();
  192 |       
  193 |       await expect(page.getByRole('status')).toBeVisible({ timeout: 3000 });
  194 |       await expect(page.getByText(/link copied/i)).toBeVisible({ timeout: 3000 });
  195 |     }
  196 |   });
  197 | });
```