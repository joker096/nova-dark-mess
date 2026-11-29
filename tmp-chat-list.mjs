import { chromium } from 'playwright';

const browser = await chromium.launch();
const context = await browser.newContext({ storageState: 'tmp-state.json', viewport: { width: 320, height: 720 }, deviceScaleFactor: 2 });
const page = await context.newPage();
await page.goto('http://localhost:3002/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2500);
const buttons = await page.getByRole('button').allInnerTexts();
console.log(JSON.stringify(buttons.map((b) => b.replace(/\n+/g, ' | ').slice(0, 80)), null, 1));
const body = await page.locator('body').innerText();
console.log('BODY:\n' + body.slice(0, 1200));
await browser.close();
