import { chromium, devices } from 'playwright';
const width = Number(process.argv[2] || 320);
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 13'], viewport: { width, height: 740 }, deviceScaleFactor: 1, storageState: 'tmp-state.json' });
const page = await context.newPage();
await page.goto('http://localhost:3002/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2000);
await page.getByRole('button', { name: 'Chat with Katie Rogers' }).click();
await page.waitForTimeout(1500);

// Reply from a visible message footer.
const reply = page.getByRole('button', { name: 'Reply', exact: true });
if (await reply.count()) {
  await reply.last().click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `tmp-mode-${width}-reply.png` });
  const cancel = page.getByRole('button', { name: 'Cancel', exact: true });
  if (await cancel.count()) await cancel.last().click();
  await page.waitForTimeout(300);
}

// Edit an own message: scroll through the list to find an Edit button.
const edit = page.getByRole('button', { name: 'Edit', exact: true });
const editCount = await edit.count();
if (editCount) {
  await edit.last().click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `tmp-mode-${width}-edit.png` });
  const cancel = page.getByRole('button', { name: 'Cancel', exact: true });
  if (await cancel.count()) await cancel.last().click();
}

const state = await page.evaluate((editCount) => {
  const surf = Array.from(document.querySelectorAll('.nova-chat-surface')).find((el) => el.getBoundingClientRect().width > 0);
  const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
  const textareas = Array.from(surf.querySelectorAll('textarea')).map((el) => ({ rect: rect(el), value: el.value.slice(0, 30) }));
  return { editCount, textareas, docScrollWidth: document.documentElement.scrollWidth };
}, editCount);
console.log(JSON.stringify({ width, state }, null, 2));
await browser.close();
