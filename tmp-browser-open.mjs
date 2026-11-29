import { chromium } from 'playwright';

const width = Number(process.argv[2] || 320);
const height = Number(process.argv[3] || 720);
const out = process.argv[4] || `tmp-${width}.png`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('http://localhost:3002/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3000);
await page.screenshot({ path: out });
const text = await page.locator('body').innerText();
console.log(JSON.stringify({ width, text: text.slice(0, 3000), errors: errors.slice(0, 10) }, null, 2));
await browser.close();
