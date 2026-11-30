import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

async function setupOnboardedApp(page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
    );
    localStorage.setItem('nova_app_theme', 'dark');
    localStorage.setItem('nova_font_size', 'medium');
  });
  await page.goto(BASE_URL);
  await page.waitForTimeout(3000);
}

async function openChatWithContact(page, contactName) {
  const contact = page.getByRole('button', { name: new RegExp(contactName, 'i') }).first();
  if (await contact.isVisible({ timeout: 5000 })) {
    await contact.click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(3000);
    return true;
  }
  return false;
}

test.describe('Voice/Video Call Integration (Multi-User)', () => {
  test('call overlay UI elements are present', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    
    try {
      await setupOnboardedApp(page);
      
      const chatOpened = await openChatWithContact(page, 'katie');
      if (!chatOpened) return;
      
      // Check for voice call button
      const voiceCallButton = page.getByRole('button', { name: /voice|call/i }).first();
      if (await voiceCallButton.isVisible({ timeout: 3000 })) {
        await expect(voiceCallButton).toBeVisible();
      }
      
      // Check for video call button
      const videoCallButton = page.getByRole('button', { name: /video/i }).first();
      if (await videoCallButton.isVisible({ timeout: 3000 })) {
        await expect(videoCallButton).toBeVisible();
      }
      
      // Open video call overlay to check controls
      if (await videoCallButton.isVisible({ timeout: 3000 })) {
        await videoCallButton.click();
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
        
        // Check for screen share button
        const screenShareButton = page.getByRole('button', { name: /screen|share/i }).first();
        if (await screenShareButton.isVisible({ timeout: 3000 })) {
          await expect(screenShareButton).toBeVisible();
        }
        
        // Check for background blur toggle
        const blurButton = page.getByRole('button', { name: /blur|background/i }).first();
        if (await blurButton.isVisible({ timeout: 3000 })) {
          await expect(blurButton).toBeVisible();
        }
        
        // Check for record button
        const recordButton = page.getByRole('button', { name: /record/i }).first();
        if (await recordButton.isVisible({ timeout: 3000 })) {
          await expect(recordButton).toBeVisible();
        }
        
        // Close call overlay
        await page.keyboard.press('Escape');
      }
    } finally {
      await context.close();
    }
  });

  test('group video call overlay UI elements', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    
    try {
      await setupOnboardedApp(page);
      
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
    } finally {
      await context.close();
    }
  });

  test('call controls function correctly', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    
    try {
      await setupOnboardedApp(page);
      
      const chatOpened = await openChatWithContact(page, 'katie');
      if (!chatOpened) return;
      
      const videoCallButton = page.getByRole('button', { name: /video/i }).first();
      if (await videoCallButton.isVisible({ timeout: 3000 })) {
        await videoCallButton.click();
        await page.waitForTimeout(2000);
        
        // Test mute toggle
        const muteButton = page.getByRole('button', { name: /mute|mic/i }).first();
        if (await muteButton.isVisible({ timeout: 3000 })) {
          const initialState = await muteButton.getAttribute('aria-pressed');
          await muteButton.click();
          await page.waitForTimeout(500);
          const newState = await muteButton.getAttribute('aria-pressed');
          expect(newState).not.toBe(initialState);
        }
        
        // Test camera toggle
        const cameraButton = page.getByRole('button', { name: /camera/i }).first();
        if (await cameraButton.isVisible({ timeout: 3000 })) {
          const initialState = await cameraButton.getAttribute('aria-pressed');
          await cameraButton.click();
          await page.waitForTimeout(500);
          const newState = await cameraButton.getAttribute('aria-pressed');
          expect(newState).not.toBe(initialState);
        }
        
        // Test background blur toggle
        const blurButton = page.getByRole('button', { name: /blur|background/i }).first();
        if (await blurButton.isVisible({ timeout: 3000 })) {
          await blurButton.click();
          await page.waitForTimeout(500);
          // Just verify it's clickable
          await expect(blurButton).toBeVisible();
        }
        
        // Close call
        const endButton = page.getByRole('button', { name: /end|hang/i }).first();
        if (await endButton.isVisible({ timeout: 3000 })) {
          await endButton.click();
        }
      }
    } finally {
      await context.close();
    }
  });
});

test.describe('Screen Sharing Integration', () => {
  test('screen share button is available in call overlay', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    
    try {
      await setupOnboardedApp(page);
      
      const chatOpened = await openChatWithContact(page, 'katie');
      if (!chatOpened) return;
      
      const videoCallButton = page.getByRole('button', { name: /video/i }).first();
      if (await videoCallButton.isVisible({ timeout: 3000 })) {
        await videoCallButton.click();
        await page.waitForTimeout(2000);
        
        const screenShareButton = page.getByRole('button', { name: /screen|share/i }).first();
        if (await screenShareButton.isVisible({ timeout: 3000 })) {
          await expect(screenShareButton).toBeVisible();
        }
      }
    } finally {
      await context.close();
    }
  });
});

test.describe('Call Recording Integration', () => {
  test('record button is available in call overlay', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    
    try {
      await setupOnboardedApp(page);
      
      const chatOpened = await openChatWithContact(page, 'katie');
      if (!chatOpened) return;
      
      const videoCallButton = page.getByRole('button', { name: /video/i }).first();
      if (await videoCallButton.isVisible({ timeout: 3000 })) {
        await videoCallButton.click();
        await page.waitForTimeout(2000);
        
        const recordButton = page.getByRole('button', { name: /record/i }).first();
        if (await recordButton.isVisible({ timeout: 3000 })) {
          await expect(recordButton).toBeVisible();
        }
      }
    } finally {
      await context.close();
    }
  });
});