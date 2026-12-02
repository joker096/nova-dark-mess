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

test.describe('Swipe Gestures on Chat List Items (Desktop)', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
    // Ensure chat list is visible
    await page.getByTestId('chat-item-katie').first().waitFor({ state: 'visible', timeout: 15000 });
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

// Known limitations (not implemented as tests):
// - Mobile: Chat list collapses on mobile viewports (responsive sidebar design)
// - WebKit: dragTo times out on WebKit/Safari
// - ContactsListModal: Simple list without swipe gestures (read-only import view)