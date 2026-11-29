import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 320, height: 720 }, deviceScaleFactor: 2 });
await page.goto('http://localhost:3002/', { waitUntil: 'domcontentloaded' });
await page.getByText('Create my identity').click();
await page.waitForTimeout(1500);
console.log('AFTER CREATE:\n' + (await page.locator('body').innerText()).slice(0, 1500));
await page.screenshot({ path: 'tmp-320-step2.png' });
await browser.close();
