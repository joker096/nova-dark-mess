import { test } from '@e2e-dev/web';
import { expect } from 'e2e';

test('discover Movie Catalog from primary navigation, install with consent, and start the bot', async ({ app, screen, browser }) => {
  await browser.addInitScript(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: 'e2e', path: 'create' }),
    );
  });
  await app.open('/');

  await screen.getByRole('button', { name: 'Bots' }).click();
  // Lazy-loaded bot directory can briefly show its loading shell; wait for
  // the actual Movie Catalog card before selecting the visible screen root.
  await expect(screen.getByText('Movie Catalog')).toBeVisible();
  const visibleDirectoryIndex = await browser.evaluate(() => {
    const candidates = Array.from(document.querySelectorAll('[data-testid="bots-directory-screen"]'));
    return candidates.findIndex((element) => {
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
    });
  });
  expect(visibleDirectoryIndex).toBeGreaterThanOrEqual(0);
  await expect(screen.getByTestId('bots-directory-screen').nth(visibleDirectoryIndex)).toBeVisible();
  await screen.getByTestId('movie-catalog-install').click();
  await expect(screen.getByTestId('bot-install-consent')).toBeVisible();
  await expect(screen.getByRole('switch', { name: 'Read messages' })).toHaveAttribute('aria-checked', 'true');
  await expect(screen.getByRole('switch', { name: 'Mention only' })).toHaveAttribute('aria-checked', 'true');
  await screen.getByTestId('bot-install-confirm').click();

  await screen.getByRole('button', { name: 'Open chat' }).click();
  const composer = screen.getByRole('textbox', 'Type a message...');
  await composer.fill('/start');
  await composer.press('Enter');

  await expect(screen.getByText(/Movie Catalog Bot/).first()).toBeVisible();
  await expect(screen.getByRole('button', { name: /Popular/ }).first()).toBeVisible();
});
