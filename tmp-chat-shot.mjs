import { chromium, devices } from 'playwright';
const width = Number(process.argv[2] || 320);
const theme = process.argv[3] || 'dark';
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 13'], viewport: { width, height: 740 }, deviceScaleFactor: 1, storageState: 'tmp-state.json' });
const page = await context.newPage();
await page.goto('http://localhost:3002/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2000);
if (theme === 'light' || theme === 'dark') {
  await page.evaluate((t) => { document.documentElement.setAttribute('data-theme', t); }, theme);
  await page.waitForTimeout(400);
}
await page.getByRole('button', { name: 'Chat with Katie Rogers' }).click();
await page.waitForTimeout(1600);
await page.screenshot({ path: `tmp-shot-${width}-${theme}.png` });
await browser.close();
