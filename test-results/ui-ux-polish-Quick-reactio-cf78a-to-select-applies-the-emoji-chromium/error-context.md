# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui-ux-polish.spec.ts >> Quick reactions >> long press opens the quick bar and slide-to-select applies the emoji
- Location: e2e\ui-ux-polish.spec.ts:32:3

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  locator('button:has-text("❤️")')
Expected: 2
Received: 1
Timeout:  5000ms

Call log:
  - Expect "toHaveCount" locator('button:has-text("❤️")') with timeout 5000ms
  - waiting for locator('button:has-text("❤️")')
    14 × locator resolved to 1 element
       - unexpected value "1"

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
            - generic [ref=e153]:
              - generic [ref=e154]: DA
              - generic "Online" [ref=e155]
            - generic [ref=e156]:
              - generic [ref=e157]:
                - heading "Daniel Bowey" [level=2] [ref=e159]
                - generic [ref=e160]: 2 hours
              - paragraph [ref=e162]: "Charlotte : Are they still open at sunday? We can give them a visit."
      - main [active] [ref=e163]:
        - generic [ref=e165]:
          - generic [ref=e166]:
            - generic [ref=e167]:
              - button "Profile" [ref=e168] [cursor=pointer]:
                - img "Katie Rogers" [ref=e171]
              - generic [ref=e173]:
                - button "Katie Rogers Last seen 2 minutes ago" [ref=e174] [cursor=pointer]:
                  - generic [ref=e175]: Katie Rogers
                  - generic [ref=e177]: Last seen 2 minutes ago
                - tablist "Chat view" [ref=e178]:
                  - tab "Chat" [selected] [ref=e179] [cursor=pointer]
                  - tab "Gallery" [ref=e180] [cursor=pointer]:
                    - generic [ref=e186]: (11)
            - generic [ref=e187]:
              - button "Voice Call" [ref=e189] [cursor=pointer]
              - button "Video Call" [ref=e194] [cursor=pointer]
              - button "Search" [ref=e199] [cursor=pointer]
              - button "Pinned Messages" [ref=e204] [cursor=pointer]:
                - generic [aria-hidden] [ref=e210]: "3"
              - button "Reactions" [ref=e211] [cursor=pointer]
              - button "More Actions" [ref=e217] [cursor=pointer]
          - generic [ref=e223]: Today, 24 June
          - generic [ref=e226]:
            - generic [ref=e232]:
              - paragraph [ref=e233]: First message from Katie Rogers
              - paragraph [ref=e234]: You haven't chatted with Katie Rogers before and their encryption key isn't verified. Make sure this is the right person.
              - generic [ref=e235]:
                - button "Got it" [ref=e236] [cursor=pointer]
                - button "Verify contact" [ref=e237] [cursor=pointer]
            - log "Messages" [ref=e238]:
              - generic [ref=e240]:
                - generic [ref=e242]:
                  - generic [ref=e243]: NU
                  - generic [ref=e248] [cursor=pointer]:
                    - generic [ref=e249]:
                      - button "Reply to message" [ref=e250]
                      - button "Forward message" [ref=e254]
                      - button "Message actions" [ref=e257]
                    - generic [ref=e262]:
                      - generic [ref=e263]:
                        - paragraph [ref=e264]:
                          - generic [ref=e265]: Kyiv Independent Digest - summer series https://kyivindependent.com
                        - list "Link previews" [ref=e266]:
                          - generic [ref=e268]:
                            - generic [ref=e269]: kyivindependent.com
                            - heading "https://kyivindependent.com" [level=4] [ref=e275]
                            - generic [ref=e276]: https://kyivindependent.com
                      - generic [ref=e277]:
                        - generic [ref=e278]:
                          - button "Reply" [ref=e279]
                          - button "Edit" [ref=e284]
                        - generic [ref=e289]:
                          - generic [ref=e290]: 3 days ago
                          - generic "Sent" [ref=e291]
                - generic [ref=e296]:
                  - img "Katie Rogers" [ref=e300]
                  - generic [ref=e302] [cursor=pointer]:
                    - generic [ref=e303]:
                      - button "Reply to message" [ref=e304]
                      - button "Forward message" [ref=e308]
                      - button "Message actions" [ref=e311]
                    - generic [ref=e316]:
                      - generic [ref=e318]:
                        - button "Play Voice" [ref=e319]
                        - generic [ref=e323]:
                          - generic "Click to seek" [ref=e324]:
                            - button [ref=e325]
                            - button [ref=e327]
                            - button [ref=e329]
                            - button [ref=e331]
                            - button [ref=e333]
                            - button [ref=e335]
                            - button [ref=e337]
                            - button [ref=e339]
                            - button [ref=e341]
                            - button [ref=e343]
                            - button [ref=e345]
                            - button [ref=e347]
                            - button [ref=e349]
                            - button [ref=e351]
                            - button [ref=e353]
                            - button [ref=e355]
                            - button [ref=e357]
                            - button [ref=e359]
                            - button [ref=e361]
                            - button [ref=e363]
                          - generic [ref=e365]:
                            - generic [ref=e366]: 0:42
                            - generic [ref=e367]: 0:42
                      - generic [ref=e368]:
                        - generic [ref=e369]:
                          - button "Reply" [ref=e370]
                          - button "Add reaction" [ref=e375]
                        - generic [ref=e378]: Today at 18:20
                - generic [ref=e380]:
                  - generic [ref=e381]: NU
                  - generic [ref=e386] [cursor=pointer]:
                    - generic [ref=e387]:
                      - button "Reply to message" [ref=e388]
                      - button "Forward message" [ref=e392]
                      - button "Message actions" [ref=e395]
                    - generic [ref=e400]:
                      - generic [ref=e401]:
                        - button "Play Voice" [ref=e402]
                        - generic [ref=e406]:
                          - generic "Click to seek" [ref=e407]:
                            - button [ref=e408]
                            - button [ref=e410]
                            - button [ref=e412]
                            - button [ref=e414]
                            - button [ref=e416]
                            - button [ref=e418]
                            - button [ref=e420]
                            - button [ref=e422]
                            - button [ref=e424]
                            - button [ref=e426]
                            - button [ref=e428]
                            - button [ref=e430]
                            - button [ref=e432]
                            - button [ref=e434]
                            - button [ref=e436]
                            - button [ref=e438]
                            - button [ref=e440]
                            - button [ref=e442]
                            - button [ref=e444]
                            - button [ref=e446]
                          - generic [ref=e448]:
                            - generic [ref=e449]: 1:15
                            - generic [ref=e450]: 1:15
                      - generic [ref=e451]:
                        - button "Reply" [ref=e452]
                        - button "Voice Transcription" [ref=e457]
                        - generic [ref=e461]:
                          - generic [ref=e462]: Yesterday at 14:10
                          - generic "Sent" [ref=e463]
          - generic [ref=e468]:
            - button "Send options" [ref=e469] [cursor=pointer]
            - button "Attach" [ref=e473] [cursor=pointer]
            - generic [ref=e476]:
              - textbox "Type a message..." [ref=e477]
              - button "React" [ref=e478] [cursor=pointer]
            - button "Tap to record" [ref=e483] [cursor=pointer]
    - status [ref=e487]
    - alert [ref=e488]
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
  36  |     await page.waitForTimeout(1000);
  37  | 
  38  |     // Both the shared MessageBubble and the inline ChatScreen bubble carry a
  39  |     // `bubble-<id>` test id; the prefix keeps this selector independent of the
  40  |     // render path. Press the upper-left padding: the waveform in the middle of
  41  |     // a voice bubble is an interactive control, which intentionally suppresses
  42  |     // the long-press gesture.
  43  |     const bubbles = page.locator('[data-testid^="bubble-"]:visible');
  44  |     // The seeded conversation's last message is a voice note; its duration
  45  |     // label identifies it regardless of the virtualized row order.
  46  |     const bubble = bubbles.filter({ hasText: '0:42' }).first();
  47  |     await expect(bubble).toBeVisible({ timeout: 10000 });
  48  |     const box = await bubble.boundingBox();
  49  |     expect(box).not.toBeNull();
  50  | 
  51  |     // Hold the bubble until the quick reaction bar appears under the finger.
  52  |     // Hold in two beats: the first pointerdown must not be consumed by a row
  53  |     // that is still replacing itself while the list settles.
  54  |     await page.mouse.move(box!.x + 12, box!.y + 12);
  55  |     await page.mouse.down();
  56  |     await page.waitForTimeout(250);
  57  |     const quickReaction = page.locator('[data-quick-reaction]');
  58  |     await expect(quickReaction.first()).toBeVisible({ timeout: 4000 });
  59  |     if ((await quickReaction.count()) === 0) {
  60  |       await page.mouse.up();
  61  |       await page.mouse.move(box!.x + 12, box!.y + 12);
  62  |       await page.mouse.down();
  63  |       await expect(quickReaction.first()).toBeVisible({ timeout: 4000 });
  64  |     }
  65  | 
  66  |     // Keep the same pointer down, slide up onto ❤️ and release: the drag
  67  |     // itself commits the reaction (no second tap).
  68  |     const heart = quickReaction.filter({ hasText: '❤️' }).first();
  69  |     const heartBox = await heart.boundingBox();
  70  |     expect(heartBox).not.toBeNull();
  71  |     await page.mouse.move(heartBox!.x + heartBox!.width / 2, heartBox!.y + heartBox!.height / 2, {
  72  |       steps: 10,
  73  |     });
  74  |     await page.mouse.up();
  75  | 
  76  |     // The reaction lands on the message: the picker closes and the ❤️ reaction
  77  |     // row appears in the hover actions. The seeded voice bubble already has
  78  |     // its own ❤️ reply button, so the new row is the last match.
  79  |     await expect(quickReaction.first()).toBeHidden({ timeout: 3000 });
  80  |     const heartButtons = page.locator('button:has-text("❤️")');
