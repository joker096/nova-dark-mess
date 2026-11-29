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
  const r = (el) => {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
  };
  const surfaces = Array.from(document.querySelectorAll('.nova-chat-surface')).map((el) => ({
    rect: r(el),
    keepalive: el.closest('[data-keepalive]')?.getAttribute('data-keepalive') ?? null,
    visibility: getComputedStyle(el).visibility,
  }));
  const surf = Array.from(document.querySelectorAll('.nova-chat-surface')).find((el) => el.getBoundingClientRect().width > 0);
  const composer = surf?.querySelector('.chat-composer');
  const list = surf?.querySelector('[class*="overflow-y"], .messages-scroll');
  const atBottom = document.elementFromPoint(window.innerWidth / 2, window.innerHeight - 130);
  const probe = document.createElement("div"); probe.className = "hidden"; document.body.appendChild(probe); const probeDisplay = getComputedStyle(probe).display; probe.remove();
  const tabs = surf?.querySelector("[aria-label=\"Chat view\"]");
  return {
    media: { inner: window.innerWidth, md: matchMedia("(min-width: 768px)").matches },
    tabs: tabs ? { rect: r(tabs), display: getComputedStyle(tabs).display, cls: tabs.className, rules: (() => { const out = []; for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch { continue; } const walk = (list) => { for (const rule of list) { if (rule.cssRules) walk(rule.cssRules); if (rule.selectorText) { try { if (tabs.matches(rule.selectorText) && rule.style.display) out.push(rule.selectorText + " => " + rule.style.display); } catch {} } } }; walk(rules); } return out.slice(0, 20); })() } : null,
    probeDisplay,
    surfaces,
    surfRect: r(surf),
    composer: r(composer),
    composerHTML: composer ? composer.outerHTML.slice(0, 300) : null,
    list: r(list),
    elementAboveNav: atBottom ? { tag: atBottom.tagName, cls: (atBottom.className || '').toString().slice(0, 80), text: (atBottom.textContent || '').slice(0, 40) } : null,
    navRects: Array.from(document.querySelectorAll('nav')).map((n) => r(n)),
  };
});
console.log(JSON.stringify({ width, info }, null, 2));
await page.screenshot({ path: `tmp-chat2-${width}.png`, fullPage: false });
await browser.close();
