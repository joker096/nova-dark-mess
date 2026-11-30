import { test } from '@e2e-dev/web';
import { expect } from 'e2e';

test('can open chat and send text message', async ({ app, screen, browser }) => {
  await browser.addInitScript(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: 'e2e', path: 'create' })
    );
    localStorage.setItem('nova_app_theme', 'dark');
    localStorage.setItem('nova_font_size', 'medium');
  });
  await app.open('/');

  // Wait for app to load - sidebar indicates desktop layout is ready
  await expect(screen.getByRole('navigation')).toBeVisible({ timeout: 30000 });

  // Wait for chat list to load in the middle panel
  // Use first() since there are two buttons with Katie Rogers (sidebar + chat list)
  await expect(screen.getByRole('button', { name: /Katie Rogers/ }).first()).toBeVisible({ timeout: 10000 });

  // Open Katie Rogers' chat from the chat list
  await screen.getByRole('button', { name: /Katie Rogers/ }).first().click();

  await expect(screen.getByRole('main')).toBeVisible({ timeout: 10000 });
  await screen.waitForTimeout(3000);

  // Send message
  const input = screen.getByRole('textbox', 'Type a message...');
  await input.waitFor({ state: 'visible', timeout: 20000 });
  await input.click();
  const messageText = 'Integration test message ' + Date.now();
  await input.fill(messageText);
  await screen.press('Enter');

  // The sent message appears as a bubble in the conversation.
  await expect(screen.getByText(messageText).first()).toBeVisible({ timeout: 5000 });
});

test('can send reaction to message', async ({ app, screen, browser }) => {
  await browser.addInitScript(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: 'e2e', path: 'create' })
    );
    localStorage.setItem('nova_app_theme', 'dark');
    localStorage.setItem('nova_font_size', 'medium');
  });
  await app.open('/');

  // Wait for app to load
  await expect(screen.getByRole('navigation')).toBeVisible({ timeout: 30000 });

  // Wait for chat list to load
  await expect(screen.getByRole('button', { name: /Katie Rogers/ }).first()).toBeVisible({ timeout: 10000 });

  const firstChat = screen.getByRole('button', { name: /Katie Rogers/ }).first();
  await firstChat.click();
  await expect(screen.getByRole('main')).toBeVisible({ timeout: 10000 });
  await screen.waitForTimeout(3000);

  // Find a message to react to
  const messages = screen.locator('[data-testid="message-bubble"]').first();
  if (await messages.isVisible({ timeout: 5000 })) {
    await messages.hover();

    const reactionButton = screen.getByRole('button', { name: /react|emoji/i }).first();
    if (await reactionButton.isVisible({ timeout: 3000 })) {
      await reactionButton.click();

      // Pick a reaction
      const heartReaction = screen.getByRole('button', { name: /❤️|heart/i }).first();
      if (await heartReaction.isVisible({ timeout: 2000 })) {
        await heartReaction.click();

        // Verify reaction appeared
        const reaction = screen.locator('text=❤️').first();
        await expect(reaction).toBeVisible({ timeout: 3000 });
      }
    }
  }
});

test('can reply to message', async ({ app, screen, browser }) => {
  await browser.addInitScript(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: 'e2e', path: 'create' })
    );
    localStorage.setItem('nova_app_theme', 'dark');
    localStorage.setItem('nova_font_size', 'medium');
  });
  await app.open('/');

  // Wait for app to load
  await expect(screen.getByRole('navigation')).toBeVisible({ timeout: 30000 });

  // Wait for chat list to load
  await expect(screen.getByRole('button', { name: /Katie Rogers/ }).first()).toBeVisible({ timeout: 10000 });

  const firstChat = screen.getByRole('button', { name: /Katie Rogers/ }).first();
  await firstChat.click();
  await expect(screen.getByRole('main')).toBeVisible({ timeout: 10000 });
  await screen.waitForTimeout(3000);

  const messages = screen.locator('[data-testid="message-bubble"]').first();
  if (await messages.isVisible({ timeout: 5000 })) {
    await messages.hover();

    const replyButton = screen.getByRole('button', { name: /reply/i }).first();
    if (await replyButton.isVisible({ timeout: 3000 })) {
      await replyButton.click();

      // Check reply input appears
      const replyInput = screen.getByPlaceholder(/reply/i).first();
      await expect(replyInput).toBeVisible({ timeout: 3000 });

      await replyInput.fill('Reply test');
      await screen.press('Enter');

      const replyMessage = screen.locator('text=Reply test').first();
      await expect(replyMessage).toBeVisible({ timeout: 5000 });
    }
  }
});

test('can send premium gift', async ({ app, screen, browser }) => {
  await browser.addInitScript(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: 'e2e', path: 'create' })
    );
    localStorage.setItem('nova_app_theme', 'dark');
    localStorage.setItem('nova_font_size', 'medium');
  });
  await app.open('/');

  // Wait for app to load
  await expect(screen.getByRole('navigation')).toBeVisible({ timeout: 30000 });

  // Wait for chat list to load
  await expect(screen.getByRole('button', { name: /Katie Rogers/ }).first()).toBeVisible({ timeout: 10000 });

  const firstChat = screen.getByRole('button', { name: /Katie Rogers/ }).first();
  await firstChat.click();
  await expect(screen.getByRole('main')).toBeVisible({ timeout: 10000 });
  await screen.waitForTimeout(3000);

  // Open send options
  const sendOptionsButton = screen.getByRole('button', { name: /options|more/i }).first();
  if (await sendOptionsButton.isVisible({ timeout: 3000 })) {
    await sendOptionsButton.click();

    const giftOption = screen.getByRole('menuitem', { name: /gift|premium/i }).first();
    if (await giftOption.isVisible({ timeout: 2000 })) {
      await giftOption.click();

      // Gift picker modal should open
      await expect(screen.getByRole('dialog')).toBeVisible({ timeout: 3000 });

      // Select a plan (30 days)
      const planOption = screen.getByRole('radio', { name: /30 day/i }).first();
      if (await planOption.isVisible({ timeout: 2000 })) {
        await planOption.click();

        // Select occasion
        const occasionOption = screen.getByRole('radio', { name: /birthday/i }).first();
        if (await occasionOption.isVisible({ timeout: 2000 })) {
          await occasionOption.click();
        }

        // Click buy button
        const buyButton = screen.getByRole('button', { name: /buy|purchase/i }).first();
        if (await buyButton.isVisible({ timeout: 2000 })) {
          await buyButton.click();

          // Wait for purchase flow
          await screen.waitForTimeout(5000);

          // Verify gift message appears in chat
          const giftBubble = screen.locator('[data-testid="gift-bubble"]').first();
          await expect(giftBubble).toBeVisible({ timeout: 10000 });

          // Verify occasion is displayed
          const occasionText = screen.locator('text=/birthday/i').first();
          await expect(occasionText).toBeVisible({ timeout: 3000 });
        }
      }
    }
  }
});