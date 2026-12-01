# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: swipe-gestures.spec.ts >> Swipe-to-Reply on Message Bubbles (Desktop) >> rightward swipe on message bubble shows reply indicator
- Location: e2e\swipe-gestures.spec.ts:181:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('swipe-reply-indicator').first()
Expected: visible
Timeout: 3000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByTestId('swipe-reply-indicator').first() with timeout 3000ms
  - waiting for getByTestId('swipe-reply-indicator').first()

```

```yaml
- link "Skip to main content":
  - /url: "#main-content"
- link "Skip to main content":
  - /url: "#main-content"
- 'navigation "TODO: common.mainNavigation"':
  - button "Chats":
    - img
    - text: "16"
  - button "Channels":
    - img
  - button "Folders":
    - img
  - button "Contacts":
    - img
  - button "Settings":
    - img
  - button "Nova user (Online)":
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
  - button "Profile":
    - img "Katie Rogers"
  - button "Katie Rogers Last seen 2 minutes ago"
  - 'tablist "TODO: chat.headerTabs"':
    - 'tab "TODO: chat.tabChat" [selected]': Chat
    - tab "Gallery":
      - img
      - text: Gallery (11)
  - button "Voice Call":
    - img
  - button "Video Call":
    - img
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
    - button "Reply to message":
      - img
    - button "Forward message":
      - img
    - button "Message actions":
      - img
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
    - button "Reply to message":
      - img
    - button "Forward message":
      - img
    - button "Message actions":
      - img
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
    - button "Reply to message":
      - img
    - button "Forward message":
      - img
    - button "Message actions":
      - img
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
  - img
  - text: Replying to Yourself · Click to jump
  - paragraph: Kyiv Independent Digest - summer series https://kyivindependent.com
  - button "Cancel":
    - img
    - text: Cancel
  - button "Send options":
    - img
  - button "Attach":
    - img
  - textbox "Replying to You..."
  - button "React":
    - img
  - button "Tap to record":
    - img
- status
- alert
```

# Test source

```ts
  104 | 
  105 |     const chatItem = page.getByTestId('chat-item-katie').first();
  106 |     await expect(chatItem).toBeVisible({ timeout: 10000 });
  107 | 
  108 |     // Long press (hold click)
  109 |     await chatItem.click({ delay: 600 });
  110 | 
  111 |     await expect(page.getByRole('menu')).toBeVisible({ timeout: 3000 });
  112 |   });
  113 | });
  114 | 
  115 | test.describe('SwipeableListItem Component', () => {
  116 |   test.beforeEach(async ({ page }) => {
  117 |     test.setTimeout(60000);
  118 |     await setupOnboardedApp(page);
  119 |   });
  120 | 
  121 |   test('swipe actions work on swipeable list items', async ({ page }) => {
  122 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  123 | 
  124 |     // Look for swipeable items (used in other screens like contacts, folders)
  125 |     const swipeableItem = page.locator('[data-testid^="swipeable-item-"]').first();
  126 |     
  127 |     if (await swipeableItem.isVisible({ timeout: 5000 }).catch(() => false)) {
  128 |       const initialBox = await swipeableItem.boundingBox();
  129 |       expect(initialBox).not.toBeNull();
  130 | 
  131 |       await swipeableItem.dragTo(page.locator('body'), {
  132 |         sourcePosition: { x: initialBox!.width - 20, y: initialBox!.height / 2 },
  133 |         targetPosition: { x: 50, y: initialBox!.height / 2 },
  134 |       });
  135 | 
  136 |       await page.waitForTimeout(500);
  137 | 
  138 |       const actionButtons = page.locator('[data-testid^="swipeable-item-"] button');
  139 |       await expect(actionButtons.first()).toBeVisible({ timeout: 3000 });
  140 |     } else {
  141 |       test.skip('No SwipeableListItem found on current screen');
  142 |     }
  143 |   });
  144 | });
  145 | 
  146 | // Folder swipe gestures are mobile-only (folder strip is lg:hidden on desktop)
  147 | // These tests are skipped on desktop - they would need mobile viewport
  148 | test.describe.skip('Folder Swipe Gestures (Mobile)', () => {
  149 |   test.beforeEach(async ({ page }) => {
  150 |     test.setTimeout(60000);
  151 |     await setupOnboardedApp(page);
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
> 204 |     await expect(replyIndicator).toBeVisible({ timeout: 3000 });
      |                                  ^ Error: expect(locator).toBeVisible() failed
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
  252 |     await expect(replyInput).not.toBeVisible({ timeout: 2000 });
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
```