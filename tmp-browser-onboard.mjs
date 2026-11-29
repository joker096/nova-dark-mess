import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 320, height: 720 }, deviceScaleFactor: 2 });
await page.goto('http://localhost:3002/', { waitUntil: 'domcontentloaded' });
await page.getByText('Create my identity').click();
await page.waitForTimeout(800);

const labels = ['Remind me later', 'Skip verification', 'I saved my phrase', 'Continue', 'Skip', 'Next', 'Finish', 'Start messaging', 'Open Nova', 'Done'];

for (let step = 0; step < 16; step++) {
  const body = await page.locator('body').innerText();
  const head = body.split('\n').slice(0, 6).join(' | ');
  console.log(`STEP ${step}: ${head}`);
  if (/Chats|Messages/i.test(head) && !/Step \d of/.test(body)) break;
  const input = page.locator('input:visible').first();
  if (await input.count()) {
    const value = await input.inputValue().catch(() => 'x');
    if (!value) await input.fill('Tester').catch(() => {});
  }
  let clicked = false;
  for (const label of labels) {
    const btn = page.getByText(label, { exact: true });
    if (await btn.count()) {
      await btn.first().click().catch(() => {});
      clicked = true;
      break;
    }
  }
  if (!clicked) break;
  await page.waitForTimeout(900);
}
await page.context().storageState({ path: 'tmp-state.json' });
await page.screenshot({ path: 'tmp-320-after-onboard.png' });
console.log('--- FINAL ---\n' + (await page.locator('body').innerText()).slice(0, 2000));
await browser.close();
