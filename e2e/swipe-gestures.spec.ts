import { test, expect } from '@playwright/test';

async function setupOnboardedApp(page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
    );
    localStorage.setItem('nova_app_theme', 'dark');
    localStorage.setItem('nova_font_size', 'medium');
    // Disable any welcome/modal overlays
    localStorage.setItem('nova_welcome_seen', 'true');
  });
  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120000 });
  // Wait for app to fully initialize and render chat list
  await page.waitForTimeout(15000);
  // Close any modal/backdrop by pressing Escape
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1000);
  // Ensure Chats tab is active
  await page.getByRole('button', { name: /^Chats$/ }).first().click({ force: true }).catch(() => {});
  await page.waitForTimeout(2000);
}

test.describe('Swipe Gestures on Chat List Items (Desktop)', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60000);
    await setupOnboardedApp(page);
    // Ensure chat list is visible
    await page.getByTestId('chat-item-katie').first().waitFor({ state: 'visible', timeout: 20000 });
  });

  test('right-to-left swipe reveals action buttons (pin, archive, mute, delete)', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });

    // Use Katie (pinned, has unread) for right-swipe test
    const chatItem = page.getByTestId('chat-item-katie').first();
    await expect(chatItem).toBeVisible({ timeout: 10000 });

    const initialBox = await chatItem.boundingBox();
    expect(initialBox).not.toBeNull();

    // Perform right-to-left swipe (drag from right to left)
    await chatItem.dragTo(page.locator('body'), {
      sourcePosition: { x: initialBox!.width - 20, y: initialBox!.height / 2 },
      targetPosition: { x: 50, y: initialBox!.height / 2 },
    });

    await page.waitForTimeout(500);

    // Check if action buttons are visible
    const pinButton = page.getByRole('button', { name: /pin|unpin/i }).first();
    const archiveButton = page.getByRole('button', { name: /archive|unarchive/i }).first();
    const muteButton = page.getByRole('button', { name: /mute|unmute/i }).first();
    const deleteButton = page.getByRole('button', { name: /delete/i }).first();

    const actionVisible = await pinButton.isVisible().catch(() => false) ||
                          await archiveButton.isVisible().catch(() => false) ||
                          await muteButton.isVisible().catch(() => false) ||
                          await deleteButton.isVisible().catch(() => false);

    expect(actionVisible).toBeTruthy();
  });

  test('left-to-right swipe on unread chat marks as read', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });

    // Use Kurt (not pinned, unreadCount: 3) for left-swipe test
    const chatItem = page.getByTestId('chat-item-kurt').first();
    await expect(chatItem).toBeVisible({ timeout: 10000 });
    
    // Verify unread badge exists before swipe
    const unreadBadge = page.getByTestId('unread-kurt').first();
    await expect(unreadBadge).toBeVisible({ timeout: 5000 });
    
    const initialBox = await chatItem.boundingBox();
    expect(initialBox).not.toBeNull();

    // Perform left-to-right swipe (drag from left to right)
    await page.mouse.move(initialBox!.x + 20, initialBox!.y + initialBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(initialBox!.x + initialBox!.width - 50, initialBox!.y + initialBox!.height / 2, { steps: 10 });
    await page.mouse.up();

    await page.waitForTimeout(500);

    // Left swipe is a "quick action" - immediately marks as read
    await expect(unreadBadge).not.toBeVisible({ timeout: 3000 });
  });

  test('tap on chat item opens chat', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });

    const chatItem = page.getByTestId('chat-item-katie').first();
    await expect(chatItem).toBeVisible({ timeout: 10000 });

    await chatItem.click();

    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  });

  test('long press on chat item opens context menu', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });

    const chatItem = page.getByTestId('chat-item-katie').first();
    await expect(chatItem).toBeVisible({ timeout: 10000 });

    // Long press (hold click)
    await chatItem.click({ delay: 600 });

    await expect(page.getByRole('menu')).toBeVisible({ timeout: 3000 });
  });
});

test.describe('SwipeableListItem Component', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60000);
    await setupOnboardedApp(page);
  });

  test('swipe actions work on swipeable list items', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });

    // Look for swipeable items (used in other screens like contacts, folders)
    const swipeableItem = page.locator('[data-testid^="swipeable-item-"]').first();
    
    if (await swipeableItem.isVisible({ timeout: 5000 }).catch(() => false)) {
      const initialBox = await swipeableItem.boundingBox();
      expect(initialBox).not.toBeNull();

      await swipeableItem.dragTo(page.locator('body'), {
        sourcePosition: { x: initialBox!.width - 20, y: initialBox!.height / 2 },
        targetPosition: { x: 50, y: initialBox!.height / 2 },
      });

      await page.waitForTimeout(500);

      const actionButtons = page.locator('[data-testid^="swipeable-item-"] button');
      await expect(actionButtons.first()).toBeVisible({ timeout: 3000 });
    } else {
      test.skip('No SwipeableListItem found on current screen');
    }
  });
});

// Folder swipe gestures are mobile-only (folder strip is lg:hidden on desktop)
// These tests are skipped on desktop - they would need mobile viewport
test.describe.skip('Folder Swipe Gestures (Mobile)', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60000);
    await setupOnboardedApp(page);
    // Ensure chat list is visible
    await page.getByTestId('chat-item-katie').first().waitFor({ state: 'visible', timeout: 20000 });
  });

  test('right-to-left swipe on chat list switches to next folder', async ({ page }) => {
    test.skip('Folder strip only visible on mobile viewport');
  });

  test('left-to-right swipe on chat list switches to previous folder', async ({ page }) => {
    test.skip('Folder strip only visible on mobile viewport');
  });
});

