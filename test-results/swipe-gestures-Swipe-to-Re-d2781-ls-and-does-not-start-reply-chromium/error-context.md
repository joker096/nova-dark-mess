# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: swipe-gestures.spec.ts >> Swipe-to-Reply on Message Bubbles (Desktop) >> swipe below threshold cancels and does not start reply
- Location: e2e\swipe-gestures.spec.ts:231:3

# Error details

```
Error: expect(locator).not.toBeVisible() failed

Locator:  getByPlaceholder(/replying|type a message/i).first()
Expected: not visible
Received: visible
Timeout:  2000ms

Call log:
  - Expect "not toBeVisible" getByPlaceholder(/replying|type a message/i).first() with timeout 2000ms
  - waiting for getByPlaceholder(/replying|type a message/i).first()
    20 × locator resolved to <input value="" type="text" data-inline-focus="true" placeholder="Type a message..." class="w-full bg-transparent text-base text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] px-1 py-1.5 focus-visible:outline-none min-w-0 transition-all duration-200"/>
       - unexpected value "visible"

```

```yaml
- textbox "Type a message..."
```

# Test source

```ts
  152 |     // Ensure chat list is visible
  153 |     await page.getByTestId('chat-item-katie').first().waitFor({ state: 'visible', timeout: 20000 });
  154 |   });
  155 | 
  156 |   test('right-to-left swipe on chat list switches to next folder', async ({ page }) => {
  157 |     test.skip('Folder strip only visible on mobile viewport');
  158 |   });
  159 | 
  160 |   test('left-to-right swipe on chat list switches to previous folder', async ({ page }) => {
  161 |     test.skip('Folder strip only visible on mobile viewport');
  162 |   });
  163 | });
  164 | 
  165 | test.describe('Swipe-to-Reply on Message Bubbles (Desktop)', () => {
  166 |   test.beforeEach(async ({ page }) => {
  167 |     test.setTimeout(60000);
  168 |     await setupOnboardedApp(page);
  169 |     // Ensure chat list is visible
  170 |     await page.getByTestId('chat-item-katie').first().waitFor({ state: 'visible', timeout: 20000 });
  171 |     // Open a chat
  172 |     const chatItem = page.getByTestId('chat-item-katie').first();
  173 |     await chatItem.click();
  174 |     // Wait for chat screen to load
  175 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  176 |     // Wait for messages to load - bubble test IDs are bubble-{msg.id}
  177 |     await page.locator('[data-testid^="bubble-"]').first().waitFor({ state: 'attached', timeout: 20000 });
  178 |     await page.waitForTimeout(3000);
  179 |   });
  180 | 
  181 |   test('rightward swipe on message bubble shows reply indicator', async ({ page }) => {
  182 |     // Find a visible message bubble (first visible one)
  183 |     const bubbles = page.locator('[data-testid^="bubble-"]');
  184 |     const count = await bubbles.count();
  185 |     expect(count).toBeGreaterThan(0);
  186 |     
  187 |     // Use the first bubble
  188 |     const bubble = bubbles.first();
  189 |     await expect(bubble).toBeVisible({ timeout: 10000 });
  190 | 
  191 |     const bubbleBox = await bubble.boundingBox();
  192 |     expect(bubbleBox).not.toBeNull();
  193 | 
  194 |     // Perform rightward swipe (drag from left to right on bubble) - need 50px for indicator
  195 |     await page.mouse.move(bubbleBox!.x + 20, bubbleBox!.y + bubbleBox!.height / 2);
  196 |     await page.mouse.down();
  197 |     await page.mouse.move(bubbleBox!.x + 100, bubbleBox!.y + bubbleBox!.height / 2, { steps: 15 });
  198 |     await page.mouse.up();
  199 | 
  200 |     await page.waitForTimeout(300);
  201 | 
  202 |     // Reply indicator should be visible during swipe
  203 |     const replyIndicator = page.getByTestId('swipe-reply-indicator').first();
  204 |     await expect(replyIndicator).toBeVisible({ timeout: 3000 });
  205 |   });
  206 | 
  207 |   test('rightward swipe past threshold starts reply', async ({ page }) => {
  208 |     const bubbles = page.locator('[data-testid^="bubble-"]');
  209 |     const count = await bubbles.count();
  210 |     expect(count).toBeGreaterThan(0);
  211 |     
  212 |     const bubble = bubbles.first();
  213 |     await expect(bubble).toBeVisible({ timeout: 10000 });
  214 | 
  215 |     const bubbleBox = await bubble.boundingBox();
  216 |     expect(bubbleBox).not.toBeNull();
  217 | 
  218 |     // Perform rightward swipe past threshold (100px)
  219 |     await page.mouse.move(bubbleBox!.x + 20, bubbleBox!.y + bubbleBox!.height / 2);
  220 |     await page.mouse.down();
  221 |     await page.mouse.move(bubbleBox!.x + 120, bubbleBox!.y + bubbleBox!.height / 2, { steps: 10 });
  222 |     await page.mouse.up();
  223 | 
  224 |     await page.waitForTimeout(500);
  225 | 
  226 |     // Reply input should appear - use getByPlaceholder
  227 |     const replyInput = page.getByPlaceholder(/replying|type a message/i).first();
  228 |     await expect(replyInput).toBeVisible({ timeout: 3000 });
  229 |   });
  230 | 
  231 |   test('swipe below threshold cancels and does not start reply', async ({ page }) => {
  232 |     const bubbles = page.locator('[data-testid^="bubble-"]');
  233 |     const count = await bubbles.count();
  234 |     expect(count).toBeGreaterThan(0);
  235 |     
  236 |     const bubble = bubbles.first();
  237 |     await expect(bubble).toBeVisible({ timeout: 10000 });
  238 | 
  239 |     const bubbleBox = await bubble.boundingBox();
  240 |     expect(bubbleBox).not.toBeNull();
  241 | 
  242 |     // Perform short rightward swipe (below threshold)
  243 |     await page.mouse.move(bubbleBox!.x + 20, bubbleBox!.y + bubbleBox!.height / 2);
  244 |     await page.mouse.down();
  245 |     await page.mouse.move(bubbleBox!.x + 30, bubbleBox!.y + bubbleBox!.height / 2, { steps: 5 });
  246 |     await page.mouse.up();
  247 | 
  248 |     await page.waitForTimeout(500);
  249 | 
  250 |     // Reply input should NOT appear - use getByPlaceholder
  251 |     const replyInput = page.getByPlaceholder(/replying|type a message/i).first();
> 252 |     await expect(replyInput).not.toBeVisible({ timeout: 2000 });
      |                                  ^ Error: expect(locator).not.toBeVisible() failed
  253 |   });
  254 | });
  255 | 
  256 | test.describe('Edge Swipe-to-Back (Desktop)', () => {
  257 |   test.beforeEach(async ({ page }) => {
  258 |     test.setTimeout(60000);
  259 |     await setupOnboardedApp(page);
  260 |     await page.getByTestId('chat-item-katie').first().waitFor({ state: 'visible', timeout: 20000 });
  261 |     // Open a chat
  262 |     const chatItem = page.getByTestId('chat-item-katie').first();
  263 |     await chatItem.click();
  264 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  265 |     await page.waitForTimeout(2000);
  266 |   });
  267 | 
  268 |   test('left-edge swipe navigates back to chat list', async ({ page }) => {
  269 |     // Start swipe from left edge (within 44px)
  270 |     const viewportSize = page.viewportSize();
  271 |     expect(viewportSize).not.toBeNull();
  272 | 
  273 |     // Start from left edge
  274 |     await page.mouse.move(10, viewportSize!.height / 2);
  275 |     await page.mouse.down();
  276 |     // Swipe rightward past 75px threshold
  277 |     await page.mouse.move(120, viewportSize!.height / 2, { steps: 15 });
  278 |     await page.mouse.up();
  279 | 
  280 |     await page.waitForTimeout(500);
  281 | 
  282 |     // Should navigate back to chat list
  283 |     await expect(page.getByTestId('chat-item-katie').first()).toBeVisible({ timeout: 5000 });
  284 |   });
  285 | 
  286 |   test('short edge swipe does not navigate back', async ({ page }) => {
  287 |     const viewportSize = page.viewportSize();
  288 |     expect(viewportSize).not.toBeNull();
  289 | 
  290 |     // Start from left edge but swipe short distance
  291 |     await page.mouse.move(10, viewportSize!.height / 2);
  292 |     await page.mouse.down();
  293 |     await page.mouse.move(40, viewportSize!.height / 2, { steps: 5 });
  294 |     await page.mouse.up();
  295 | 
  296 |     await page.waitForTimeout(500);
  297 | 
  298 |     // Should stay on chat screen
  299 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 3000 });
  300 |   });
  301 | });
  302 | 
  303 | // Known limitations (not implemented as tests):
  304 | // - Mobile: Chat list collapses on mobile viewports (responsive sidebar design)
  305 | // - WebKit: dragTo times out on WebKit/Safari
  306 | // - ContactsListModal: Simple list without swipe gestures (read-only import view)
  307 | // - Folder Swipe: Mobile-only (folder strip is lg:hidden on desktop)
```