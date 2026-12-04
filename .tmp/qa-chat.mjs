export default async function run(page, ui) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' }),
    );
    localStorage.setItem('nova_app_theme', 'dark');
    localStorage.setItem('nova_font_size', 'medium');
  });
  await page.goto('http://localhost:3000/');
  await page.getByTestId('chat-item-katie').first().waitFor({ timeout: 90000 });
  await page.getByTestId('chat-item-katie').first().click();
  await page.locator('[role="log"]').first().waitFor({ timeout: 90000 });
  await page.waitForTimeout(2500);

  // Scroll to the end so the newest voice note is visible.
  await page.evaluate(() => {
    const log = document.querySelector('[role="log"]');
    if (log) {
      log.scrollTop = log.scrollHeight;
      log.dispatchEvent(new Event('scroll'));
    }
  });
  await page.waitForTimeout(1200);

  const counts = await page.evaluate(() => ({
    bubbles: document.querySelectorAll('[data-testid^="bubble-"]').length,
    waveforms: document.querySelectorAll('[data-testid^="bubble-"] [role="button"][tabindex="0"]').length,
    videos: document.querySelectorAll('[data-testid^="bubble-"] video').length,
    consoleErrors: window.__qaErrors || [],
  }));
  await page.screenshot({ path: '.tmp/chat-bubbles.png', fullPage: false });
  return { ...counts, snapshot: (await ui.snapshot()).slice(0, 2500) };
}
