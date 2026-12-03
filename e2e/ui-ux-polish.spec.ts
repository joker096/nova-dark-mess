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

  test('long press opens the quick bar and slide-to-select applies the emoji', async ({
    page,
  }) => {
    await openChat(page);
    await page.waitForTimeout(1000);

    // Both the shared MessageBubble and the inline ChatScreen bubble carry a
    // `bubble-<id>` test id; the prefix keeps this selector independent of the
    // render path. Press the upper-left padding: the waveform in the middle of
    // a voice bubble is an interactive control, which intentionally suppresses
    // the long-press gesture.
    const bubbles = page.locator('[data-testid^="bubble-"]:visible');
    // The seeded conversation's last message is a voice note; its duration
    // label identifies it regardless of the virtualized row order.
    const bubble = bubbles.filter({ hasText: '0:42' }).first();
    await expect(bubble).toBeVisible({ timeout: 10000 });
    const box = await bubble.boundingBox();
    expect(box).not.toBeNull();

    // Hold the bubble until the quick reaction bar appears under the finger.
    // Hold in two beats: the first pointerdown must not be consumed by a row
    // that is still replacing itself while the list settles.
    await page.mouse.move(box!.x + 12, box!.y + 12);
    await page.mouse.down();
    await page.waitForTimeout(250);
    const quickReaction = page.locator('[data-quick-reaction]');
    await expect(quickReaction.first()).toBeVisible({ timeout: 4000 });
    if ((await quickReaction.count()) === 0) {
      await page.mouse.up();
      await page.mouse.move(box!.x + 12, box!.y + 12);
      await page.mouse.down();
      await expect(quickReaction.first()).toBeVisible({ timeout: 4000 });
    }

    // Keep the same pointer down, slide up onto ❤️ and release: the drag
    // itself commits the reaction (no second tap).
    const heart = quickReaction.filter({ hasText: '❤️' }).first();
    const heartBox = await heart.boundingBox();
    expect(heartBox).not.toBeNull();
    await page.mouse.move(heartBox!.x + heartBox!.width / 2, heartBox!.y + heartBox!.height / 2, {
      steps: 10,
    });
    await page.mouse.up();

    // The reaction lands on the message: the picker closes and the ❤️ reaction
    // row appears in the hover actions. The seeded voice bubble already has
    // its own ❤️ reply button, so the new row is the last match.
    await expect(quickReaction.first()).toBeHidden({ timeout: 3000 });
    const heartButtons = page.locator('button:has-text("❤️")');
    await expect(heartButtons).toHaveCount(2, { timeout: 5000 });
    await expect(heartButtons.last()).toHaveClass(/rounded-full/);
    await expect(heartButtons.last()).toContainText('❤️');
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
