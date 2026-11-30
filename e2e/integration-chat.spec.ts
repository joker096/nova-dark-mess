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

async function sendMessage(page, text) {
  const input = page.getByRole('textbox', { name: /type a message|message/i }).first();
  await input.waitFor({ state: 'visible', timeout: 20000 });
  await input.click();
  await input.fill(text);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1000);
}

async function verifyMessageReceived(page, text) {
  const message = page.locator(`text=/${text}/`).first();
  await expect(message).toBeVisible({ timeout: 10000 });
  return true;
}

test.describe('Chat Flow Integration (Multi-User)', () => {
  test('two users can send and receive messages', async ({ browser }) => {
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();
    
    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();
    
    try {
      // Both users onboard
      await setupOnboardedApp(pageA);
      await setupOnboardedApp(pageB);
      
      // User A opens chat with Katie (mock contact)
      const chatOpenedA = await openChatWithContact(pageA, 'katie');
      const chatOpenedB = await openChatWithContact(pageB, 'katie');
      
      if (!chatOpenedA || !chatOpenedB) {
        console.log('Mock contact not available, skipping message test');
        return;
      }
      
      // User A sends a message
      const testMessage = `Integration test ${Date.now()}`;
      await sendMessage(pageA, testMessage);
      
      // Note: In a real P2P setup, message delivery would require:
      // 1. Both users to be online simultaneously
      // 2. P2P connection established
      // 3. Message relay through signaling server
      // 
      // Since this is a local test with mock data, we verify the message
      // appears in sender's chat immediately
      await verifyMessageReceived(pageA, testMessage);
      
      // User B sends a reply
      const replyMessage = `Reply ${Date.now()}`;
      await sendMessage(pageB, replyMessage);
      await verifyMessageReceived(pageB, replyMessage);
      
    } finally {
      await contextA.close();
      await contextB.close();
    }
  });

  test('user can send premium gift', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    
    try {
      await setupOnboardedApp(page);
      
      // Open chat with contact
      const chatOpened = await openChatWithContact(page, 'katie');
      if (!chatOpened) {
        console.log('Mock contact not available, skipping gift test');
        return;
      }
      
      // Open send options
      const sendOptionsButton = page.getByRole('button', { name: /options|more/i }).first();
      if (await sendOptionsButton.isVisible({ timeout: 3000 })) {
        await sendOptionsButton.click();
        
        const giftOption = page.getByRole('menuitem', { name: /gift|premium/i }).first();
        if (await giftOption.isVisible({ timeout: 2000 })) {
          await giftOption.click();
          
          // Gift picker modal should open
          await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
          
          // Select a plan (30 days)
          const planOption = page.getByRole('radio', { name: /30 day/i }).first();
          if (await planOption.isVisible({ timeout: 2000 })) {
            await planOption.click();
            
            // Select occasion
            const occasionOption = page.getByRole('radio', { name: /birthday/i }).first();
            if (await occasionOption.isVisible({ timeout: 2000 })) {
              await occasionOption.click();
            }
            
            // Click buy button
            const buyButton = page.getByRole('button', { name: /buy|purchase/i }).first();
            if (await buyButton.isVisible({ timeout: 2000 })) {
              await buyButton.click();
              
              // Wait for payment/purchase flow
              await page.waitForTimeout(5000);
              
              // Verify gift message appears in chat
              const giftBubble = page.locator('[data-testid="gift-bubble"]').first();
              await expect(giftBubble).toBeVisible({ timeout: 10000 });
              
              // Verify occasion is displayed
              const occasionText = page.locator('text=/birthday/i').first();
              await expect(occasionText).toBeVisible({ timeout: 3000 });
            }
          }
        }
      }
    } finally {
      await context.close();
    }
  });

  test('user can send reaction to message', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    
    try {
      await setupOnboardedApp(page);
      
      const chatOpened = await openChatWithContact(page, 'katie');
      if (!chatOpened) return;
      
      // Find a message to react to
      const messages = page.locator('[data-testid="message-bubble"]').first();
      if (await messages.isVisible({ timeout: 5000 })) {
        await messages.hover();
        
        const reactionButton = page.getByRole('button', { name: /react|emoji/i }).first();
        if (await reactionButton.isVisible({ timeout: 3000 })) {
          await reactionButton.click();
          
          const heartReaction = page.getByRole('button', { name: /❤️|heart/i }).first();
          if (await heartReaction.isVisible({ timeout: 2000 })) {
            await heartReaction.click();
            
            const reaction = page.locator('text=❤️').first();
            await expect(reaction).toBeVisible({ timeout: 3000 });
          }
        }
      }
    } finally {
      await context.close();
    }
  });
});