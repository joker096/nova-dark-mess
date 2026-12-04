import { chromium } from 'playwright';

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 200));
});

await page.addInitScript(() => {
  localStorage.setItem(
    'nova_onboarding_v1',
    JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' }),
  );
  localStorage.setItem('nova_app_theme', 'dark');
  localStorage.setItem('nova_font_size', 'medium');
});

await page.goto(process.env.QA_URL || 'http://localhost:3000/');
await page.waitForTimeout(10000);

const before = await page.evaluate(() => ({
  bodyText: document.body.innerText.slice(0, 400),
  katie: !!document.querySelector('[data-testid="chat-item-katie"]'),
  testids: [...document.querySelectorAll('[data-testid]')].slice(0, 15).map((e) => e.getAttribute('data-testid')),
}));
await page.screenshot({ path: '.tmp/chat-before.png' });

if (!before.katie) {
  await browser.close();
  console.log(JSON.stringify({ before, errors: errors.slice(0, 8) }, null, 2));
  process.exit(0);
}

await page.getByTestId('chat-item-katie').first().click();
await page.locator('[role="log"]').first().waitFor({ timeout: 120000 });
await page.waitForTimeout(3000);
await page.evaluate(() => {
  const log = document.querySelector('[role="log"]');
  if (log) {
    log.scrollTop = log.scrollHeight;
    log.dispatchEvent(new Event('scroll'));
  }
});
await page.waitForTimeout(800);
await page.evaluate(() => {
  document.getElementById('msg-kt-video-1')?.scrollIntoView({ block: 'center' });
});
await page.waitForTimeout(1500);

const info = await page.evaluate(() => {
  const bubbles = [...document.querySelectorAll('[data-testid^="bubble-"]')];
  const last = bubbles.at(-1);
  return {
    bubbles: bubbles.length,
    videos: document.querySelectorAll('[data-testid^="bubble-"] video').length,
    waveforms: document.querySelectorAll('[data-testid^="bubble-"] [role="button"][tabindex="0"]').length,
    lastText: last?.textContent?.slice(0, 160) ?? null,
    lastHtml: last?.outerHTML.slice(0, 800) ?? null,
  };
});

await page.screenshot({ path: '.tmp/chat-bubbles.png' });
await browser.close();
console.log(JSON.stringify({ ...info, errors: errors.slice(0, 8) }, null, 2));