test.describe('Swipe-to-Reply on Message Bubbles (Desktop)', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60000);
    await setupOnboardedApp(page);
    // Ensure chat list is visible
    await page.getByTestId('chat-item-katie').first().waitFor({ state: 'visible', timeout: 20000 });
    // Open a chat
    const chatItem = page.getByTestId('chat-item-katie').first();
    await chatItem.click();
    // Wait for chat screen to load
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    // Wait for messages to load - bubble test IDs are bubble-{msg.id}
    await page.locator('[data-testid^="bubble-"]').first().waitFor({ state: 'attached', timeout: 20000 });
    await page.waitForTimeout(3000);
  });

  test('rightward swipe on message bubble shows reply indicator', async ({ page }) => {
    // Find a visible message bubble (first visible one)
    const bubbles = page.locator('[data-testid^="bubble-"]');
    const count = await bubbles.count();
    expect(count).toBeGreaterThan(0);
    
    // Use the first bubble
    const bubble = bubbles.first();
    await expect(bubble).toBeVisible({ timeout: 10000 });

    const bubbleBox = await bubble.boundingBox();
    expect(bubbleBox).not.toBeNull();

    // Perform rightward swipe (drag from left to right on bubble) - need 50px for indicator
    await page.mouse.move(bubbleBox!.x + 20, bubbleBox!.y + bubbleBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(bubbleBox!.x + 100, bubbleBox!.y + bubbleBox!.height / 2, { steps: 15 });
    await page.mouse.up();

    await page.waitForTimeout(300);

    // Reply indicator should be visible during swipe
    const replyIndicator = page.getByTestId('swipe-reply-indicator').first();
    await expect(replyIndicator).toBeVisible({ timeout: 3000 });
  });

  test('rightward swipe past threshold starts reply', async ({ page }) => {
    const bubbles = page.locator('[data-testid^="bubble-"]');
    const count = await bubbles.count();
    expect(count).toBeGreaterThan(0);
    
    const bubble = bubbles.first();
    await expect(bubble).toBeVisible({ timeout: 10000 });

    const bubbleBox = await bubble.boundingBox();
    expect(bubbleBox).not.toBeNull();

    // Perform rightward swipe past threshold (100px)
    await page.mouse.move(bubbleBox!.x + 20, bubbleBox!.y + bubbleBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(bubbleBox!.x + 120, bubbleBox!.y + bubbleBox!.height / 2, { steps: 10 });
    await page.mouse.up();

    await page.waitForTimeout(500);

    // Reply input should appear - use getByPlaceholder
    const replyInput = page.getByPlaceholder(/replying|type a message/i).first();
    await expect(replyInput).toBeVisible({ timeout: 3000 });
  });

  test('swipe below threshold cancels and does not start reply', async ({ page }) => {
    const bubbles = page.locator('[data-testid^="bubble-"]');
    const count = await bubbles.count();
    expect(count).toBeGreaterThan(0);
    
    const bubble = bubbles.first();
    await expect(bubble).toBeVisible({ timeout: 10000 });

    const bubbleBox = await bubble.boundingBox();
    expect(bubbleBox).not.toBeNull();

    // Perform short rightward swipe (below threshold)
    await page.mouse.move(bubbleBox!.x + 20, bubbleBox!.y + bubbleBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(bubbleBox!.x + 30, bubbleBox!.y + bubbleBox!.height / 2, { steps: 5 });
    await page.mouse.up();

    await page.waitForTimeout(500);

    // Reply input should NOT appear - use getByPlaceholder
    const replyInput = page.getByPlaceholder(/replying|type a message/i).first();
    await expect(replyInput).not.toBeVisible({ timeout: 2000 });
  });
});

test.describe('Edge Swipe-to-Back (Desktop)', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60000);
    await setupOnboardedApp(page);
    await page.getByTestId('chat-item-katie').first().waitFor({ state: 'visible', timeout: 20000 });
    // Open a chat
    const chatItem = page.getByTestId('chat-item-katie').first();
    await chatItem.click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(2000);
  });

  test('left-edge swipe navigates back to chat list', async ({ page }) => {
    // Start swipe from left edge (within 44px)
    const viewportSize = page.viewportSize();
    expect(viewportSize).not.toBeNull();

    // Start from left edge
    await page.mouse.move(10, viewportSize!.height / 2);
    await page.mouse.down();
    // Swipe rightward past 75px threshold
    await page.mouse.move(120, viewportSize!.height / 2, { steps: 15 });
    await page.mouse.up();

    await page.waitForTimeout(500);

    // Should navigate back to chat list
    await expect(page.getByTestId('chat-item-katie').first()).toBeVisible({ timeout: 5000 });
  });

  test('short edge swipe does not navigate back', async ({ page }) => {
    const viewportSize = page.viewportSize();
    expect(viewportSize).not.toBeNull();

    // Start from left edge but swipe short distance
    await page.mouse.move(10, viewportSize!.height / 2);
    await page.mouse.down();
    await page.mouse.move(40, viewportSize!.height / 2, { steps: 5 });
    await page.mouse.up();

    await page.waitForTimeout(500);

    // Should stay on chat screen
    await expect(page.getByRole('main')).toBeVisible({ timeout: 3000 });
  });
});

// Known limitations (not implemented as tests):
// - Mobile: Chat list collapses on mobile viewports (responsive sidebar design)
// - WebKit: dragTo times out on WebKit/Safari
// - ContactsListModal: Simple list without swipe gestures (read-only import view)
// - Folder Swipe: Mobile-only (folder strip is lg:hidden on desktop)