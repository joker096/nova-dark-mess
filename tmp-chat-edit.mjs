import { chromium, devices } from 'playwright';
const width = Number(process.argv[2] || 320);
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 13'], viewport: { width, height: 740 }, deviceScaleFactor: 1, storageState: 'tmp-state.json' });
const page = await context.newPage();
await page.goto('http://localhost:3002/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2000);
await page.getByRole('button', { name: 'Chat with Katie Rogers' }).click();
await page.waitForTimeout(1500);
// Force the virtualized list to the top.
await page.evaluate(() => {
  const surf = Array.from(document.querySelectorAll('.nova-chat-surface')).find((el) => el.getBoundingClientRect().width > 0);
  const sc = Array.from(surf.querySelectorAll('*')).find((el) => { const s = getComputedStyle(el); return (s.overflowY === 'auto' || s.overflowY === 'scroll') && el.clientHeight > 100; });
  if (sc) sc.scrollTop = 0;
});
await page.waitForTimeout(800);

let found = false;
for (let i = 0; i < 30; i++) {
  const edit = page.getByRole('button', { name: 'Edit', exact: true });
  if (await edit.count()) { found = true; break; }
  await page.evaluate(() => {
    const surf = Array.from(document.querySelectorAll('.nova-chat-surface')).find((el) => el.getBoundingClientRect().width > 0);
    const sc = Array.from(surf.querySelectorAll('*')).find((el) => { const s = getComputedStyle(el); return (s.overflowY === 'auto' || s.overflowY === 'scroll') && el.clientHeight > 100; });
    if (sc) sc.scrollTop += 220;
  });
  await page.waitForTimeout(250);
}
const count = await page.getByRole('button', { name: 'Edit', exact: true }).count();
if (count) {
  await page.getByRole('button', { name: 'Edit', exact: true }).last().click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `tmp-mode-${width}-edit.png` });
  const ta = await page.evaluate(() => {
    const surf = Array.from(document.querySelectorAll('.nova-chat-surface')).find((el) => el.getBoundingClientRect().width > 0);
    const el = surf.querySelector('textarea');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right) };
  });
  console.log(JSON.stringify({ width, found, textarea: ta }, null, 2));
} else {
  console.log(JSON.stringify({ width, found, editButtons: 0 }));
}
await browser.close();
