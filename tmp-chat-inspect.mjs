import { chromium, devices } from 'playwright';

const width = Number(process.argv[2] || 320);
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 13'], viewport: { width, height: 740 }, storageState: 'tmp-state.json' });
const page = await context.newPage();
await page.goto('http://localhost:3002/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2000);
await page.getByRole('button', { name: 'Chat with Katie Rogers' }).click();
await page.waitForTimeout(1600);

const info = await page.evaluate(() => {
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
  };
  const surfs = Array.from(document.querySelectorAll('.nova-chat-surface'));
  const surf = surfs.find((el) => el.getBoundingClientRect().width > 0) || surfs[0];
  const header = surf?.querySelector('header');
  const headerKids = header
    ? Array.from(header.children).map((el) => ({
        tag: el.tagName,
        text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40),
        cls: (el.className || '').toString().slice(0, 60),
        rect: rect(el),
      }))
    : [];
  const composer = document.querySelector('.chat-composer');
  const bottomNav = document.querySelector('nav');
  const scrollers = Array.from(document.querySelectorAll('[data-testid^="bubble-"]')).slice(0, 3).map((b) => ({ text: (b.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60), rect: rect(b) }));
  const stack = [];
  for (let el = composer; el && el !== document.body; el = el.parentElement) {
    const s = getComputedStyle(el);
    stack.push({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 70), rect: rect(el), overflow: s.overflow, transform: s.transform, display: s.display });
  }
  return {
    text: (surf?.innerText || '').slice(0, 900),
    header: rect(header),
    headerKids,
    composer: rect(composer),
    composerStack: stack.slice(0, 8),
    bottomNav: rect(bottomNav),
    bubbles: scrollers,
    bodyScrollHeight: document.documentElement.scrollHeight,
  };
});
console.log(JSON.stringify({ width, info }, null, 2));
await browser.close();
