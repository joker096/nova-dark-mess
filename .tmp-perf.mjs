import { chromium } from 'playwright';

const url = process.argv[2] ?? 'http://127.0.0.1:4173/';
const runs = Number(process.argv[3] ?? 5);
const browser = await chromium.launch();
const results = [];

for (let i = 0; i < runs; i++) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 160));
  });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + String(e).slice(0, 160)));
  const failed = [];
  page.on('requestfailed', (r) => failed.push(r.url().split('/').pop()));

  await cdp.send('Network.enable');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(() => {
    window.__long = [];
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__long.push(Math.round(e.duration));
    }).observe({ entryTypes: ['longtask'] });
  });

  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  const data = await page.evaluate(async () => {
    await new Promise((r) => setTimeout(r, 4000));
    const nav = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    const js = performance
      .getEntriesByType('resource')
      .filter((r) => r.name.endsWith('.js') || r.initiatorType === 'script');
    return {
      fcp: fcp ? Math.round(fcp.startTime) : null,
      dcl: Math.round(nav.domContentLoadedEventEnd),
      jsFiles: js.length,
      jsDecodedKB: Math.round(js.reduce((a, r) => a + (r.decodedBodySize || 0), 0) / 1024),
      heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
      longtasks: window.__long,
      text: document.body.innerText.slice(0, 60).replace(/\s+/g, ' '),
    };
  });
  results.push({ ...data, errors, failed });
  await ctx.close();
}

const med = (xs) => {
  const v = xs.filter((x) => typeof x === 'number').sort((a, b) => a - b);
  return v.length ? v[Math.floor(v.length / 2)] : null;
};
console.log(
  JSON.stringify(
    {
      runs: results.map((r) => ({ fcp: r.fcp, dcl: r.dcl, jsFiles: r.jsFiles, jsDecodedKB: r.jsDecodedKB, heapMB: r.heapMB, longtasksMs: r.longtasks.reduce((a, b) => a + b, 0) })),
      median: {
        fcp: med(results.map((r) => r.fcp)),
        dcl: med(results.map((r) => r.dcl)),
        jsFiles: med(results.map((r) => r.jsFiles)),
        jsDecodedKB: med(results.map((r) => r.jsDecodedKB)),
        longtasksMs: med(results.map((r) => r.longtasks.reduce((a, b) => a + b, 0))),
      },
      screen: results[0].text,
      errors: [...new Set(results.flatMap((r) => r.errors))].slice(0, 8),
      failed: [...new Set(results.flatMap((r) => r.failed))].slice(0, 8),
    },
    null,
    2,
  ),
);
await browser.close();
