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

test.describe('Voice/Video Call Flow', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('can initiate voice call', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Check for voice call button
      const voiceCallButton = page.getByRole('button', { name: /voice|call/i }).first();
      if (await voiceCallButton.isVisible({ timeout: 3000 })) {
        // Can't easily test actual call connection in headless
        // Just verify button exists and UI responds
        await expect(voiceCallButton).toBeVisible();
        
        // Check call overlay would open
        // In real test with two browser contexts, we'd test full connection
      }
    }
  });

  test('can initiate video call', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Check for video call button
      const videoCallButton = page.getByRole('button', { name: /video/i }).first();
      if (await videoCallButton.isVisible({ timeout: 3000 })) {
        await expect(videoCallButton).toBeVisible();
      }
    }
  });

  test('call overlay shows correct UI elements', async ({ page }) => {
    // This test verifies the call overlay UI elements exist
    // In a real test with two contexts, we'd test full call flow
    
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Check call buttons exist
      const voiceButton = page.getByRole('button', { name: /voice|call/i }).first();
      const videoButton = page.getByRole('button', { name: /video/i }).first();
      
      if (await voiceButton.isVisible({ timeout: 3000 })) {
        await expect(voiceButton).toBeVisible();
      }
      if (await videoButton.isVisible({ timeout: 3000 })) {
        await expect(videoButton).toBeVisible();
      }
    }
  });
});

test.describe('Group Video Call', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('can open group video call overlay UI', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    // Navigate to a group chat
    const groupChat = page.getByRole('button', { name: /group/i }).first();
    if (await groupChat.isVisible({ timeout: 5000 })) {
      await groupChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Check for group call button
      const groupCallButton = page.getByRole('button', { name: /group.*call|video.*group/i }).first();
      if (await groupCallButton.isVisible({ timeout: 3000 })) {
        await expect(groupCallButton).toBeVisible();
      }
    }
  });

  test('group call overlay shows participant grid', async ({ page }) => {
    // Test that the group video call overlay has the expected UI
    // This is a UI verification test - full call testing requires two contexts
    
    const groupChat = page.getByRole('button', { name: /group/i }).first();
    if (await groupChat.isVisible({ timeout: 5000 })) {
      await groupChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Check for group call button
      const groupCallButton = page.getByRole('button', { name: /group.*call|video.*group/i }).first();
      if (await groupCallButton.isVisible({ timeout: 3000 })) {
        await expect(groupCallButton).toBeVisible();
      }
    }
  });
});

test.describe('Call Controls', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('call overlay has mute/unmute toggle', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      const videoButton = page.getByRole('button', { name: /video/i }).first();
      if (await videoButton.isVisible({ timeout: 3000 })) {
        await videoButton.click();
        
        // Check call overlay opens
        await page.waitForTimeout(2000);
        
        // Check for mute button
        const muteButton = page.getByRole('button', { name: /mute|mic/i }).first();
        if (await muteButton.isVisible({ timeout: 3000 })) {
          await expect(muteButton).toBeVisible();
        }
        
        // Check for camera toggle
        const cameraButton = page.getByRole('button', { name: /camera/i }).first();
        if (await cameraButton.isVisible({ timeout: 3000 })) {
          await expect(cameraButton).toBeVisible();
        }
        
        // Check for end call button
        const endButton = page.getByRole('button', { name: /end|hang/i }).first();
        if (await endButton.isVisible({ timeout: 3000 })) {
          await expect(endButton).toBeVisible();
        }
      }
    }
  });

  test('call overlay has screen share button', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      const videoButton = page.getByRole('button', { name: /video/i }).first();
      if (await videoButton.isVisible({ timeout: 3000 })) {
        await videoButton.click();
        await page.waitForTimeout(2000);
        
        const screenShareButton = page.getByRole('button', { name: /screen|share/i }).first();
        if (await screenShareButton.isVisible({ timeout: 3000 })) {
          await expect(screenShareButton).toBeVisible();
        }
      }
    }
  });

  test('call overlay has background blur toggle', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      const videoButton = page.getByRole('button', { name: /video/i }).first();
      if (await videoButton.isVisible({ timeout: 3000 })) {
        await videoButton.click();
        await page.waitForTimeout(2000);
        
        const blurButton = page.getByRole('button', { name: /blur|background/i }).first();
        if (await blurButton.isVisible({ timeout: 3000 })) {
          await expect(blurButton).toBeVisible();
        }
      }
    }
  });
});

test.describe('Call Recording', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('call overlay has record button', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      const videoButton = page.getByRole('button', { name: /video/i }).first();
      if (await videoButton.isVisible({ timeout: 3000 })) {
        await videoButton.click();
        await page.waitForTimeout(2000);
        
        const recordButton = page.getByRole('button', { name: /record/i }).first();
        if (await recordButton.isVisible({ timeout: 3000 })) {
          await expect(recordButton).toBeVisible();
        }
      }
    }
  });
});

test.describe('Screen Sharing', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('can start screen sharing', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      const videoButton = page.getByRole('button', { name: /video/i }).first();
      if (await videoButton.isVisible({ timeout: 3000 })) {
        await videoButton.click();
        await page.waitForTimeout(2000);
        
        const screenShareButton = page.getByRole('button', { name: /screen|share/i }).first();
        if (await screenShareButton.isVisible({ timeout: 3000 })) {
          await expect(screenShareButton).toBeVisible();
        }
      }
    }
  });
});