import { chromium, devices } from 'playwright';
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 320, height: 740 }, storageState: 'tmp-state.json' });
const page = await context.newPage();
await page.goto('http://localhost:3002/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2000);
await page.getByRole('button', { name: 'Chat with Katie Rogers' }).click();
await page.waitForTimeout(1200);
const out = await page.evaluate(() => {
  const tabs = document.querySelector('[aria-label="Chat view"]');
  const hits = [];
  for (const sh of document.styleSheets) {
    let rules;
    try { rules = sh.cssRules; } catch { continue; }
    const walk = (list, media) => {
      for (const rule of list) {
        if (rule.media) walk(rule.cssRules, media ? media + ' AND ' + rule.conditionText : rule.conditionText);
        else if (rule.cssRules && !rule.selectorText) walk(rule.cssRules, media);
        if (rule.selectorText) {
          let match = false;
          try { match = tabs.matches(rule.selectorText); } catch {}
          if (match && rule.style.display) hits.push({ selector: rule.selectorText, display: rule.style.display, media: media || null });
        }
      }
    };
    walk(rules, null);
  }
  return { display: getComputedStyle(tabs).display, hits };
});
console.log(JSON.stringify(out, null, 2));
await browser.close();
