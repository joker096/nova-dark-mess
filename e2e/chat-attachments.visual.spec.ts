import { test, expect, type Page } from '@playwright/test';

/**
 * Appearance of non-text chat messages. These run with
 * `playwright.visual.config.ts` against the production build so the shared
 * attachment shell (voice, poll, video) cannot drift unnoticed.
 */
test.describe.configure({ mode: 'serial', timeout: 240_000 });

test.skip(({ browserName }) => browserName !== 'chromium', 'pixel baselines are chromium-only');

async function openKatieChat(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' }),
    );
    localStorage.setItem('nova_app_theme', 'dark');
    localStorage.setItem('nova_font_size', 'medium');
  });
  await page.goto('/');
  const item = page.getByTestId('chat-item-katie').first();
  await expect(item).toBeVisible({ timeout: 120_000 });
  await item.click();
  await expect(page.locator('[role="log"]:visible').first()).toBeVisible({ timeout: 120_000 });
  // ChatScreen restores/anchors the transcript after mount; let that settle so
  // it does not scroll the row away from under the screenshot.
  await page.waitForTimeout(3000);
}

/** The transcript is virtualized, so walk it until the row stays mounted. */
async function scrollToMessage(page: Page, messageId: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    for (let offset = 0; offset < 16_000; offset += 400) {
      const found = await page.evaluate(
        ([top, id]) => {
          const log = document.querySelector<HTMLElement>('[role="log"]');
          if (!log) return false;
          log.scrollTop = top;
          log.dispatchEvent(new Event('scroll'));
          return !!document.getElementById(id);
        },
        [offset, messageId] as const,
      );
      if (found) {
        await page.evaluate((id) => {
          document.getElementById(id)?.scrollIntoView({ block: 'center' });
        }, messageId);
        await page.waitForTimeout(800);
        const stillMounted = await page.evaluate(
          (id) => !!document.querySelector(`[data-testid="bubble-${id.slice(4)}"]`),
          messageId,
        );
        if (stillMounted) return;
        break;
      }
      await page.waitForTimeout(150);
    }
  }
  throw new Error(`Message ${messageId} was never mounted`);
}

test.beforeEach(async ({ page }) => {
  await openKatieChat(page);
});

test('voice note looks the same on both sides of the chat', async ({ page }) => {
  await scrollToMessage(page, 'msg-kt-voice-1');

  await expect(page.getByTestId('bubble-kt-voice-1')).toHaveScreenshot('voice-incoming.png', {
    animations: 'disabled',
    maxDiffPixelRatio: 0.02,
  });

  await scrollToMessage(page, 'msg-kt-voice-2');
  await expect(page.getByTestId('bubble-kt-voice-2')).toHaveScreenshot('voice-outgoing.png', {
    animations: 'disabled',
    maxDiffPixelRatio: 0.02,
  });
});

test('poll uses the shared attachment shell', async ({ page }) => {
  await scrollToMessage(page, 'msg-m9');
  await expect(page.getByTestId('bubble-m9')).toHaveScreenshot('poll.png', {
    animations: 'disabled',
    maxDiffPixelRatio: 0.02,
  });
});

test('sent video message uses the shared attachment shell', async ({ page }) => {
  await page.getByRole('button', { name: 'Attach', exact: true }).first().click();
  await page.getByRole('button', { name: /Video Message/i }).first().click();

  const recordButton = page.getByRole('button', { name: /tap to record/i }).first();
  await expect(recordButton).toBeVisible({ timeout: 20_000 });
  await recordButton.click();

  const portal = page.locator('#video-message-recording-portal');
  await expect(portal).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(1200);
  await portal.getByTitle('Stop and preview').click();

  await expect(page.getByText(/Trim video/i).first()).toBeVisible({ timeout: 30_000 });
  const sendButton = page.getByRole('button', { name: /^Send$/ }).last();
  // The preview stays disabled while the recording is finalized/trimmed.
  await expect(sendButton).toBeEnabled({ timeout: 30_000 });
  await sendButton.click();
  await expect(page.getByText(/Trim video/i).first()).toBeHidden({ timeout: 30_000 });

  // Both layouts stay mounted, so pin that a send never shows two visible copies.
  await expect(page.locator('[data-testid^="bubble-"]:visible:has(video)')).toHaveCount(1, {
    timeout: 30_000,
  });
  const videoBubble = page.locator('[data-testid^="bubble-"]:visible:has(video)').last();
  await expect(videoBubble).toBeVisible();
  await videoBubble.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.mouse.move(4, 4);
  // The floating action bar is absolutely positioned above the bubble; hide it
  // so the element screenshot is not clipped mid-icon. (CSSOM assignment, since
  // the app's CSP rejects injected <style> tags.)
  await page.evaluate(() => {
    document.querySelectorAll<HTMLElement>('[data-testid^="bubble-"] > div.absolute').forEach((el) => {
      el.style.visibility = 'hidden';
    });
  });
  await page.waitForTimeout(300);

  // The recorded frame is a fake-camera pattern; mask the media so the test
  // pins the bubble chrome (header, duration, footer, reactions) only.
  await expect(videoBubble).toHaveScreenshot('video-message.png', {
    animations: 'disabled',
    maxDiffPixelRatio: 0.02,
    mask: [videoBubble.locator('video')],
    maskColor: '#101116',
  });
});
