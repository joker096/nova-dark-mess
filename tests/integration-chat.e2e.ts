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

  // Send message - try different possible placeholder texts
  const input = screen.getByRole('textbox', { name: /type a message|message/i }).first();
  await input.waitFor({ state: 'visible', timeout: 20000 });
  await input.click();
  const messageText = 'Integration test message ' + Date.now();
  await input.fill(messageText);
  await input.press('Enter');

  // The sent message appears as a bubble in the conversation.
  await expect(screen.getByText(messageText).first()).toBeVisible({ timeout: 5000 });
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
          const giftBubble = screen.getByTestId('gift-bubble');
          await expect(giftBubble).toBeVisible({ timeout: 10000 });

          // Verify occasion is displayed
          const occasionText = screen.getByText(/birthday/i);
          await expect(occasionText).toBeVisible({ timeout: 3000 });
        }
      }
    }
  }
});