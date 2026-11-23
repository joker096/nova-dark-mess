import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--no-sandbox',
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream',
  ],
});

const ctxA = await browser.newContext({ viewport: { width: 1024, height: 768 } });
const ctxB = await browser.newContext({ viewport: { width: 1024, height: 768 } });
await ctxA.grantPermissions(['camera', 'microphone'], { origin: 'http://localhost:3000' });
await ctxB.grantPermissions(['camera', 'microphone'], { origin: 'http://localhost:3000' });
const pageA = await ctxA.newPage();
const pageB = await ctxB.newPage();
const errors = [];
for (const [p, tag] of [[pageA, 'A'], [pageB, 'B']]) {
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(`${tag}: ${m.text()}`);
  });
  p.on('pageerror', (e) => errors.push(`${tag} pageerror: ${e.message}`));
}

const boot = async (p) => {
  await p.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => {
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' }),
    );
  });
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.locator('h1:visible').first().waitFor({ timeout: 25000 });
  await p.waitForTimeout(700);
  await p.getByRole('button', { name: /Contacts|Контакты/ }).first().click();
  await p.waitForTimeout(1200);
};

await boot(pageA);
await pageA.getByRole('button', { name: /Создать ссылку|Create link/ }).first().click();
await pageA.waitForTimeout(3000);
const invite = await pageA.locator('textarea[readonly]').first().inputValue();

await boot(pageB);
await pageB.locator('textarea:not([readonly])').first().fill(invite);
await pageB.getByRole('button', { name: /Добавить контакт|Add contact/ }).first().click();
await pageB.waitForTimeout(9000);
await pageA.waitForTimeout(5000);

const callButtonCount = await pageA.getByRole('button', { name: 'Video call' }).count();
let incoming = false;
let accepted = false;
let connected = false;
let remoteTracks = 0;
if (callButtonCount > 0) {
  await pageA.getByRole('button', { name: 'Video call' }).click();
  incoming = await pageB
    .getByRole('dialog', { name: 'Incoming call' })
    .isVisible()
    .catch(() => false);
  if (!incoming) {
    try {
      await pageB.getByRole('dialog', { name: 'Incoming call' }).waitFor({ timeout: 30000 });
      incoming = true;
    } catch {}
  }
  if (incoming) {
    await pageB.getByRole('button', { name: 'Accept' }).click();
    accepted = true;
    try {
      await pageA.getByText(/Connected/).first().waitFor({ timeout: 45000 });
      connected = true;
    } catch {}
    remoteTracks = await pageA.evaluate(() => {
      const videos = [...document.querySelectorAll('video')];
      return videos.reduce((sum, video) => {
        const stream = video.srcObject;
        return sum + (stream instanceof MediaStream ? stream.getVideoTracks().length : 0);
      }, 0);
    });
    await pageA.getByTitle('End Video Call').click().catch(() => {});
  }
}

const result = {
  callButtonCount,
  incoming,
  accepted,
  connected,
  remoteTracks,
  errors: [...new Set(errors)].slice(-12),
};
console.log(JSON.stringify(result));
await ctxA.close();
await ctxB.close();
await browser.close();
