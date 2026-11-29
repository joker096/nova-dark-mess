import { chromium, devices } from 'playwright';
const width = Number(process.argv[2] || 320);
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 13'], viewport: { width, height: 740 }, deviceScaleFactor: 1, storageState: 'tmp-state.json' });
const page = await context.newPage();
await page.goto('http://localhost:3002/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2000);
await page.getByRole('button', { name: 'Chat with Katie Rogers' }).click();
await page.waitForTimeout(1500);
const bubble = page.locator('[data-testid^="bubble-"]').last();
const box = await bubble.boundingBox();
if (box) {
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(800);
  await page.mouse.up();
  await page.waitForTimeout(500);
}
await page.screenshot({ path: `tmp-longpress-${width}.png` });
const info = await page.evaluate(() => {
  const surf = Array.from(document.querySelectorAll('.nova-chat-surface')).find((el) => el.getBoundingClientRect().width > 0);
  const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right) }; };
  const candidates = Array.from(surf.querySelectorAll('div')).filter((el) => /rounded-full|rounded-2xl/.test(String(el.className)) && el.querySelectorAll('button').length >= 5);
  return { picker: candidates.map((el) => rect(el)).slice(0, 3), docScrollWidth: document.documentElement.scrollWidth };
});
console.log(JSON.stringify({ width, info }, null, 2));
await browser.close();
