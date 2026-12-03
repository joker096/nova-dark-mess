# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui-ux-polish.spec.ts >> Quick reactions >> long press opens the quick bar and slide-to-select applies the emoji
- Location: e2e\ui-ux-polish.spec.ts:32:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('[data-quick-reaction]').first()
Expected: visible
Timeout: 3000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('[data-quick-reaction]').first() with timeout 3000ms
  - waiting for locator('[data-quick-reaction]').first()

```

```yaml
- link "Skip to main content":
  - /url: "#main-content"
- link "Skip to main content":
  - /url: "#main-content"
- navigation "Main Navigation":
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
- searchbox "Search chats..."
- text: ⌘K
- button "Add Story":
  - img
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
- main:
  - button "Profile":
    - img "Katie Rogers"
  - button "Katie Rogers Last seen 2 minutes ago"
  - tablist "Chat view":
    - tab "Chat" [selected]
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
  - button "More Actions":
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
    - img "Katie Rogers"
    - button "Reply to message":
      - img
    - button "Forward message":
      - img
    - button "Message actions":
      - img
    - button "Play Voice":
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
    - button "Play Voice":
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
  1   | import { test, expect, type Page } from '@playwright/test';
  2   | 
  3   | async function setupOnboardedApp(page: Page) {
  4   |   await page.addInitScript(() => {
  5   |     localStorage.setItem(
  6   |       'nova_onboarding_v1',
  7   |       JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
  8   |     );
  9   |     localStorage.setItem('nova_app_theme', 'dark');
  10  |     localStorage.setItem('nova_font_size', 'medium');
  11  |   });
  12  |   await page.goto('/');
  13  |   await page.waitForTimeout(2500);
  14  | }
  15  | 
  16  | // The lazily loaded chat screen is a large dev-mode module; on a cold Vite
  17  | // transform it can take well over the default 30 s test budget to appear.
  18  | test.describe.configure({ timeout: 180_000 });
  19  | 
  20  | async function openChat(page: Page, testId = 'chat-item-katie') {
  21  |   await expect(page.getByRole('navigation')).toBeVisible({ timeout: 60000 });
  22  |   await page.getByTestId(testId).first().click();
  23  |   await expect(page.getByRole('main')).toBeVisible({ timeout: 60000 });
  24  |   await expect(page.locator('[role="log"]:visible').first()).toBeVisible({ timeout: 90000 });
  25  | }
  26  | 
  27  | test.describe('Quick reactions', () => {
  28  |   test.beforeEach(async ({ page }) => {
  29  |     await setupOnboardedApp(page);
  30  |   });
  31  | 
  32  |   test('long press opens the quick bar and slide-to-select applies the emoji', async ({ page }) => {
  33  |     await openChat(page);
  34  |     await page.waitForTimeout(1500);
  35  | 
  36  |     // Both the shared MessageBubble and the inline ChatScreen bubble carry a
  37  |     // `bubble-<id>` test id; the prefix keeps this selector independent of the
  38  |     // render path. Use a text bubble and press its top-left padding: the centre
  39  |     // of media/voice bubbles is an interactive control, which intentionally
  40  |     // suppresses the long-press gesture.
  41  |     const bubbles = page.locator('[data-testid^="bubble-"]:visible');
  42  |     const bubble = bubbles.filter({ hasText: 'Kyiv Independent Digest' }).first();
  43  |     await expect(bubble).toBeVisible({ timeout: 10000 });
  44  |     const box = await bubble.boundingBox();
  45  |     expect(box).not.toBeNull();
  46  | 
  47  |     // Hold on the bubble until the quick reaction bar appears under the finger.
  48  |     await page.mouse.move(box!.x + 16, box!.y + 16);
  49  |     await page.mouse.down();
  50  |     const quickReaction = page.locator('[data-quick-reaction]');
> 51  |     await expect(quickReaction.first()).toBeVisible({ timeout: 3000 });
      |                                         ^ Error: expect(locator).toBeVisible() failed
  52  | 
  53  |     // Keep the same pointer down, slide onto ❤️ and release: the drag itself
  54  |     // commits the reaction (no second tap).
  55  |     const heart = quickReaction.filter({ hasText: '❤️' }).first();
  56  |     const heartBox = await heart.boundingBox();
  57  |     expect(heartBox).not.toBeNull();
  58  |     await page.mouse.move(heartBox!.x + heartBox!.width / 2, heartBox!.y + heartBox!.height / 2, {
  59  |       steps: 6,
  60  |     });
  61  |     await page.mouse.up();
  62  | 
  63  |     await expect(
  64  |       page.getByRole('status').filter({ hasText: /Reacted|Removed reaction/ }).first(),
  65  |     ).toBeVisible({ timeout: 5000 });
  66  |     await expect(quickReaction.first()).toBeHidden({ timeout: 3000 });
  67  |   });
  68  | });
  69  | 
  70  | test.describe('Video recording overlay', () => {
  71  |   // The fake camera/mic launch flags are only configured for Chromium projects.
  72  |   test.skip(({ browserName }) => browserName !== 'chromium', 'fake camera requires Chromium');
  73  |   test.use({ permissions: ['camera', 'microphone'] });
  74  | 
  75  |   test.beforeEach(async ({ page }) => {
  76  |     await setupOnboardedApp(page);
  77  |   });
  78  | 
  79  |   test('records in a portal overlay and offers trim handles in the preview', async ({ page }) => {
  80  |     await openChat(page);
  81  |     await page.waitForTimeout(1200);
  82  | 
  83  |     await page.getByRole('button', { name: 'Attach', exact: true }).first().click();
  84  |     await page.getByRole('button', { name: /Video Message/i }).first().click();
  85  | 
  86  |     const recordButton = page.getByRole('button', { name: /tap to record/i }).first();
  87  |     await expect(recordButton).toBeVisible({ timeout: 10000 });
  88  |     await recordButton.click();
  89  | 
  90  |     // The controls are teleported to a fixed portal, so the composer row never
  91  |     // changes size while capture is running.
  92  |     const portal = page.locator('#video-message-recording-portal');
  93  |     await expect(portal).toBeVisible({ timeout: 10000 });
  94  |     await expect(portal.getByText(/Recording|Locked/i).first()).toBeVisible({ timeout: 10000 });
  95  | 
  96  |     await portal.getByTitle('Stop and preview').click();
  97  | 
  98  |     await expect(page.getByRole('button', { name: 'Trim start' })).toBeVisible({ timeout: 15000 });
  99  |     await expect(page.getByRole('button', { name: 'Trim end' })).toBeVisible({ timeout: 5000 });
  100 |     await expect(page.getByText(/Trim video/i).first()).toBeVisible({ timeout: 5000 });
  101 | 
  102 |     await page.getByTitle('Discard video recording').click();
  103 |     await expect(page.getByRole('button', { name: 'Trim start' })).toBeHidden({ timeout: 5000 });
  104 |   });
  105 | });
  106 | 
  107 | test.describe('Chat scroll restore', () => {
  108 |   test.beforeEach(async ({ page }) => {
  109 |     await setupOnboardedApp(page);
  110 |   });
  111 | 
  112 |   test('returns to the reading position after switching chats', async ({ page }) => {
  113 |     await openChat(page);
  114 | 
  115 |     const input = page.getByRole('textbox', { name: /type a message/i }).first();
  116 |     await input.waitFor({ state: 'visible', timeout: 20000 });
  117 |     for (let i = 0; i < 12; i++) {
  118 |       await input.fill(`scroll restore message ${i}`);
  119 |       await page.keyboard.press('Enter');
  120 |     }
  121 |     await page.waitForTimeout(1500);
  122 | 
  123 |     const list = page.locator('[role="log"]:visible').first();
  124 |     const metrics = await list.evaluate((element) => ({
  125 |       scrollHeight: element.scrollHeight,
  126 |       clientHeight: element.clientHeight,
  127 |     }));
  128 |     expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight + 200);
  129 | 
  130 |     await list.evaluate((element) => {
  131 |       element.scrollTop = Math.floor(element.scrollHeight / 3);
  132 |       element.dispatchEvent(new Event('scroll'));
  133 |     });
  134 |     await page.waitForTimeout(500);
  135 |     const before = await list.evaluate((element) => element.scrollTop);
  136 |     expect(before).toBeGreaterThan(50);
  137 | 
  138 |     await page.getByTestId('chat-item-kurt').first().click();
  139 |     await page.waitForTimeout(800);
  140 |     await page.getByTestId('chat-item-katie').first().click();
  141 |     await page.waitForTimeout(1200);
  142 | 
  143 |     const restoredList = page.locator('[role="log"]:visible').first();
  144 |     const restored = await restoredList.evaluate((element) => element.scrollTop);
  145 |     expect(restored).toBeGreaterThan(50);
  146 |     expect(Math.abs(restored - before)).toBeLessThan(80);
  147 |   });
  148 | });
  149 | 
```