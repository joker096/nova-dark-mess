import { chromium, devices } from 'playwright';

const width = Number(process.argv[2] || 320);
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 13'], viewport: { width, height: 740 }, deviceScaleFactor: 1, storageState: 'tmp-state.json' });
const page = await context.newPage();
await page.goto('http://localhost:3002/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2000);
await page.getByRole('button', { name: 'Chat with Katie Rogers' }).click();
await page.waitForTimeout(1500);
await page.screenshot({ path: `tmp-flow-${width}-bottom.png` });

const scrolled = await page.evaluate(() => {
  const surf = Array.from(document.querySelectorAll('.nova-chat-surface')).find((el) => el.getBoundingClientRect().width > 0);
  const sc = Array.from(surf.querySelectorAll('*')).find((el) => { const s = getComputedStyle(el); return (s.overflowY === 'auto' || s.overflowY === 'scroll') && el.clientHeight > 100; });
  if (!sc) return false;
  sc.scrollTop = 0;
  return { scrollHeight: sc.scrollHeight, clientHeight: sc.clientHeight };
});
await page.waitForTimeout(600);
await page.screenshot({ path: `tmp-flow-${width}-top.png` });

// open search
const searchBtn = page.getByRole('button', { name: 'Search', exact: true });
if (await searchBtn.count()) {
  await searchBtn.first().click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `tmp-flow-${width}-search.png` });
  await page.keyboard.type('sunday');
  await page.waitForTimeout(700);
  await page.screenshot({ path: `tmp-flow-${width}-search-results.png` });
}

const scrollBtn = await page.evaluate(() => { const b = Array.from(document.querySelectorAll("button")).find((el) => (el.getAttribute("aria-label") || "").startsWith("Scroll to")); if (!b) return null; const r = b.getBoundingClientRect(); return { label: b.getAttribute("aria-label"), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; });
const issues = await page.evaluate(() => {
  const surf = Array.from(document.querySelectorAll('.nova-chat-surface')).find((el) => el.getBoundingClientRect().width > 0);
  const vw = window.innerWidth;
  const out = [];
  surf.querySelectorAll('main *, header *, [class*="chat-composer"] *').forEach((el) => {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || s.pointerEvents === 'none') return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    const isDecorative = s.filter || el.tagName === 'svg' || el.closest('svg') || s.position === 'absolute';
    if ((r.right > vw + 0.5 || r.left < -0.5) && !isDecorative) {
      out.push({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 70), text: (el.textContent || '').trim().slice(0, 40), left: Math.round(r.left), right: Math.round(r.right) });
    }
  });
  return { scrollHeightInfo: null, docScrollWidth: document.documentElement.scrollWidth, overflow: out.slice(0, 12) };
});
console.log(JSON.stringify({ width, scrolled, scrollBtn, issues }, null, 2));
await browser.close();
