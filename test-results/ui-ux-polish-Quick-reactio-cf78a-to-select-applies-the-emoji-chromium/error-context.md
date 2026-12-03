# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui-ux-polish.spec.ts >> Quick reactions >> long press opens the quick bar and slide-to-select applies the emoji
- Location: e2e\ui-ux-polish.spec.ts:32:3

# Error details

```
Error: expect(received).not.toBeNull()

Received: null
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - link "Skip to main content" [ref=e2] [cursor=pointer]:
    - /url: "#main-content"
  - generic [ref=e3]:
    - link "Skip to main content" [ref=e4] [cursor=pointer]:
      - /url: "#main-content"
    - generic [ref=e5]:
      - navigation "Main Navigation" [ref=e6]:
        - generic [ref=e7]:
          - button "Chats" [ref=e9] [cursor=pointer]:
            - generic [ref=e13]: "16"
          - button "Channels" [ref=e16] [cursor=pointer]
          - button "Folders" [ref=e19] [cursor=pointer]
        - button "Contacts" [ref=e23] [cursor=pointer]
        - generic [ref=e29]:
          - button "Settings" [ref=e30] [cursor=pointer]
          - button "Nova user (Online)" [ref=e34] [cursor=pointer]:
            - generic [ref=e35]: "NO"
            - generic "Premium active" [ref=e36]
      - generic [ref=e41]:
        - generic [ref=e42]:
          - heading "@nova_user" [level=1] [ref=e43]
          - generic [ref=e44]:
            - button "New Chat" [ref=e45] [cursor=pointer]
            - button "Menu" [ref=e51] [cursor=pointer]
        - generic:
          - generic:
            - searchbox "Search chats..."
            - generic: ⌘K
        - generic [ref=e58]:
          - button "Add Story" [ref=e59] [cursor=pointer]
          - button "Story from Melinda" [ref=e62] [cursor=pointer]:
            - generic [ref=e65]: "4"
            - generic [ref=e66]: Melinda
          - button "Story from Sergey" [ref=e69] [cursor=pointer]:
            - generic [ref=e72]: "3"
            - generic [ref=e73]: Sergey
          - button "Story from Veronika" [ref=e76] [cursor=pointer]:
            - generic [ref=e79]: "5"
            - generic [ref=e80]: Veronika
          - button "Story from Miles" [ref=e83] [cursor=pointer]:
            - generic [ref=e86]: "8"
            - generic [ref=e87]: Miles
        - generic [ref=e90]:
          - button "Chat with Katie Rogers" [ref=e92] [cursor=pointer]:
            - generic [ref=e93]: KA
            - generic [ref=e96]:
              - generic [ref=e97]:
                - heading "Katie Rogers" [level=2] [ref=e99]
                - generic [ref=e100]: 17 mins
              - paragraph [ref=e102]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Thailand Trip" [ref=e111] [cursor=pointer]:
            - generic [ref=e117]:
              - generic [ref=e118]:
                - heading "Thailand Trip" [level=2] [ref=e120]
                - generic [ref=e121]: 24 mins
              - paragraph [ref=e123]: Any chance to fo that tomorrow? We going hard, haha
          - button "Chat with Kurt Williamson" [ref=e125] [cursor=pointer]:
            - generic [ref=e126]: KU
            - generic [ref=e129]:
              - generic [ref=e130]:
                - heading "Kurt Williamson" [level=2] [ref=e132]
                - generic [ref=e133]: 38 mins
              - generic [ref=e134]:
                - paragraph [ref=e135]: "Charlotte : Are they still open at sunday? We can give them a visit."
                - generic [ref=e136]: "3"
          - button "Chat with Stacy Roberts" [ref=e139] [cursor=pointer]:
            - generic [ref=e140]: ST
            - generic [ref=e143]:
              - generic [ref=e144]:
                - heading "Stacy Roberts" [level=2] [ref=e146]
                - generic [ref=e147]: 40 mins
              - paragraph [ref=e149]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Daniel Bowey" [ref=e151] [cursor=pointer]:
            - generic [ref=e152]: DA
            - generic [ref=e155]:
              - generic [ref=e156]:
                - heading "Daniel Bowey" [level=2] [ref=e158]
                - generic [ref=e159]: 2 hours
              - paragraph [ref=e161]: "Charlotte : Are they still open at sunday? We can give them a visit."
      - main [ref=e162]:
        - generic [ref=e164]:
          - generic [ref=e165]:
            - generic [ref=e166]:
              - button "Profile" [ref=e167] [cursor=pointer]:
                - img "Katie Rogers" [ref=e170]
              - generic [ref=e172]:
                - button "Katie Rogers Last seen 2 minutes ago" [ref=e173] [cursor=pointer]:
                  - generic [ref=e174]: Katie Rogers
                  - generic [ref=e176]: Last seen 2 minutes ago
                - tablist "Chat view" [ref=e177]:
                  - tab "Chat" [selected] [ref=e178] [cursor=pointer]
                  - tab "Gallery" [ref=e179] [cursor=pointer]:
                    - generic [ref=e185]: (11)
            - generic [ref=e186]:
              - button "Voice Call" [ref=e188] [cursor=pointer]
              - button "Video Call" [ref=e193] [cursor=pointer]
              - button "Search" [ref=e198] [cursor=pointer]
              - button "Pinned Messages" [ref=e203] [cursor=pointer]:
                - generic [aria-hidden] [ref=e209]: "3"
              - button "Reactions" [ref=e210] [cursor=pointer]
              - button "More Actions" [ref=e216] [cursor=pointer]
          - generic [ref=e222]: Today, 24 June
          - generic [ref=e225]:
            - generic [ref=e231]:
              - paragraph [ref=e232]: First message from Katie Rogers
              - paragraph [ref=e233]: You haven't chatted with Katie Rogers before and their encryption key isn't verified. Make sure this is the right person.
              - generic [ref=e234]:
                - button "Got it" [ref=e235] [cursor=pointer]
                - button "Verify contact" [ref=e236] [cursor=pointer]
            - log "Messages" [ref=e237]:
              - generic [ref=e239]:
                - generic [ref=e241]:
                  - generic [ref=e242]: NU
                  - generic [ref=e247] [cursor=pointer]:
                    - generic [ref=e248]:
                      - button "Reply to message" [ref=e249]
                      - button "Forward message" [ref=e253]
                      - button "Message actions" [ref=e256]
                    - generic [ref=e261]:
                      - generic [ref=e262]:
                        - paragraph [ref=e263]:
                          - generic [ref=e264]: Kyiv Independent Digest - summer series https://kyivindependent.com
                        - list "Link previews" [ref=e265]:
                          - generic [ref=e267]:
                            - generic [ref=e268]: kyivindependent.com
                            - heading "https://kyivindependent.com" [level=4] [ref=e274]
                            - generic [ref=e275]: https://kyivindependent.com
                      - generic [ref=e276]:
                        - generic [ref=e277]:
                          - button "Reply" [ref=e278]
                          - button "Edit" [ref=e283]
                        - generic [ref=e288]:
                          - generic [ref=e289]: 3 days ago
                          - generic "Sent" [ref=e290]
                - generic [ref=e295]:
                  - img "Katie Rogers" [ref=e299]
                  - generic [ref=e301] [cursor=pointer]:
                    - generic [ref=e302]:
                      - button "Reply to message" [ref=e303]
                      - button "Forward message" [ref=e307]
                      - button "Message actions" [ref=e310]
                    - generic [ref=e315]:
                      - generic [ref=e317]:
                        - button "Play Voice" [ref=e318]
                        - generic [ref=e322]:
                          - generic "Click to seek" [ref=e323]:
                            - button [ref=e324]
                            - button [ref=e326]
                            - button [ref=e328]
                            - button [ref=e330]
                            - button [ref=e332]
                            - button [ref=e334]
                            - button [ref=e336]
                            - button [ref=e338]
                            - button [ref=e340]
                            - button [ref=e342]
                            - button [ref=e344]
                            - button [ref=e346]
                            - button [ref=e348]
                            - button [ref=e350]
                            - button [ref=e352]
                            - button [ref=e354]
                            - button [ref=e356]
                            - button [ref=e358]
                            - button [ref=e360]
                            - button [ref=e362]
                          - generic [ref=e364]:
                            - generic [ref=e365]: 0:42
                            - generic [ref=e366]: 0:42
                      - generic [ref=e367]:
                        - generic [ref=e368]:
                          - button "Reply" [ref=e369]
                          - button "Add reaction" [ref=e374]
                        - generic [ref=e377]: Today at 18:20
                - generic [ref=e379]:
                  - generic [ref=e380]: NU
                  - generic [ref=e385] [cursor=pointer]:
                    - generic [ref=e386]:
                      - button "Reply to message" [ref=e387]
                      - button "Forward message" [ref=e391]
                      - button "Message actions" [ref=e394]
                    - generic [ref=e399]:
                      - generic [ref=e400]:
                        - button "Play Voice" [ref=e401]
                        - generic [ref=e405]:
                          - generic "Click to seek" [ref=e406]:
                            - button [ref=e407]
                            - button [ref=e409]
                            - button [ref=e411]
                            - button [ref=e413]
                            - button [ref=e415]
                            - button [ref=e417]
                            - button [ref=e419]
                            - button [ref=e421]
                            - button [ref=e423]
                            - button [ref=e425]
                            - button [ref=e427]
                            - button [ref=e429]
                            - button [ref=e431]
                            - button [ref=e433]
                            - button [ref=e435]
                            - button [ref=e437]
                            - button [ref=e439]
                            - button [ref=e441]
                            - button [ref=e443]
                            - button [ref=e445]
                          - generic [ref=e447]:
                            - generic [ref=e448]: 1:15
                            - generic [ref=e449]: 1:15
                      - generic [ref=e450]:
                        - button "Reply" [ref=e451]
                        - button "Voice Transcription" [ref=e456]
                        - generic [ref=e460]:
                          - generic [ref=e461]: Yesterday at 14:10
                          - generic "Sent" [ref=e462]
          - generic [ref=e467]:
            - button "Send options" [ref=e468] [cursor=pointer]
            - button "Attach" [ref=e472] [cursor=pointer]
            - generic [ref=e475]:
              - textbox "Type a message..." [active] [ref=e476]
              - button "React" [ref=e477] [cursor=pointer]
            - button "Tap to record" [ref=e482] [cursor=pointer]
    - status [ref=e486]
    - alert [ref=e487]: "You: quick reaction target"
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
  32  |   test('long press opens the quick bar and slide-to-select applies the emoji', async ({
  33  |     page,
  34  |   }) => {
  35  |     await openChat(page);
  36  | 
  37  |     // Send a plain text message and use it as the gesture target: media and
  38  |     // link-preview bubbles contain interactive controls (play, open link) that
  39  |     // intentionally suppress long press.
  40  |     const input = page.getByRole('textbox', { name: /type a message/i }).first();
  41  |     await input.fill('quick reaction target');
  42  |     await page.keyboard.press('Enter');
  43  | 
  44  |     const bubble = page
  45  |       .locator('[data-testid^="bubble-"]:visible')
  46  |       .filter({ hasText: 'quick reaction target' })
  47  |       .last();
  48  |     await expect(bubble).toBeVisible({ timeout: 10000 });
  49  |     const box = await bubble.boundingBox();
> 50  |     expect(box).not.toBeNull();
      |                     ^ Error: expect(received).not.toBeNull()
  51  | 
  52  |     // Hold the lower-left padding until the quick reaction bar appears, then
  53  |     // keep the same pointer down and drag up onto ❤️ so the drag itself
  54  |     // commits the reaction (no second tap).
  55  |     await page.mouse.move(box!.x + 20, box!.y + box!.height - 14);
  56  |     await page.mouse.down();
  57  |     const quickReaction = page.locator('[data-quick-reaction]');
  58  |     await expect(quickReaction.first()).toBeVisible({ timeout: 3000 });
  59  | 
  60  |     const heart = quickReaction.filter({ hasText: '❤️' }).first();
  61  |     const heartBox = await heart.boundingBox();
  62  |     expect(heartBox).not.toBeNull();
  63  |     await page.mouse.move(heartBox!.x + heartBox!.width / 2, heartBox!.y + heartBox!.height / 2, {
  64  |       steps: 8,
  65  |     });
  66  |     await page.mouse.up();
  67  | 
  68  |     await expect(
  69  |       page.getByRole('status').filter({ hasText: /Reacted|Removed reaction/ }).first(),
  70  |     ).toBeVisible({ timeout: 5000 });
  71  |     await expect(quickReaction.first()).toBeHidden({ timeout: 3000 });
  72  |   });
  73  | });
  74  | 
  75  | test.describe('Video recording overlay', () => {
  76  |   // The fake camera/mic launch flags are only configured for Chromium projects.
  77  |   test.skip(({ browserName }) => browserName !== 'chromium', 'fake camera requires Chromium');
  78  |   test.use({ permissions: ['camera', 'microphone'] });
  79  | 
  80  |   test.beforeEach(async ({ page }) => {
  81  |     await setupOnboardedApp(page);
  82  |   });
  83  | 
  84  |   test('records in a portal overlay and offers trim handles in the preview', async ({ page }) => {
  85  |     await openChat(page);
  86  |     await page.waitForTimeout(1200);
  87  | 
  88  |     await page.getByRole('button', { name: 'Attach', exact: true }).first().click();
  89  |     await page.getByRole('button', { name: /Video Message/i }).first().click();
  90  | 
  91  |     const recordButton = page.getByRole('button', { name: /tap to record/i }).first();
  92  |     await expect(recordButton).toBeVisible({ timeout: 10000 });
  93  |     await recordButton.click();
  94  | 
  95  |     // The controls are teleported to a fixed portal, so the composer row never
  96  |     // changes size while capture is running.
  97  |     const portal = page.locator('#video-message-recording-portal');
  98  |     await expect(portal).toBeVisible({ timeout: 10000 });
  99  |     await expect(portal.getByText(/Recording|Locked/i).first()).toBeVisible({ timeout: 10000 });
  100 | 
  101 |     await portal.getByTitle('Stop and preview').click();
  102 | 
  103 |     await expect(page.getByRole('button', { name: 'Trim start' })).toBeVisible({ timeout: 15000 });
  104 |     await expect(page.getByRole('button', { name: 'Trim end' })).toBeVisible({ timeout: 5000 });
  105 |     await expect(page.getByText(/Trim video/i).first()).toBeVisible({ timeout: 5000 });
  106 | 
  107 |     await page.getByTitle('Discard video recording').click();
  108 |     await expect(page.getByRole('button', { name: 'Trim start' })).toBeHidden({ timeout: 5000 });
  109 |   });
  110 | });
  111 | 
  112 | test.describe('Chat scroll restore', () => {
  113 |   test.beforeEach(async ({ page }) => {
  114 |     await setupOnboardedApp(page);
  115 |   });
  116 | 
  117 |   test('returns to the reading position after switching chats', async ({ page }) => {
  118 |     await openChat(page);
  119 | 
  120 |     const input = page.getByRole('textbox', { name: /type a message/i }).first();
  121 |     await input.waitFor({ state: 'visible', timeout: 20000 });
  122 |     for (let i = 0; i < 12; i++) {
  123 |       await input.fill(`scroll restore message ${i}`);
  124 |       await page.keyboard.press('Enter');
  125 |     }
  126 |     await page.waitForTimeout(1500);
  127 | 
  128 |     const list = page.locator('[role="log"]:visible').first();
  129 |     const metrics = await list.evaluate((element) => ({
  130 |       scrollHeight: element.scrollHeight,
  131 |       clientHeight: element.clientHeight,
  132 |     }));
  133 |     expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight + 200);
  134 | 
  135 |     await list.evaluate((element) => {
  136 |       element.scrollTop = Math.floor(element.scrollHeight / 3);
  137 |       element.dispatchEvent(new Event('scroll'));
  138 |     });
  139 |     await page.waitForTimeout(500);
  140 |     const before = await list.evaluate((element) => element.scrollTop);
  141 |     expect(before).toBeGreaterThan(50);
  142 | 
  143 |     await page.getByTestId('chat-item-kurt').first().click();
  144 |     await page.waitForTimeout(800);
  145 |     await page.getByTestId('chat-item-katie').first().click();
  146 |     await page.waitForTimeout(1200);
  147 | 
  148 |     const restoredList = page.locator('[role="log"]:visible').first();
  149 |     const restored = await restoredList.evaluate((element) => element.scrollTop);
  150 |     expect(restored).toBeGreaterThan(50);
```