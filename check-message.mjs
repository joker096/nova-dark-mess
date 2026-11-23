export default async function run(page) {
  const browser = page.context().browser();
  const ctxB = await browser.newContext({ viewport: { width: 1024, height: 768 } });
  const pageB = await ctxB.newPage();
  const errors = [];
  const relay = [];
  for (const [p, tag] of [[page, 'A'], [pageB, 'B']]) {
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(`${tag}: ${m.text()}`);
    });
    p.on('response', (res) => {
      const u = new URL(res.url());
      if (/\/api\/anon\//.test(u.pathname)) relay.push(`${tag} ${u.host} ${res.status()}`);
    });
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
    await p.locator('h1:visible').first().waitFor({ timeout: 20000 });
    await p.waitForTimeout(500);
    await p.getByRole('button', { name: /Contacts|Контакты/ }).first().click();
    await p.waitForTimeout(1000);
  };

  await page.setViewportSize({ width: 1024, height: 768 });
  await boot(page);
  await page.getByRole('button', { name: /Создать ссылку|Create link/ }).first().click();
  await page.waitForTimeout(2500);
  const invite = await page.locator('textarea[readonly]').first().inputValue();

  await boot(pageB);
  await pageB.locator('textarea:not([readonly])').first().fill(invite);
  await pageB.getByRole('button', { name: /Добавить контакт|Add contact/ }).first().click();
  await pageB.waitForTimeout(7000);
  await page.waitForTimeout(3000);

  const bodyText = async (p) => p.locator('body').innerText();
  const marker = `probe-${Date.now()}`;
  const input = pageB.locator('input[placeholder="Message…"]').first();
  const inputCount = await input.count();
  let sent = false;
  if (inputCount) {
    await input.fill(marker);
    await input.press('Enter');
    sent = true;
  }

  let onA = false;
  let onB = false;
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(1500);
    if (!onB) onB = (await bodyText(pageB)).includes(marker);
    if (!onA) onA = (await bodyText(page)).includes(marker);
    if (onA && onB) break;
  }
  const checkBtn = page.getByRole('button', { name: /Check for updates/ }).first();
  const checkBtnCount = await checkBtn.count();
  if (!onA && checkBtnCount) {
    await checkBtn.click();
    for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(1500);
      onA = (await bodyText(page)).includes(marker);
      if (onA) break;
    }
  }

  const result = {
    inputCount,
    sent,
    checkBtnCount,
    marker,
    deliveredToB: onB,
    deliveredToA: onA,
    alertsA: await page.evaluate(() =>
      [...document.querySelectorAll('[role="alert"], [role="status"]')].map((e) => e.textContent?.trim()).filter(Boolean).slice(-4),
    ),
    alertsB: await pageB.evaluate(() =>
      [...document.querySelectorAll('[role="alert"], [role="status"]')].map((e) => e.textContent?.trim()).filter(Boolean).slice(-4),
    ),
    relay: [...new Set(relay)].slice(-15),
    errors: [...new Set(errors)].slice(-10),
  };
  await ctxB.close();
  return result;
}
