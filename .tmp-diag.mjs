import { chromium } from '@playwright/test';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3000);
await page.getByRole('button', { name: /create my identity/i }).click();
await page.waitForTimeout(900);
await page.locator('input[placeholder="e.g. Mira"]').fill('Nova QA Tester');
await page.getByRole('button', { name: /^continue$/i }).click();
await page.waitForTimeout(900);
await page.getByRole('button', { name: /I saved my phrase/i }).click();
await page.waitForTimeout(1300);
for (let i = 0; i < 6; i++) {
  const text = await page.evaluate(() => document.body.innerText);
  if (!/Step \d of 6/.test(text)) break;
  const step = text.match(/Step (\d) of 6/)[1];
  const target = step === '6' ? page.getByRole('button', { name: /Start messaging/i }).first()
    : /Skip verification/i.test(text) ? page.getByRole('button', { name: /Skip verification/i }).first()
    : (await page.getByRole('button', { name: /^(Skip|Remind me later)$/i }).count()) ? page.getByRole('button', { name: /^(Skip|Remind me later)$/i }).first()
    : page.getByRole('button', { name: /^Continue$/i }).first();
  await target.click();
  await page.waitForTimeout(1300);
}
await page.waitForTimeout(800);
await page.locator('[data-testid="chat-item-katie"]:visible').first().click();
await page.waitForTimeout(2500);
console.log('body has chat header:', (await page.evaluate(() => document.body.innerText)).includes('Last seen'));
console.log('more buttons:', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => /moreActions|more/i.test(b.getAttribute('aria-label') || '')).map(b => ({ al: b.getAttribute('aria-label'), vis: b.offsetParent !== null })).slice(0, 6))));
const btn = page.locator('button[aria-label="TODO: chat.moreActions"]:visible').first();
console.log('trigger count visible:', await page.locator('button[aria-label="TODO: chat.moreActions"]:visible').count());
await btn.click();
await page.waitForTimeout(700);
console.log('menus:', await page.evaluate(() => [...document.querySelectorAll('[role="menu"]')].map(m => ({ parent: m.parentElement?.tagName, z: getComputedStyle(m).zIndex, pos: getComputedStyle(m).position, rect: (r => [Math.round(r.x), Math.round(r.y), Math.round(r.width)])(m.getBoundingClientRect()), cls: m.className.slice(0, 50) }))));
await page.screenshot({ path: '.tmp-menu-diag.png' });
await browser.close();
