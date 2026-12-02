import { chromium } from 'playwright';

const url = process.argv[2] ?? 'http://127.0.0.1:4173/';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);

const jsRequests = [];
const failed = [];
page.on('response', (res) => {
  const t = res.request().resourceType();
  if (t === 'script') jsRequests.push({ url: res.url().split('/').pop(), bytes: 0, status: res.status() });
  if (res.status() >= 400) failed.push(`${res.status()} ${res.url()}`);
});
page.on('requestfailed', (r) => failed.push(`FAILED ${r.url()} ${r.failure()?.errorText}`));

await cdp.send('Network.enable');
await cdp.send('CPUThrottlingRate.enable').catch(() => {});
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

const t0 = Date.now();
await page.goto(url, { waitUntil: 'load', timeout: 60000 });
const loadMs = Date.now() - t0;

const metrics = await page.evaluate(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(3000);
  const nav = performance.getEntriesByType('navigation')[0];
  const fcp = performance.getEntriesByName('first-contentful-paint')[0];
  const res = performance.getEntriesByType('resource');
  const js = res.filter((r) => r.initiatorType === 'script' || r.name.endsWith('.js'));
  const sum = js.reduce((a, r) => a + (r.transferSize || r.encodedBodySize || 0), 0);
  return {
    domContentLoaded: Math.round(nav.domContentLoadedEventEnd),
    load: Math.round(nav.loadEventEnd),
    fcp: fcp ? Math.round(fcp.startTime) : null,
    jsFiles: js.length,
    jsBytes: sum,
    jsWasted: js.filter((r) => r.decodedBodySize > 0).length,
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    bodyText: document.body.innerText.slice(0, 120).replace(/\s+/g, ' '),
    rootChildren: document.getElementById('root')?.children.length ?? 0,
  };
});

const longTasks = await page.evaluate(
  () =>
    new Promise((resolve) => {
      const tasks = [];
      const obs = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) tasks.push(Math.round(e.duration));
      });
      obs.observe({ entryTypes: ['longtask'] });
      setTimeout(() => {
        obs.disconnect();
        resolve(tasks);
      }, 4000);
    }),
);

console.log(
  JSON.stringify(
    {
      loadMs,
      ...metrics,
      longTasksCount: longTasks.length,
      longTasksMs: longTasks.reduce((a, b) => a + b, 0),
      longTasksTop: longTasks.sort((a, b) => b - a).slice(0, 5),
      jsTop: jsRequests.slice(0, 20),
      jsRequestCount: jsRequests.length,
      failed: failed.slice(0, 10),
    },
    null,
    2,
  ),
);
await browser.close();
