import { chromium } from 'playwright';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Network.enable');
cdp.on('Network.requestWillBeSent', (e) => {
  const u = e.request.url;
  if (/AnonymousMessenger|ChatScreen|MeshMap|ChannelScreen/.test(u)) {
    const stack = e.initiator?.stack?.callFrames?.map((f) => `${f.functionName || '(anon)'} ${f.url.split('/').pop()}:${f.lineNumber}`).join(' <- ');
    console.log((u.split('/').pop()) + '\n   initiator=' + e.initiator?.type + ' ' + (stack || '').slice(0, 300));
  }
});
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' });
await page.waitForTimeout(6000);
await browser.close();
