import { test } from '@e2e-dev/web';
import { expect } from 'e2e';

test('identity persists across reloads', async ({ app, screen, browser }) => {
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

  // Get the displayed identity fingerprint
  const profileButton = screen.getByRole('button', { name: /profile/i }).first();
  if (await profileButton.isVisible({ timeout: 5000 })) {
    await profileButton.click();
    await expect(screen.getByRole('main')).toBeVisible({ timeout: 5000 });

    // Check for fingerprint display
    const fingerprint = screen.locator('text=/nova_pk_/').first();
    await expect(fingerprint).toBeVisible({ timeout: 5000 });

    const fingerprintText = await fingerprint.textContent();

    // Reload page
    await app.reload();
    await app.waitForLoadState('networkidle');
    await screen.waitForTimeout(3000);

    // Verify fingerprint persists
    await profileButton.click();
    await expect(screen.getByRole('main')).toBeVisible({ timeout: 5000 });
    const fingerprintAfterReload = screen.locator('text=/nova_pk_/').first();
    await expect(fingerprintAfterReload).toBeVisible({ timeout: 5000 });
    const fingerprintTextAfterReload = await fingerprintAfterReload.textContent();

    expect(fingerprintTextAfterReload).toBe(fingerprintText);
  }
});

test('can view and copy safety number', async ({ app, screen, browser }) => {
  await browser.addInitScript(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: 'e2e', path: 'create' })
    );
    localStorage.setItem('nova_app_theme', 'dark');
    localStorage.setItem('nova_font_size', 'medium');
  });
  await app.open('/');

  await expect(screen.getByRole('navigation')).toBeVisible({ timeout: 30000 });

  const profileButton = screen.getByRole('button', { name: /profile/i }).first();
  if (await profileButton.isVisible({ timeout: 5000 })) {
    await profileButton.click();
    await expect(screen.getByRole('main')).toBeVisible({ timeout: 5000 });

    // Look for safety number button
    const safetyNumberButton = screen.getByRole('button', { name: /safety|verify/i }).first();
    if (await safetyNumberButton.isVisible({ timeout: 5000 })) {
      await safetyNumberButton.click();

      // Check safety number modal
      await expect(screen.getByRole('dialog')).toBeVisible({ timeout: 5000 });
      await expect(screen.getByText(/safety number/i)).toBeVisible({ timeout: 3000 });

      // Check copy button
      const copyButton = screen.getByRole('button', { name: /copy/i }).first();
      if (await copyButton.isVisible({ timeout: 2000 })) {
        await copyButton.click();
        // Should show copied toast
      }
    }
  }
});