> 81  |     await expect(heartButtons).toHaveCount(2, { timeout: 5000 });
      |                                ^ Error: expect(locator).toHaveCount(expected) failed
  82  |     await expect(heartButtons.last()).toHaveClass(/rounded-full/);
  83  |     await expect(heartButtons.last()).toContainText('❤️');
  84  |   });
  85  | });
  86  | 
  87  | test.describe('Video recording overlay', () => {
  88  |   // The fake camera/mic launch flags are only configured for Chromium projects.
  89  |   test.skip(({ browserName }) => browserName !== 'chromium', 'fake camera requires Chromium');
  90  |   test.use({ permissions: ['camera', 'microphone'] });
  91  | 
  92  |   test.beforeEach(async ({ page }) => {
  93  |     await setupOnboardedApp(page);
  94  |   });
  95  | 
  96  |   test('records in a portal overlay and offers trim handles in the preview', async ({ page }) => {
  97  |     await openChat(page);
  98  |     await page.waitForTimeout(1200);
  99  | 
  100 |     await page.getByRole('button', { name: 'Attach', exact: true }).first().click();
  101 |     await page.getByRole('button', { name: /Video Message/i }).first().click();
  102 | 
  103 |     const recordButton = page.getByRole('button', { name: /tap to record/i }).first();
  104 |     await expect(recordButton).toBeVisible({ timeout: 10000 });
  105 |     await recordButton.click();
  106 | 
  107 |     // The controls are teleported to a fixed portal, so the composer row never
  108 |     // changes size while capture is running.
  109 |     const portal = page.locator('#video-message-recording-portal');
  110 |     await expect(portal).toBeVisible({ timeout: 10000 });
  111 |     await expect(portal.getByText(/Recording|Locked/i).first()).toBeVisible({ timeout: 10000 });
  112 | 
  113 |     await portal.getByTitle('Stop and preview').click();
  114 | 
  115 |     await expect(page.getByRole('button', { name: 'Trim start' })).toBeVisible({ timeout: 15000 });
  116 |     await expect(page.getByRole('button', { name: 'Trim end' })).toBeVisible({ timeout: 5000 });
  117 |     await expect(page.getByText(/Trim video/i).first()).toBeVisible({ timeout: 5000 });
  118 | 
  119 |     await page.getByTitle('Discard video recording').click();
  120 |     await expect(page.getByRole('button', { name: 'Trim start' })).toBeHidden({ timeout: 5000 });
  121 |   });
  122 | });
  123 | 
  124 | test.describe('Chat scroll restore', () => {
  125 |   test.beforeEach(async ({ page }) => {
  126 |     await setupOnboardedApp(page);
  127 |   });
  128 | 
  129 |   test('returns to the reading position after switching chats', async ({ page }) => {
  130 |     await openChat(page);
  131 | 
  132 |     const input = page.getByRole('textbox', { name: /type a message/i }).first();
  133 |     await input.waitFor({ state: 'visible', timeout: 20000 });
  134 |     for (let i = 0; i < 12; i++) {
  135 |       await input.fill(`scroll restore message ${i}`);
  136 |       await page.keyboard.press('Enter');
  137 |     }
  138 |     await page.waitForTimeout(1500);
  139 | 
  140 |     const list = page.locator('[role="log"]:visible').first();
  141 |     const metrics = await list.evaluate((element) => ({
  142 |       scrollHeight: element.scrollHeight,
  143 |       clientHeight: element.clientHeight,
  144 |     }));
  145 |     expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight + 200);
  146 | 
  147 |     await list.evaluate((element) => {
  148 |       element.scrollTop = Math.floor(element.scrollHeight / 3);
  149 |       element.dispatchEvent(new Event('scroll'));
  150 |     });
  151 |     await page.waitForTimeout(500);
  152 |     const before = await list.evaluate((element) => element.scrollTop);
  153 |     expect(before).toBeGreaterThan(50);
  154 | 
  155 |     await page.getByTestId('chat-item-kurt').first().click();
  156 |     await page.waitForTimeout(800);
  157 |     await page.getByTestId('chat-item-katie').first().click();
  158 |     await page.waitForTimeout(1200);
  159 | 
  160 |     const restoredList = page.locator('[role="log"]:visible').first();
  161 |     const restored = await restoredList.evaluate((element) => element.scrollTop);
  162 |     expect(restored).toBeGreaterThan(50);
  163 |     expect(Math.abs(restored - before)).toBeLessThan(80);
  164 |   });
  165 | });
  166 | 
```