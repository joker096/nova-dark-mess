import { chromium } from '@playwright/test';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const pageErrs = [];
page.on('pageerror', e => pageErrs.push(String(e).slice(0, 160)));

const AUDIT = () => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position !== 'fixed') continue;
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 30 || r.height < 16) continue;
    let anc = el.parentElement;
    let trap = null;
    while (anc && anc !== document.body) {
      const a = getComputedStyle(anc);
      const trapsFixed =
        (a.zIndex !== 'auto') ||
        (a.transform && a.transform !== 'none') ||
        (a.filter && a.filter !== 'none') ||
        (a.backdropFilter && a.backdropFilter !== 'none') ||
        a.willChange.includes('transform') || a.willChange.includes('filter') || a.contain.includes('paint');
      if (trapsFixed) {
        trap = {
          tag: anc.tagName,
          z: a.zIndex,
          cls: anc.className.toString().slice(0, 60),
        };
        break;
      }
      anc = anc.parentElement;
    }
    out.push({
      z: cs.zIndex,
      cls: el.className.toString().slice(0, 70),
      size: [Math.round(r.width), Math.round(r.height)],
      trap,
    });
  }
  return out;
};

const audit = async (label) => {
  const rows = await page.evaluate(AUDIT);
  const traps = rows.filter(r => r.trap);
  console.log(`\n### ${label}: fixed=${rows.length}, trapped=${traps.length}`);
  for (const t of traps.slice(0, 10)) console.log(`  TRAP z=${t.z} cls="${t.cls}" inside ${t.trap.tag} z=${t.trap.z} "${t.trap.cls}"`);
};

const tryStep = async (label, fn) => { try { await fn(); } catch (e) { console.log(`  (skip ${label}: ${String(e).split('\n')[0].slice(0, 90)})`); } };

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
await page.waitForTimeout(1000);
await audit('chats list');

await tryStep('open chat', async () => {
  await page.locator('[data-testid="chat-item-katie"]:visible').first().click();
  await page.waitForTimeout(2000);
});
const decline = page.getByRole('button', { name: /decline|reject|hang up|end call/i }).first();
if (await decline.count()) { await decline.click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(600); }
await audit('chat open');

await tryStep('header menu', async () => {
  await page.locator('button[aria-label="TODO: chat.moreActions"]:visible').first().click();
  await page.waitForTimeout(500);
});
await audit('header menu open');
await page.keyboard.press('Escape');
await page.waitForTimeout(300);

await tryStep('long press bubble', async () => {
  const bubble = page.locator('[data-testid^="bubble-"]:visible').first();
  const box = await bubble.boundingBox();
  await page.mouse.move(box.x + 60, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(650);
  await page.mouse.up();
  await page.waitForTimeout(500);
});
await audit('reaction picker open');
await page.keyboard.press('Escape');
await page.waitForTimeout(300);

await tryStep('channels tab', async () => {
  await page.getByRole('button', { name: 'Channels' }).first().click();
  await page.waitForTimeout(1500);
});
await audit('channels list');

await tryStep('open channel', async () => {
  await page.locator('button:visible', { hasText: 'Real Kyiv Life' }).first().click();
  await page.waitForTimeout(1800);
});
await audit('channel open');

await tryStep('create channel modal', async () => {
  await page.locator('button[aria-label="Create channel"]:visible').first().click();
  await page.waitForTimeout(700);
});
await audit('create channel modal open');
await page.keyboard.press('Escape');
await page.waitForTimeout(300);

await tryStep('settings', async () => {
  await page.getByRole('button', { name: 'Settings' }).first().click();
  await page.waitForTimeout(1200);
});
await audit('settings open');
await page.keyboard.press('Escape');
await page.waitForTimeout(400);

await tryStep('folders', async () => {
  await page.getByRole('button', { name: 'Folders' }).first().click();
  await page.waitForTimeout(900);
});
await audit('folders modal open');

console.log('\nPAGE ERRORS:', JSON.stringify(pageErrs.slice(0, 3)));
await browser.close();
