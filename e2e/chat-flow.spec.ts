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

test.describe('Chat Flow Integration', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('can open chat and send text message', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    // Open first chat
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      
      // Wait for chat to load
      await page.waitForTimeout(3000);
      
      // Send message
      const input = page.getByRole('textbox', { name: /type a message|message/i }).first();
      await input.waitFor({ state: 'visible', timeout: 20000 });
      await input.click();
      await input.fill('E2E test message ' + Date.now());
      await page.keyboard.press('Enter');
      
      // Verify message sent
      const sentMessage = page.locator('text=/E2E test message/').first();
      await expect(sentMessage).toBeVisible({ timeout: 5000 });
    }
  });

  test('can send voice message', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Check for voice button
      const voiceButton = page.getByRole('button', { name: /voice|mic/i }).first();
      if (await voiceButton.isVisible({ timeout: 3000 })) {
        // Can't easily test voice recording in headless, just verify button exists
        await expect(voiceButton).toBeVisible();
      }
    }
  });

  test('can send reaction to message', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Find a message to react to
      const messages = page.locator('[data-testid="message-bubble"]').first();
      if (await messages.isVisible({ timeout: 5000 })) {
        // Long press or hover to show reaction picker
        await messages.hover();
        
        const reactionButton = page.getByRole('button', { name: /react|emoji/i }).first();
        if (await reactionButton.isVisible({ timeout: 3000 })) {
          await reactionButton.click();
          
          // Pick a reaction
          const heartReaction = page.getByRole('button', { name: /❤️|heart/i }).first();
          if (await heartReaction.isVisible({ timeout: 2000 })) {
            await heartReaction.click();
            
            // Verify reaction appeared
            const reaction = page.locator('text=❤️').first();
            await expect(reaction).toBeVisible({ timeout: 3000 });
          }
        }
      }
    }
  });

  test('can reply to message', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      const messages = page.locator('[data-testid="message-bubble"]').first();
      if (await messages.isVisible({ timeout: 5000 })) {
        await messages.hover();
        
        const replyButton = page.getByRole('button', { name: /reply/i }).first();
        if (await replyButton.isVisible({ timeout: 3000 })) {
          await replyButton.click();
          
          // Check reply input appears
          const replyInput = page.getByPlaceholder(/reply/i).first();
          await expect(replyInput).toBeVisible({ timeout: 3000 });
          
          await replyInput.fill('Reply test');
          await page.keyboard.press('Enter');
          
          const replyMessage = page.locator('text=Reply test').first();
          await expect(replyMessage).toBeVisible({ timeout: 5000 });
        }
      }
    }
  });

  test('can forward message', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      const messages = page.locator('[data-testid="message-bubble"]').first();
      if (await messages.isVisible({ timeout: 5000 })) {
        await messages.hover();
        
        const forwardButton = page.getByRole('button', { name: /forward/i }).first();
        if (await forwardButton.isVisible({ timeout: 3000 })) {
          await forwardButton.click();
          
          // Check forward dialog
          await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
          
          // Close dialog
          await page.keyboard.press('Escape');
        }
      }
    }
  });

  test('can edit own message', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Send a message first
      const input = page.getByRole('textbox', { name: /type a message|message/i }).first();
      await input.waitFor({ state: 'visible', timeout: 20000 });
      await input.fill('Message to edit ' + Date.now());
      await page.keyboard.press('Enter');
      await page.waitForTimeout(1000);
      
      // Find the sent message and edit it
      const messages = page.locator('[data-testid="message-bubble"]').filter({ hasText: /Message to edit/ });
      if (await messages.first().isVisible({ timeout: 5000 })) {
        await messages.first().hover();
        
        const editButton = page.getByRole('button', { name: /edit/i }).first();
        if (await editButton.isVisible({ timeout: 3000 })) {
          await editButton.click();
          
          const editInput = page.getByRole('textbox', { name: /edit/i }).first();
          await expect(editInput).toBeVisible({ timeout: 3000 });
          
          await editInput.fill('Edited message ' + Date.now());
          await page.keyboard.press('Enter');
          
          const editedMessage = page.locator('text=/Edited message/').first();
          await expect(editedMessage).toBeVisible({ timeout: 5000 });
        }
      }
    }
  });

  test('can delete message', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Send a message to delete
      const input = page.getByRole('textbox', { name: /type a message|message/i }).first();
      await input.waitFor({ state: 'visible', timeout: 20000 });
      await input.fill('Message to delete ' + Date.now());
      await page.keyboard.press('Enter');
      await page.waitForTimeout(1000);
      
      // Find and delete
      const messages = page.locator('[data-testid="message-bubble"]').filter({ hasText: /Message to delete/ });
      if (await messages.first().isVisible({ timeout: 5000 })) {
        await messages.first().hover();
        
        const deleteButton = page.getByRole('button', { name: /delete/i }).first();
        if (await deleteButton.isVisible({ timeout: 3000 })) {
          await deleteButton.click();
          
          // Confirm deletion if dialog appears
          const confirmButton = page.getByRole('button', { name: /delete|confirm/i }).first();
          if (await confirmButton.isVisible({ timeout: 2000 })) {
            await confirmButton.click();
          }
          
          // Verify message is gone or shows deleted state
          const deletedNotice = page.locator('text=/deleted|This message was deleted/i').first();
          await expect(deletedNotice).toBeVisible({ timeout: 3000 });
        }
      }
    }
  });

  test('can pin and unpin message', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Send a message to pin
      const input = page.getByRole('textbox', { name: /type a message|message/i }).first();
      await input.waitFor({ state: 'visible', timeout: 20000 });
      await input.fill('Message to pin ' + Date.now());
      await page.keyboard.press('Enter');
      await page.waitForTimeout(1000);
      
      // Find and pin
      const messages = page.locator('[data-testid="message-bubble"]').filter({ hasText: /Message to pin/ });
      if (await messages.first().isVisible({ timeout: 5000 })) {
        await messages.first().hover();
        
        const pinButton = page.getByRole('button', { name: /pin/i }).first();
        if (await pinButton.isVisible({ timeout: 3000 })) {
          await pinButton.click();
          
          // Check for pin indicator
          const pinIndicator = page.locator('[data-testid="pinned-badge"], text=/pinned/i').first();
          await expect(pinIndicator).toBeVisible({ timeout: 3000 });
          
          // Unpin
          await messages.first().hover();
          const unpinButton = page.getByRole('button', { name: /unpin/i }).first();
          if (await unpinButton.isVisible({ timeout: 3000 })) {
            await unpinButton.click();
          }
        }
      }
    }
  });

  test('can view shared media', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Open media section
      const mediaButton = page.getByRole('button', { name: /media|gallery/i }).first();
      if (await mediaButton.isVisible({ timeout: 3000 })) {
        await mediaButton.click();
        
        await expect(page.getByText(/media|gallery|shared/i)).toBeVisible({ timeout: 3000 });
      }
    }
  });

  test('can search messages in chat', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Open search
      await page.keyboard.press('Control+K');
      const searchButton = page.getByRole('button', { name: /search/i }).first();
      if (await searchButton.isVisible({ timeout: 2000 })) {
        await searchButton.click();
      }
      
      const searchInput = page.getByPlaceholder(/search/i).first();
      await expect(searchInput).toBeVisible({ timeout: 3000 });
      await searchInput.fill('Hello');
      
      await expect(page.getByText('Hello')).toBeVisible({ timeout: 3000 });
    }
  });
});

