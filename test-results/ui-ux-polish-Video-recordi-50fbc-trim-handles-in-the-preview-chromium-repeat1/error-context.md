# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui-ux-polish.spec.ts >> Video recording overlay >> records in a portal overlay and offers trim handles in the preview
- Location: e2e\ui-ux-polish.spec.ts:130:3

# Error details

```
Test timeout of 180000ms exceeded.
```

```
Error: page.waitForTimeout: Target page, context or browser has been closed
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
  20  | /**
  21  |  * Open a chat and wait until its message list is actually rendered.
  22  |  *
  23  |  * The app can still be booting when the list item is first clickable, and a
  24  |  * click that lands too early can be swallowed. Retry the navigation itself
  25  |  * (which is what a user would do) rather than the assertion.
  26  |  */
  27  | async function openChat(page: Page, testId = 'chat-item-katie') {
  28  |   // The chat screen hides the list while it is open; return to the list before
  29  |   // re-opening (which the second leg needs). On desktop the row is always
  30  |   // rendered, so this only costs a look at the page.
  31  |   const back = page.getByRole('button', { name: /back|назад/i }).first();
  32  |   if (await back.isVisible({ timeout: 1000 })) {
  33  |     await back.click();
  34  |     await page.waitForTimeout(400);
  35  |   }
  36  | 
  37  |   // Retry the whole navigation: the app renders its list with an entrance
  38  |   // animation and can also still be booting, so a single visibility check is
  39  |   // not a reliable gate. Each attempt is a real user action (clicking a row),
  40  |   // not a retry of an assertion.
  41  |   for (let attempt = 0; attempt < 3; attempt++) {
  42  |     const item = page.getByTestId(testId).first();
  43  |     await item.scrollIntoViewIfNeeded().catch(() => undefined);
  44  |     try {
  45  |       await expect(item).toBeVisible({ timeout: 20000 });
  46  |       await item.click();
  47  |       await expect(page.locator('[role="log"]:visible').first()).toBeVisible({ timeout: 60_000 });
  48  |       return;
  49  |     } catch {
  50  |       if (attempt === 2) throw new Error(`Chat ${testId} did not open`);
> 51  |       await page.waitForTimeout(600);
      |                  ^ Error: page.waitForTimeout: Target page, context or browser has been closed
  52  |     }
  53  |   }
  54  | }
  55  | 
  56  | test.describe('Quick reactions', () => {
  57  |   test.beforeEach(async ({ page }) => {
  58  |     await setupOnboardedApp(page);
  59  |   });
  60  | 
  61  |   test('long press opens the quick bar and slide-to-select applies the emoji', async ({ page }) => {
  62  |     await openChat(page);
  63  |     await page.waitForTimeout(1000);
  64  | 
  65  |     // The seeded conversation's last message is a voice note; its duration
  66  |     // label identifies it regardless of the virtualized row order. Press the
  67  |     // upper-left padding: the waveform in the middle of a voice bubble is an
  68  |     // interactive control, which intentionally suppresses the long-press
  69  |     // gesture.
  70  |     const bubble = page.locator('[data-testid^="bubble-"]:visible').filter({ hasText: '0:42' }).first();
  71  |     await expect(bubble).toBeVisible({ timeout: 10000 });
  72  |     const box = await bubble.boundingBox();
  73  |     expect(box).not.toBeNull();
  74  | 
  75  |     // Hold the bubble until the quick reaction bar appears under the finger.
  76  |     // The virtualized list can still be replacing its rows when the first
  77  |     // pointerdown lands, so try the gesture twice before giving up.
  78  |     const holdBubble = async () => {
  79  |       await page.mouse.move(box!.x + 12, box!.y + 12);
  80  |       await page.mouse.down();
  81  |       await page.waitForTimeout(250);
  82  |     };
  83  | 
  84  |     const quickReaction = page.locator('[data-quick-reaction]');
  85  |     await holdBubble();
  86  |     if ((await quickReaction.count()) === 0) {
  87  |       await page.mouse.up();
  88  |       await page.waitForTimeout(300);
  89  |       await holdBubble();
  90  |     }
  91  |     await expect(quickReaction.first()).toBeVisible({ timeout: 4000 });
  92  | 
  93  |     // Keep the same pointer down, slide up onto ❤️ and release: the drag
  94  |     // itself commits the reaction (no second tap).
  95  |     const heart = quickReaction.filter({ hasText: '❤️' }).first();
  96  |     const heartBox = await heart.boundingBox();
  97  |     expect(heartBox).not.toBeNull();
  98  |     await page.mouse.move(heartBox!.x + heartBox!.width / 2, heartBox!.y + heartBox!.height / 2, {
  99  |       steps: 10,
  100 |     });
  101 |     await page.mouse.up();
  102 | 
  103 |     // The reaction lands on the message: the picker closes and the hover
  104 |     // actions gain a heart row carrying the count. Matching the count is what
  105 |     // distinguishes the new pill from the seeded bubble's own heart control.
  106 |     await expect(quickReaction.first()).toBeHidden({ timeout: 3000 });
  107 |     await expect
  108 |       .poll(
  109 |         () =>
  110 |           page
  111 |             .locator('button[class*="px-2.5"]')
  112 |             .filter({ hasText: '❤️' })
  113 |             .filter({ hasText: /^\s*\d+\s*$/ })
  114 |             .count(),
  115 |         { timeout: 5000, intervals: [100, 250, 500] },
  116 |       )
  117 |       .toBeGreaterThan(0);
  118 |   });
  119 | });
  120 | 
  121 | test.describe('Video recording overlay', () => {
  122 |   // The fake camera/mic launch flags are only configured for Chromium projects.
  123 |   test.skip(({ browserName }) => browserName !== 'chromium', 'fake camera requires Chromium');
  124 |   test.use({ permissions: ['camera', 'microphone'] });
  125 | 
  126 |   test.beforeEach(async ({ page }) => {
  127 |     await setupOnboardedApp(page);
  128 |   });
  129 | 
  130 |   test('records in a portal overlay and offers trim handles in the preview', async ({ page }) => {
  131 |     await openChat(page);
  132 |     await page.waitForTimeout(1200);
  133 | 
  134 |     await page.getByRole('button', { name: 'Attach', exact: true }).first().click();
  135 |     await page.getByRole('button', { name: /Video Message/i }).first().click();
  136 | 
  137 |     const recordButton = page.getByRole('button', { name: /tap to record/i }).first();
  138 |     await expect(recordButton).toBeVisible({ timeout: 10000 });
  139 |     await recordButton.click();
  140 | 
  141 |     // The controls are teleported to a fixed portal, so the composer row never
  142 |     // changes size while capture is running.
  143 |     const portal = page.locator('#video-message-recording-portal');
  144 |     await expect(portal).toBeVisible({ timeout: 10000 });
  145 |     await expect(portal.getByText(/Recording|Locked/i).first()).toBeVisible({ timeout: 10000 });
  146 | 
  147 |     await portal.getByTitle('Stop and preview').click();
  148 | 
  149 |     // The preview offers trimming and discarding; the recorder is returned to
  150 |     // its idle state once the capture is discarded.
  151 |     await expect(page.getByText(/Trim video/i).first()).toBeVisible({ timeout: 20000 });
```