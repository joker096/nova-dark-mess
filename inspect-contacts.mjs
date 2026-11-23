export default async function run(page) {
  const browser = page.context().browser();
  const ctxB = await browser.newContext({ viewport: { width: 1024, height: 768 } });
  const pageB = await ctxB.newPage();
  const errors = [];
  for (const [p, tag] of [[page, 'A'], [pageB, 'B']]) {
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(`${tag}: ${m.text()}`);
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

  const summary = async (p) => ({
    text: (await p.locator('body').innerText()).slice(-1200),
    buttons: await p.locator('button[title]').evaluateAll((els) => els.map((e) => e.getAttribute('title')).filter(Boolean).slice(-25)),
    alerts: await p.evaluate(() =>
      [...document.querySelectorAll('[role="alert"], [role="status"]')].map((e) => e.textContent?.trim()).filter(Boolean).slice(-4),
    ),
  });

  const result = { a: await summary(page), b: await summary(pageB), errors: [...new Set(errors)].slice(-10) };
  await ctxB.close();
  return result;
}
