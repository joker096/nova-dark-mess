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

/**
 * Open a chat and wait until its message list is actually rendered.
 *
 * The app can still be booting when the list item is first clickable, and a
 * click that lands too early can be swallowed. Retry the navigation itself
 * (which is what a user would do) rather than the assertion.
 */
async function openChat(page: Page, testId = 'chat-item-katie') {
  // The chat screen hides the list while it is open; return to the list before
  // re-opening (which the second leg needs). On desktop the row is always
  // rendered, so this only costs a look at the page.
  const back = page.getByRole('button', { name: /back|назад/i }).first();
  if (await back.isVisible({ timeout: 1000 })) {
    await back.click();
    await page.waitForTimeout(400);
  }

  // Retry the whole navigation: the app renders its list with an entrance
  // animation and can also still be booting, so a single visibility check is
  // not a reliable gate. Each attempt is a real user action (clicking a row),
  // not a retry of an assertion.
  for (let attempt = 0; attempt < 3; attempt++) {
    const item = page.getByTestId(testId).first();
    await item.scrollIntoViewIfNeeded().catch(() => undefined);
    try {
      await expect(item).toBeVisible({ timeout: 20000 });
      await item.click();
      await expect(page.locator('[role="log"]:visible').first()).toBeVisible({ timeout: 60_000 });
      return;
    } catch {
      if (attempt === 2) throw new Error(`Chat ${testId} did not open`);
      await page.waitForTimeout(600);
    }
  }
}

test.describe('Quick reactions', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('long press opens the quick bar and slide-to-select applies the emoji', async ({ page }) => {
    await openChat(page);
    await page.waitForTimeout(1000);

    // The seeded conversation's last message is a voice note; its duration
    // label identifies it regardless of the virtualized row order. Press the
    // upper-left padding: the waveform in the middle of a voice bubble is an
    // interactive control, which intentionally suppresses the long-press
    // gesture.
    const bubble = page.locator('[data-testid^="bubble-"]:visible').filter({ hasText: '0:42' }).first();
    await expect(bubble).toBeVisible({ timeout: 10000 });
    const box = await bubble.boundingBox();
    expect(box).not.toBeNull();

    // Hold the bubble until the quick reaction bar appears under the finger.
    // The virtualized list can still be replacing its rows when the first
    // pointerdown lands, so try the gesture twice before giving up.
    const holdBubble = async () => {
      await page.mouse.move(box!.x + 12, box!.y + 12);
      await page.mouse.down();
      await page.waitForTimeout(250);
    };

    const quickReaction = page.locator('[data-quick-reaction]');
    await holdBubble();
    if ((await quickReaction.count()) === 0) {
      await page.mouse.up();
      await page.waitForTimeout(300);
      await holdBubble();
    }
    await expect(quickReaction.first()).toBeVisible({ timeout: 4000 });

    // Keep the same pointer down, slide up onto ❤️ and release: the drag
    // itself commits the reaction (no second tap).
    const heart = quickReaction.filter({ hasText: '❤️' }).first();
    const heartBox = await heart.boundingBox();
    expect(heartBox).not.toBeNull();
    await page.mouse.move(heartBox!.x + heartBox!.width / 2, heartBox!.y + heartBox!.height / 2, {
      steps: 10,
    });
    await page.mouse.up();

    // The reaction lands on the message: the picker closes and the hover
    // actions gain a heart row carrying the count. Matching the count is what
    // distinguishes the new pill from the seeded bubble's own heart control.
    await expect(quickReaction.first()).toBeHidden({ timeout: 3000 });
    await expect
      .poll(
        () =>
          page
            .locator('button[class*="px-2.5"]')
            .filter({ hasText: '❤️' })
            .filter({ hasText: /^\s*\d+\s*$/ })
            .count(),
        { timeout: 5000, intervals: [100, 250, 500] },
      )
      .toBeGreaterThan(0);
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

    // The preview offers trimming and discarding; the recorder is returned to
    // its idle state once the capture is discarded.
    await expect(page.getByText(/Trim video/i).first()).toBeVisible({ timeout: 20000 });
    await expect(page.getByRole('button', { name: 'Discard video recording' })).toBeVisible({
      timeout: 5000,
    });
    await page.getByRole('button', { name: 'Discard video recording' }).click();
    await expect(page.getByText(/Trim video/i).first()).toBeHidden({ timeout: 5000 });
  });
});

