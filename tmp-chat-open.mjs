import { chromium, devices } from 'playwright';

const width = Number(process.argv[2] || 320);
const browser = await chromium.launch();
const context = await browser.newContext({
  ...devices['iPhone 13'],
  viewport: { width, height: 740 },
  storageState: 'tmp-state.json',
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('http://localhost:3002/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2500);
await page.getByRole('button', { name: 'Chat with Katie Rogers' }).click();
await page.waitForTimeout(1500);
await page.screenshot({ path: `tmp-chat-${width}.png` });

const metrics = await page.evaluate(() => {
  const vw = window.innerWidth;
  const out = [];
  const surfs = Array.from(document.querySelectorAll('.nova-chat-surface'));
  const surf = surfs.find((el) => el.getBoundingClientRect().width > 0) || surfs[0];
  surf?.querySelectorAll('*').forEach((el) => {
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    if (r.right > vw + 0.5 || r.left < -0.5) {
      out.push({
        tag: el.tagName.toLowerCase(),
        cls: (el.className || '').toString().slice(0, 90),
        text: (el.textContent || '').trim().slice(0, 60),
        left: Math.round(r.left),
        right: Math.round(r.right),
        width: Math.round(r.width),
      });
    }
  });
  return { vw, surfaceCount: surfs.length, surfRect: surf?.getBoundingClientRect().toJSON(), docScrollWidth: document.documentElement.scrollWidth, overflow: out.slice(0, 20) };
});
console.log(JSON.stringify({ width, metrics, errors }, null, 2));
await browser.close();
