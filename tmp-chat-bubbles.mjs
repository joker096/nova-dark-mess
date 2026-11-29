import { chromium, devices } from 'playwright';
const width = Number(process.argv[2] || 320);
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 13'], viewport: { width, height: 740 }, deviceScaleFactor: 1, storageState: 'tmp-state.json' });
const page = await context.newPage();
await page.goto('http://localhost:3002/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2000);
await page.getByRole('button', { name: 'Chat with Katie Rogers' }).click();
await page.waitForTimeout(1600);
const info = await page.evaluate(() => {
  const surf = Array.from(document.querySelectorAll('.nova-chat-surface')).find((el) => el.getBoundingClientRect().width > 0);
  const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
  const bubbles = Array.from(surf.querySelectorAll('[data-testid^="bubble-"]')).map((el) => ({
    id: el.getAttribute('data-testid'),
    rect: rect(el),
    text: (el.innerText || '').replace(/\s+/g, ' ').slice(0, 70),
    color: getComputedStyle(el).color,
    fontSize: getComputedStyle(el).fontSize,
    html: el.outerHTML.slice(0, 220),
  })).filter((b) => b.rect.w > 0);
  const scrollers = Array.from(surf.querySelectorAll('*')).filter((el) => { const st = getComputedStyle(el); return st.overflowY === 'auto' || st.overflowY === 'scroll'; }).map((el) => rect(el)).slice(0, 3);
  return { bubbles: bubbles.slice(0, 6), scrollers, surface: rect(surf) };
});
console.log(JSON.stringify(info, null, 2));
await browser.close();
