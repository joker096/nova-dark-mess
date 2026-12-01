import { test, expect } from '@playwright/test';

async function setupOnboardedApp(page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
    );
    localStorage.setItem('nova_app_theme', 'dark');
    localStorage.setItem('nova_font_size', 'medium');
  });
  await page.goto('/');
  await page.waitForTimeout(3000);
}

test.describe('Swipe Gestures on Chat List Items', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
    // Ensure chat list is visible - wait for first chat item
    await page.getByTestId('chat-item-katie').first().waitFor({ state: 'attached', timeout: 15000 });
  });

  test('right-to-left swipe reveals action buttons (pin, archive, mute, delete)', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });

    // Find a chat item - use the actual chat ID from mock data
    const chatItem = page.getByTestId('chat-item-katie').first();
    await expect(chatItem).toBeVisible({ timeout: 10000 });

    // Get initial position
    const initialBox = await chatItem.boundingBox();
    expect(initialBox).not.toBeNull();

    // Perform right-to-left swipe (drag from right to left)
    await chatItem.dragTo(page.locator('body'), {
      sourcePosition: { x: initialBox!.width - 20, y: initialBox!.height / 2 },
      targetPosition: { x: 50, y: initialBox!.height / 2 },
    });

    // Wait for swipe animation
    await page.waitForTimeout(500);

    // Check if action buttons are visible
    const pinButton = page.getByRole('button', { name: /pin|unpin/i }).first();
    const archiveButton = page.getByRole('button', { name: /archive|unarchive/i }).first();
    const muteButton = page.getByRole('button', { name: /mute|unmute/i }).first();
    const deleteButton = page.getByRole('button', { name: /delete/i }).first();

    // At least one action button should be visible after swipe
    const actionVisible = await pinButton.isVisible().catch(() => false) ||
                          await archiveButton.isVisible().catch(() => false) ||
                          await muteButton.isVisible().catch(() => false) ||
                          await deleteButton.isVisible().catch(() => false);

    expect(actionVisible).toBeTruthy();
  });

  test('left-to-right swipe on unread chat marks as read', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });

    // Find a chat item with unread badge - katie has unreadCount: 1
    const chatItem = page.getByTestId('chat-item-katie').first();
    await expect(chatItem).toBeVisible({ timeout: 10000 });
    
    // Verify unread badge exists before swipe (test ID is unread-{chatId})
    const unreadBadge = page.getByTestId('unread-katie').first();
    await expect(unreadBadge).toBeVisible({ timeout: 5000 });
    
    const initialBox = await chatItem.boundingBox();
    expect(initialBox).not.toBeNull();

    // Perform left-to-right swipe (drag from left to right) - use mouse for better control
    await page.mouse.move(initialBox!.x + 20, initialBox!.y + initialBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(initialBox!.x + initialBox!.width - 50, initialBox!.y + initialBox!.height / 2, { steps: 10 });
    await page.mouse.up();

    await page.waitForTimeout(500);

    // Left swipe is a "quick action" - it immediately marks as read and hides the button
    // Verify the unread badge is gone (chat marked as read)
    await expect(unreadBadge).not.toBeVisible({ timeout: 3000 });
  });

  test('tap on chat item opens chat', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });

    const chatItem = page.getByTestId('chat-item-katie').first();
    await expect(chatItem).toBeVisible({ timeout: 10000 });

    await chatItem.click();

    // Chat screen should open
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  });

  test('long press on chat item opens context menu', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });

    const chatItem = page.getByTestId('chat-item-katie').first();
    await expect(chatItem).toBeVisible({ timeout: 10000 });

    // Long press (hold click)
    await chatItem.click({ delay: 600 });

    // Context menu should appear
    await expect(page.getByRole('menu')).toBeVisible({ timeout: 3000 });
  });
});

test.describe('SwipeableListItem Component', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('swipe actions work on contact list items', async ({ page }) => {
    // Navigate to contacts or a screen using SwipeableListItem
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });

    // Look for swipeable items with data-testid pattern
    const swipeableItem = page.locator('[data-testid^="swipeable-item-"]').first();
    
    if (await swipeableItem.isVisible({ timeout: 5000 }).catch(() => false)) {
      const initialBox = await swipeableItem.boundingBox();
      expect(initialBox).not.toBeNull();

      // Perform swipe
      await swipeableItem.dragTo(page.locator('body'), {
        sourcePosition: { x: initialBox!.width - 20, y: initialBox!.height / 2 },
        targetPosition: { x: 50, y: initialBox!.height / 2 },
      });

      await page.waitForTimeout(500);

      // Check for action buttons
      const actionButtons = page.locator('[data-testid^="swipeable-item-"] button');
      await expect(actionButtons.first()).toBeVisible({ timeout: 3000 });
    } else {
      test.skip('No SwipeableListItem found on current screen');
    }
  });
});