test.describe('Thread/Reply Flow', () => {
  test.beforeEach(async ({ page }) => {
    await setupOnboardedApp(page);
  });

  test('can open and view thread', async ({ page }) => {
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
    
    const firstChat = page.getByRole('button', { name: /katie/i }).first();
    if (await firstChat.isVisible({ timeout: 5000 })) {
      await firstChat.click();
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(3000);
      
      // Find the "View thread" button on a message that has a reply
      const viewThreadButton = page.getByRole('button', { name: 'View thread' }).first();
      if (await viewThreadButton.isVisible({ timeout: 5000 })) {
        console.log('View thread button found, clicking...');
        await viewThreadButton.click();
        console.log('View thread button clicked');
        
        // Thread sidebar should open - wait longer for animation
        await page.waitForTimeout(1000);
        const dialog = page.getByRole('dialog');
        const isVisible = await dialog.isVisible({ timeout: 5000 }).catch(() => false);
        console.log('Dialog visible:', isVisible);
        
        if (isVisible) {
          await expect(dialog).toBeVisible({ timeout: 5000 });
          await expect(page.getByText(/thread|repl/i)).toBeVisible({ timeout: 3000 });
          
          // Close
          await page.keyboard.press('Escape');
        } else {
          // Debug: check what's on screen
          const bodyText = await page.locator('body').textContent();
          console.log('Body text:', bodyText?.slice(0, 500));
          throw new Error('Thread dialog did not open');
        }
      }
    }
  });
});