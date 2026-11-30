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

async function getUserFingerprint(page) {
  const profileButton = page.getByRole('button', { name: /profile/i }).first();
  if (await profileButton.isVisible({ timeout: 5000 })) {
    await profileButton.click();
    await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
    
    const fingerprint = page.locator('text=/nova_pk_/').first();
    await expect(fingerprint).toBeVisible({ timeout: 5000 });
    
    const fingerprintText = await fingerprint.textContent();
    await page.keyboard.press('Escape');
    return fingerprintText;
  }
  return null;
}

test.describe('Identity & Login Integration (Multi-User)', () => {
  test('two users can create identities and see each other', async ({ browser }) => {
    // Create two separate browser contexts for two users
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();
    
    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();
    
    try {
      // User A onboards
      await setupOnboardedApp(pageA);
      const fingerprintA = await getUserFingerprint(pageA);
      expect(fingerprintA).toBeTruthy();
      console.log('User A fingerprint:', fingerprintA);
      
      // User B onboards  
      await setupOnboardedApp(pageB);
      const fingerprintB = await getUserFingerprint(pageB);
      expect(fingerprintB).toBeTruthy();
      console.log('User B fingerprint:', fingerprintB);
      
      // Fingerprints should be different
      expect(fingerprintA).not.toBe(fingerprintB);
      
      // Both identities persist across reloads
      await pageA.reload();
      await pageA.waitForLoadState('networkidle');
      await pageA.waitForTimeout(3000);
      
      await pageB.reload();
      await pageB.waitForLoadState('networkidle');
      await pageB.waitForTimeout(3000);
      
      const fingerprintAAfterReload = await getUserFingerprint(pageA);
      const fingerprintBAfterReload = await getUserFingerprint(pageB);
      
      expect(fingerprintAAfterReload).toBe(fingerprintA);
      expect(fingerprintBAfterReload).toBe(fingerprintB);
      
    } finally {
      await contextA.close();
      await contextB.close();
    }
  });

  test('identity persists after browser restart', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    
    try {
      await setupOnboardedApp(page);
      const fingerprint = await getUserFingerprint(page);
      expect(fingerprint).toBeTruthy();
      
      // Close and reopen context (simulating browser restart)
      await context.close();
      
      const newContext = await browser.newContext();
      const newPage = await newContext.newPage();
      
      try {
        await setupOnboardedApp(newPage);
        const fingerprintAfterRestart = await getUserFingerprint(newPage);
        expect(fingerprintAfterRestart).toBe(fingerprint);
      } finally {
        await newContext.close();
      }
    } finally {
      // context already closed
    }
  });
});