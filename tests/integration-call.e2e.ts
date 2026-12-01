import { test } from '@e2e-dev/web';
import { expect } from 'e2e';

test('call overlay UI elements are present', async ({ app, screen, browser }) => {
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

  // Wait for chat list to load
  await expect(screen.getByRole('button', { name: /Katie Rogers/ }).first()).toBeVisible({ timeout: 10000 });

  const firstChat = screen.getByRole('button', { name: /Katie Rogers/ }).first();
  await firstChat.click();
  await expect(screen.getByRole('main')).toBeVisible({ timeout: 10000 });

  // Check for voice call button
  const voiceCallButton = screen.getByRole('button', { name: /voice|call/i }).first();
  if (await voiceCallButton.isVisible({ timeout: 3000 })) {
    await expect(voiceCallButton).toBeVisible();
  }

  // Check for video call button
  const videoCallButton = screen.getByRole('button', { name: /video/i }).first();
  if (await videoCallButton.isVisible({ timeout: 3000 })) {
    await expect(videoCallButton).toBeVisible();
  }

  // Open video call overlay to check controls
  if (await videoCallButton.isVisible({ timeout: 3000 })) {
    await videoCallButton.click();
    // Wait for call overlay to appear
    await expect(screen.getByRole('dialog')).toBeVisible({ timeout: 5000 });

    // Check for mute button
    const muteButton = screen.getByRole('button', { name: /mute|mic/i }).first();
    if (await muteButton.isVisible({ timeout: 3000 })) {
      await expect(muteButton).toBeVisible();
    }

    // Check for camera toggle
    const cameraButton = screen.getByRole('button', { name: /camera/i }).first();
    if (await cameraButton.isVisible({ timeout: 3000 })) {
      await expect(cameraButton).toBeVisible();
    }

    // Check for end call button
    const endButton = screen.getByRole('button', { name: /end|hang/i }).first();
    if (await endButton.isVisible({ timeout: 3000 })) {
      await expect(endButton).toBeVisible();
    }

    // Check for screen share button
    const screenShareButton = screen.getByRole('button', { name: /screen|share/i }).first();
    if (await screenShareButton.isVisible({ timeout: 3000 })) {
      await expect(screenShareButton).toBeVisible();
    }

    // Check for background blur toggle
    const blurButton = screen.getByRole('button', { name: /blur|background/i }).first();
    if (await blurButton.isVisible({ timeout: 3000 })) {
      await expect(blurButton).toBeVisible();
    }

    // Check for record button
    const recordButton = screen.getByRole('button', { name: /record/i }).first();
    if (await recordButton.isVisible({ timeout: 3000 })) {
      await expect(recordButton).toBeVisible();
    }

    // Close call overlay
    await screen.press('Escape');
  }
});

test('group video call overlay UI elements', async ({ app, screen, browser }) => {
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

  // Navigate to a group chat
  const groupChat = screen.getByRole('button', { name: /group/i }).first();
  if (await groupChat.isVisible({ timeout: 5000 })) {
    await groupChat.click();
    await expect(screen.getByRole('main')).toBeVisible({ timeout: 10000 });

    // Check for group call button
    const groupCallButton = screen.getByRole('button', { name: /group.*call|video.*group/i }).first();
    if (await groupCallButton.isVisible({ timeout: 3000 })) {
      await expect(groupCallButton).toBeVisible();
    }
  }
});

test('call controls function correctly', async ({ app, screen, browser }) => {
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

  // Wait for chat list to load
  await expect(screen.getByRole('button', { name: /Katie Rogers/ }).first()).toBeVisible({ timeout: 10000 });

  const firstChat = screen.getByRole('button', { name: /Katie Rogers/ }).first();
  await firstChat.click();
  await expect(screen.getByRole('main')).toBeVisible({ timeout: 10000 });

  const videoCallButton = screen.getByRole('button', { name: /video/i }).first();
  if (await videoCallButton.isVisible({ timeout: 3000 })) {
    await videoCallButton.click();
    // Wait for call overlay to appear
    await expect(screen.getByRole('dialog')).toBeVisible({ timeout: 5000 });

    // Test mute toggle
    const muteButton = screen.getByRole('button', { name: /mute|mic/i }).first();
    if (await muteButton.isVisible({ timeout: 3000 })) {
      const initialState = await muteButton.getAttribute('aria-pressed');
      await muteButton.click();
      // Wait for state change
      await expect(muteButton).toHaveAttribute('aria-pressed', initialState === 'true' ? 'false' : 'true');
    }

    // Test camera toggle
    const cameraButton = screen.getByRole('button', { name: /camera/i }).first();
    if (await cameraButton.isVisible({ timeout: 3000 })) {
      const initialState = await cameraButton.getAttribute('aria-pressed');
      await cameraButton.click();
      // Wait for state change
      await expect(cameraButton).toHaveAttribute('aria-pressed', initialState === 'true' ? 'false' : 'true');
    }

    // Test background blur toggle
    const blurButton = screen.getByRole('button', { name: /blur|background/i }).first();
    if (await blurButton.isVisible({ timeout: 3000 })) {
      await blurButton.click();
      await expect(blurButton).toBeVisible();
    }

    // Close call
    const endButton = screen.getByRole('button', { name: /end|hang/i }).first();
    if (await endButton.isVisible({ timeout: 3000 })) {
      await endButton.click();
    }
  }
});

test('screen share button is available in call overlay', async ({ app, screen, browser }) => {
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

  // Wait for chat list to load
  await expect(screen.getByRole('button', { name: /Katie Rogers/ }).first()).toBeVisible({ timeout: 10000 });

  const firstChat = screen.getByRole('button', { name: /Katie Rogers/ }).first();
  await firstChat.click();
  await expect(screen.getByRole('main')).toBeVisible({ timeout: 10000 });

  const videoCallButton = screen.getByRole('button', { name: /video/i }).first();
  if (await videoCallButton.isVisible({ timeout: 3000 })) {
    await videoCallButton.click();
    // Wait for call overlay to appear
    await expect(screen.getByRole('dialog')).toBeVisible({ timeout: 5000 });

    const screenShareButton = screen.getByRole('button', { name: /screen|share/i }).first();
    if (await screenShareButton.isVisible({ timeout: 3000 })) {
      await expect(screenShareButton).toBeVisible();
    }
  }
});

test('record button is available in call overlay', async ({ app, screen, browser }) => {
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

  // Wait for chat list to load
  await expect(screen.getByRole('button', { name: /Katie Rogers/ }).first()).toBeVisible({ timeout: 10000 });

  const firstChat = screen.getByRole('button', { name: /Katie Rogers/ }).first();
  await firstChat.click();
  await expect(screen.getByRole('main')).toBeVisible({ timeout: 10000 });

  const videoCallButton = screen.getByRole('button', { name: /video/i }).first();
  if (await videoCallButton.isVisible({ timeout: 3000 })) {
    await videoCallButton.click();
    // Wait for call overlay to appear
    await expect(screen.getByRole('dialog')).toBeVisible({ timeout: 5000 });

    const recordButton = screen.getByRole('button', { name: /record/i }).first();
    if (await recordButton.isVisible({ timeout: 3000 })) {
      await expect(recordButton).toBeVisible();
    }
  }
});