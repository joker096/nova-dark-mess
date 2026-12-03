import { chromium } from 'playwright';

const URL = 'http://127.0.0.1:4173/';
const runs = Number(process.env.RUNS ?? 5);

const browser = await chromium.launch();
const results = [];

for (let i = 0; i < runs; i++) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  await page.addInitScript(() => {
    window.__lt = { total: 0, count: 0, longest: 0 };
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          window.__lt.total += e.duration;
          window.__lt.count++;
          window.__lt.longest = Math.max(window.__lt.longest, e.duration);
        }
      }).observe({ entryTypes: ['longtask'] });
    } catch {}
  });

  const errors = [];
  const fonts = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('response', (r) => {
    if (r.url().endsWith('.woff2')) fonts.add(r.url().split('/').pop());
  });

  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(3000);

  const data = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    let js = 0;
    let font = 0;
    let css = 0;
    for (const r of performance.getEntriesByType('resource')) {
      const size = r.decodedBodySize || r.transferSize || 0;
      if (/\.js(\?|$)/.test(r.name)) js += size;
      if (/\.woff2(\?|$)/.test(r.name)) font += size;
      if (/\.css(\?|$)/.test(r.name)) css += size;
    }
    return {
      fcp: fcp ? Math.round(fcp.startTime) : null,
      dcl: Math.round(nav.domContentLoadedEventEnd),
      load: Math.round(nav.loadEventEnd),
      js: Math.round(js / 1024),
      font: Math.round(font / 1024),
      css: Math.round(css / 1024),
      longTasks: {
        total: Math.round(window.__lt.total),
        count: window.__lt.count,
        longest: Math.round(window.__lt.longest),
      },
    };
  });

  results.push({ ...data, fonts: [...fonts], errors });
  await context.close();
}

await browser.close();

const med = (arr) => {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

console.log(
  JSON.stringify(
    {
      runs: results.length,
      median: {
        fcp: med(results.map((r) => r.fcp)),
        dcl: med(results.map((r) => r.dcl)),
        load: med(results.map((r) => r.load)),
        jsKB: med(results.map((r) => r.js)),
        fontKB: med(results.map((r) => r.font)),
        cssKB: med(results.map((r) => r.css)),
        longTaskMs: med(results.map((r) => r.longTasks.total)),
        longTaskCount: med(results.map((r) => r.longTasks.count)),
        longestTaskMs: med(results.map((r) => r.longTasks.longest)),
      },
      fcpAll: results.map((r) => r.fcp),
      fonts: results[0]?.fonts ?? [],
      errors: [...new Set(results.flatMap((r) => r.errors))].slice(0, 5),
    },
    null,
    2
  )
);
