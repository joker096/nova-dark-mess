import { test, expect, type Page } from '@playwright/test';

async function setupOnboardedApp(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
    );
    localStorage.setItem('nova_app_theme', 'dark');
    localStorage.setItem('nova_font_size', 'medium');
  });
  await page.goto('/');
  await page.waitForTimeout(2500);
}

// The lazily loaded chat screen is a large dev-mode module; on a cold Vite
// transform it can take well over the default 30 s test budget to appear.
test.describe.configure({ timeout: 180_000 });

async function openChat(page: Page, testId = 'chat-item-katie') {
  await expect(page.getByRole('navigation')).toBeVisible({ timeout: 60000 });
  await page.getByTestId(testId).first().click();
  await expect(page.getByRole('main')).toBeVisible({ timeout: 60000 });
  await expect(page.locator('[role="log"]:visible').first()).toBeVisible({ timeout: 90000 });
}

test.describe('Quick reactions', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('long press opens the quick bar and slide-to-select applies the emoji', async ({ page }) => {
    await openChat(page);
    await page.waitForTimeout(1500);

    // Both the shared MessageBubble and the inline ChatScreen bubble carry a
    // `bubble-<id>` test id; the prefix keeps this selector independent of the
    // render path. Use a text bubble and press its top-left padding: the centre
    // of media/voice bubbles is an interactive control, which intentionally
    // suppresses the long-press gesture.
    const bubbles = page.locator('[data-testid^="bubble-"]:visible');
    const bubble = bubbles.filter({ hasText: 'Kyiv Independent Digest' }).first();
    await expect(bubble).toBeVisible({ timeout: 10000 });
    const box = await bubble.boundingBox();
    expect(box).not.toBeNull();

    // Hold on the bubble until the quick reaction bar appears under the finger.
    await page.mouse.move(box!.x + 16, box!.y + 16);
    await page.mouse.down();
    const quickReaction = page.locator('[data-quick-reaction]');
    await expect(quickReaction.first()).toBeVisible({ timeout: 3000 });

    // Keep the same pointer down, slide onto ❤️ and release: the drag itself
    // commits the reaction (no second tap).
    const heart = quickReaction.filter({ hasText: '❤️' }).first();
    const heartBox = await heart.boundingBox();
    expect(heartBox).not.toBeNull();
    await page.mouse.move(heartBox!.x + heartBox!.width / 2, heartBox!.y + heartBox!.height / 2, {
      steps: 6,
    });
    await page.mouse.up();

    await expect(
      page.getByRole('status').filter({ hasText: /Reacted|Removed reaction/ }).first(),
    ).toBeVisible({ timeout: 5000 });
    await expect(quickReaction.first()).toBeHidden({ timeout: 3000 });
  });
});

test.describe('Video recording overlay', () => {
  // The fake camera/mic launch flags are only configured for Chromium projects.
  test.skip(({ browserName }) => browserName !== 'chromium', 'fake camera requires Chromium');
  test.use({ permissions: ['camera', 'microphone'] });

  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('records in a portal overlay and offers trim handles in the preview', async ({ page }) => {
    await openChat(page);
    await page.waitForTimeout(1200);

    await page.getByRole('button', { name: 'Attach', exact: true }).first().click();
    await page.getByRole('button', { name: /Video Message/i }).first().click();

    const recordButton = page.getByRole('button', { name: /tap to record/i }).first();
    await expect(recordButton).toBeVisible({ timeout: 10000 });
    await recordButton.click();

    // The controls are teleported to a fixed portal, so the composer row never
    // changes size while capture is running.
    const portal = page.locator('#video-message-recording-portal');
    await expect(portal).toBeVisible({ timeout: 10000 });
    await expect(portal.getByText(/Recording|Locked/i).first()).toBeVisible({ timeout: 10000 });

    await portal.getByTitle('Stop and preview').click();

    await expect(page.getByRole('button', { name: 'Trim start' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: 'Trim end' })).toBeVisible({ timeout: 5000 });
    await expect(page.getByText(/Trim video/i).first()).toBeVisible({ timeout: 5000 });

    await page.getByTitle('Discard video recording').click();
    await expect(page.getByRole('button', { name: 'Trim start' })).toBeHidden({ timeout: 5000 });
  });
});

test.describe('Chat scroll restore', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('returns to the reading position after switching chats', async ({ page }) => {
    await openChat(page);

    const input = page.getByRole('textbox', { name: /type a message/i }).first();
    await input.waitFor({ state: 'visible', timeout: 20000 });
    for (let i = 0; i < 12; i++) {
      await input.fill(`scroll restore message ${i}`);
      await page.keyboard.press('Enter');
    }
    await page.waitForTimeout(1500);

    const list = page.locator('[role="log"]:visible').first();
    const metrics = await list.evaluate((element) => ({
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
    }));
    expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight + 200);

    await list.evaluate((element) => {
      element.scrollTop = Math.floor(element.scrollHeight / 3);
      element.dispatchEvent(new Event('scroll'));
    });
    await page.waitForTimeout(500);
    const before = await list.evaluate((element) => element.scrollTop);
    expect(before).toBeGreaterThan(50);

    await page.getByTestId('chat-item-kurt').first().click();
    await page.waitForTimeout(800);
    await page.getByTestId('chat-item-katie').first().click();
    await page.waitForTimeout(1200);

    const restoredList = page.locator('[role="log"]:visible').first();
    const restored = await restoredList.evaluate((element) => element.scrollTop);
    expect(restored).toBeGreaterThan(50);
    expect(Math.abs(restored - before)).toBeLessThan(80);
  });
});
