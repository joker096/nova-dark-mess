import { chromium } from 'playwright';

const browser = await chromium.launch();
const context = await browser.newContext({ storageState: 'tmp-state.json', viewport: { width: 320, height: 740 }, deviceScaleFactor: 2 });
const page = await context.newPage();
await page.goto('http://localhost:3002/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2000);
await page.getByRole('button', { name: 'Chat with Katie Rogers' }).click();
await page.waitForTimeout(1500);

const info = await page.evaluate(() => {
  const surf = document.querySelector('.nova-chat-surface');
  const bubble = document.querySelector('[data-testid="bubble-m1"]');
  const chain = [];
  for (let el = bubble; el && el !== document.body; el = el.parentElement) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (s.display === 'none' || s.visibility === 'hidden' || r.width === 0 || r.height === 0 || s.opacity === '0' || s.transform !== 'none' || el.getAttribute('aria-hidden')) {
      chain.push({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 100), display: s.display, visibility: s.visibility, opacity: s.opacity, transform: s.transform, rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, ariaHidden: el.getAttribute('aria-hidden') });
    }
  }
  return {
    surf: surf ? { cls: surf.className, rect: surf.getBoundingClientRect().toJSON(), display: getComputedStyle(surf).display } : null,
    hiddenChain: chain,
    bodyTextStart: document.body.innerText.slice(0, 400),
  };
});
console.log(JSON.stringify(info, null, 2));
await page.screenshot({ path: 'tmp-chat-debug.png' });
await browser.close();