test.describe('Button overlap audit (Phase 9)', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  async function openChat(page: Page) {
    const back = page.getByRole('button', { name: /back|назад/i }).first();
    if (await back.isVisible({ timeout: 1000 })) {
      await back.click();
      await page.waitForTimeout(400);
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      const item = page.getByTestId('chat-item-katie').first();
      await item.scrollIntoViewIfNeeded().catch(() => undefined);
      try {
        await expect(item).toBeVisible({ timeout: 20000 });
        await item.click();
        await expect(page.locator('[role="log"]:visible').first()).toBeVisible({ timeout: 60_000 });
        return;
      } catch {
        if (attempt === 2) throw new Error('Chat did not open');
        await page.waitForTimeout(600);
      }
    }
  }

  test('no button overlap when attachment menu is open', async ({ page }) => {
    await openChat(page);
    await page.waitForTimeout(1200);

    const attach = page.getByRole('button', { name: 'Attach', exact: true }).first();
    await expect(attach).toBeVisible({ timeout: 10000 });
    await attach.click();

    const menu = page.getByRole('menu').first();
    await expect(menu).toBeVisible({ timeout: 5000 });

    // No overlapping buttons: composer row buttons should not be under the menu
    const composerRow = page.locator('[style*="z-index: 0"]').first();
    const overlaps = await page.evaluate((sel) => {
      const menuEl = document.querySelector(sel);
      if (!menuEl) return false;
      const menuRect = menuEl.getBoundingClientRect();
      const buttons = document.querySelectorAll('button');
      for (const btn of buttons) {
        const r = btn.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        if (cx >= menuRect.left && cx <= menuRect.right && cy >= menuRect.top && cy <= menuRect.bottom) {
          return true;
        }
      }
      return false;
    }, '[role="menu"]');

    expect(overlaps).toBeFalsy();
  });

  test('voice recording replaces mic button inline, no overlay', async ({ page }) => {
    await openChat(page);
    await page.waitForTimeout(1200);

    const attach = page.getByRole('button', { name: 'Attach', exact: true }).first();
    await expect(attach).toBeVisible({ timeout: 10000 });
    await attach.click();

    const voice = page.getByRole('button', { name: /voice/i }).first();
    await expect(voice).toBeVisible({ timeout: 5000 });
    await voice.click();

    // Recording should start inline, no full-screen z-[100] overlay
    const fullscreenOverlay = page.locator('fixed.z-\\[100\\], [style*="z-index: 100"]');
    await expect(fullscreenOverlay).toBeHidden({ timeout: 5000 });

    const stopButton = page.getByRole('button', { name: /stop recording|стоп/i }).first();
    await expect(stopButton).toBeVisible({ timeout: 10000 });

    const micButton = page.getByRole('button', { name: /voice|микрофон/i }).first();
    await expect(micButton).toBeHidden({ timeout: 5000 });
  });

  test('emoji bar hidden when attachment menu open', async ({ page }) => {
    await openChat(page);
    await page.waitForTimeout(1200);

    const attach = page.getByRole('button', { name: 'Attach', exact: true }).first();
    await expect(attach).toBeVisible({ timeout: 10000 });
    await attach.click();

    const emojiBtn = page.getByRole('button', { name: /react|эмоции/i }).first();
    await expect(emojiBtn).toBeVisible({ timeout: 5000 });
    await emojiBtn.click();

    const emojiBar = page.getByTestId('emoji-bar').first();
    await expect(emojiBar).toBeVisible({ timeout: 5000 });

    await attach.click();
    await expect(emojiBar).toBeHidden({ timeout: 5000 });
  });

  test('z-order correct on mobile viewport', async ({ page }, testInfo) => {
    test.skip(({ browserName }) => browserName !== 'chromium', 'mobile viewport test');
    await page.setViewportSize({ width: 375, height: 812 });
    await openChat(page);
    await page.waitForTimeout(1200);

    const attach = page.getByRole('button', { name: 'Attach', exact: true }).first();
    await attach.click();

    const menu = page.getByRole('menu').first();
    await expect(menu).toBeVisible({ timeout: 5000 });

    // Menu z-index should be above composer row
    const menuZ = await menu.evaluate((el) => {
      const s = window.getComputedStyle(el);
      return s.zIndex === 'auto' ? '0' : s.zIndex;
    });
    const composerZ = await page.locator('[data-testid="composer-row"]').evaluate((el) => {
      const s = window.getComputedStyle(el);
      return s.zIndex === 'auto' ? '0' : s.zIndex;
    });
    expect(Number(menuZ)).toBeGreaterThan(Number(composerZ));
  });
});

test.describe('Chat scroll restore', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('returns to the reading position after switching chats', async ({ page }) => {
    await openChat(page);

    const input = page.getByRole('textbox', { name: /type a message/i }).first();
    await input.waitFor({ state: 'visible', timeout: 30000 });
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

    // Move to a real reading position instead of the pinned top, switch to
    // another chat and back, and require the same offset to come back.
    await list.evaluate((element) => {
      element.scrollTop = Math.floor(element.scrollHeight / 3);
      element.dispatchEvent(new Event('scroll'));
    });
    await page.waitForTimeout(500);
    const before = await list.evaluate((element) => element.scrollTop);
    expect(before).toBeGreaterThan(50);

    await page.getByTestId('chat-item-kurt').first().click();
    await page.waitForTimeout(800);
    await openChat(page, 'chat-item-katie');

    const restoredList = page.locator('[role="log"]:visible').first();
    const restored = await restoredList.evaluate((element) => element.scrollTop);
    expect(restored).toBeGreaterThan(50);
    expect(Math.abs(restored - before)).toBeLessThan(80);
  });
});
