# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui-ux-polish.spec.ts >> Button overlap audit (Phase 9) >> z-order correct on mobile viewport
- Location: e2e\ui-ux-polish.spec.ts:261:3

# Error details

```
Error: test.skip() with a function can only be called inside describe block
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - link "Skip to main content" [ref=e2] [cursor=pointer]:
    - /url: "#main-content"
  - generic [ref=e3]:
    - link "Skip to main content" [ref=e4] [cursor=pointer]:
      - /url: "#main-content"
    - generic [ref=e5]:
      - navigation "Main Navigation" [ref=e6]:
        - generic [ref=e7]:
          - button "Chats" [ref=e9] [cursor=pointer]:
            - generic [ref=e13]: "16"
          - button "Channels" [ref=e16] [cursor=pointer]
          - button "Folders" [ref=e19] [cursor=pointer]
        - button "Contacts" [ref=e23] [cursor=pointer]
        - generic [ref=e29]:
          - button "Settings" [ref=e30] [cursor=pointer]
          - button "Nova user (Online)" [ref=e34] [cursor=pointer]:
            - generic [ref=e35]: "NO"
      - generic [ref=e38]:
        - generic [ref=e39]:
          - heading "@nova_user" [level=1] [ref=e40]
          - generic [ref=e41]:
            - button "New Chat" [ref=e42] [cursor=pointer]
            - button "Menu" [ref=e49] [cursor=pointer]
        - generic:
          - generic:
            - searchbox "Search chats..."
            - generic: ⌘K
        - generic [ref=e57]:
          - button "Add Story" [ref=e58] [cursor=pointer]
          - button "Story from Melinda" [ref=e61] [cursor=pointer]:
            - generic [ref=e64]: "4"
            - generic [ref=e65]: Melinda
          - button "Story from Sergey" [ref=e68] [cursor=pointer]:
            - generic [ref=e71]: "3"
            - generic [ref=e72]: Sergey
          - button "Story from Veronika" [ref=e75] [cursor=pointer]:
            - generic [ref=e78]: "5"
            - generic [ref=e79]: Veronika
          - button "Story from Miles" [ref=e82] [cursor=pointer]:
            - generic [ref=e85]: "8"
            - generic [ref=e86]: Miles
        - generic [ref=e89]:
          - button "Chat with Katie Rogers" [ref=e91] [cursor=pointer]:
            - generic [ref=e92]: KA
            - generic [ref=e95]:
              - generic [ref=e96]:
                - heading "Katie Rogers" [level=2] [ref=e98]
                - generic [ref=e99]: 17 mins
              - generic [ref=e100]:
                - paragraph [ref=e101]: "Charlotte : Are they still open at sunday? We can give them a visit."
                - generic [ref=e102]: "1"
          - button "Chat with Thailand Trip" [ref=e111] [cursor=pointer]:
            - generic [ref=e117]:
              - generic [ref=e118]:
                - heading "Thailand Trip" [level=2] [ref=e120]
                - generic [ref=e121]: 24 mins
              - paragraph [ref=e123]: Any chance to fo that tomorrow? We going hard, haha
          - button "Chat with Kurt Williamson" [ref=e125] [cursor=pointer]:
            - generic [ref=e127]:
              - generic [ref=e128]: KU
              - generic "Online" [ref=e129]
            - generic [ref=e130]:
              - generic [ref=e131]:
                - heading "Kurt Williamson" [level=2] [ref=e133]
                - generic [ref=e134]: 38 mins
              - generic [ref=e135]:
                - paragraph [ref=e136]: "Charlotte : Are they still open at sunday? We can give them a visit."
                - generic [ref=e137]: "3"
          - button "Chat with Stacy Roberts" [ref=e140] [cursor=pointer]:
            - generic [ref=e141]: ST
            - generic [ref=e144]:
              - generic [ref=e145]:
                - heading "Stacy Roberts" [level=2] [ref=e147]
                - generic [ref=e148]: 40 mins
              - paragraph [ref=e150]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Daniel Bowey" [ref=e152] [cursor=pointer]:
            - generic [ref=e153]: DA
            - generic [ref=e156]:
              - generic [ref=e157]:
                - heading "Daniel Bowey" [level=2] [ref=e159]
                - generic [ref=e160]: 2 hours
              - paragraph [ref=e162]: "Charlotte : Are they still open at sunday? We can give them a visit."
      - main [ref=e163]:
        - status "Loading screen" [ref=e164]:
          - generic [ref=e165]:
            - status "Loading" [ref=e166]
            - generic [ref=e167]:
              - status "Loading" [ref=e168]
              - status "Loading" [ref=e169]
            - status "Loading" [ref=e170]
          - status "Loading chats" [ref=e171]:
            - generic [ref=e172]:
              - status "Loading" [ref=e173]
              - generic [ref=e174]:
                - generic [ref=e175]:
                  - status "Loading" [ref=e176]
                  - status "Loading" [ref=e177]
                - generic [ref=e178]:
                  - status "Loading" [ref=e179]
                  - status "Loading" [ref=e180]
            - generic [ref=e181]:
              - status "Loading" [ref=e182]
              - generic [ref=e183]:
                - generic [ref=e184]:
                  - status "Loading" [ref=e185]
                  - status "Loading" [ref=e186]
                - generic [ref=e187]:
                  - status "Loading" [ref=e188]
                  - status "Loading" [ref=e189]
            - generic [ref=e190]:
              - status "Loading" [ref=e191]
              - generic [ref=e192]:
                - generic [ref=e193]:
                  - status "Loading" [ref=e194]
                  - status "Loading" [ref=e195]
                - generic [ref=e196]:
                  - status "Loading" [ref=e197]
                  - status "Loading" [ref=e198]
            - generic [ref=e199]:
              - status "Loading" [ref=e200]
              - generic [ref=e201]:
                - generic [ref=e202]:
                  - status "Loading" [ref=e203]
                  - status "Loading" [ref=e204]
                - generic [ref=e205]:
                  - status "Loading" [ref=e206]
                  - status "Loading" [ref=e207]
            - generic [ref=e208]:
              - status "Loading" [ref=e209]
              - generic [ref=e210]:
                - generic [ref=e211]:
                  - status "Loading" [ref=e212]
                  - status "Loading" [ref=e213]
                - generic [ref=e214]:
                  - status "Loading" [ref=e215]
                  - status "Loading" [ref=e216]
            - generic [ref=e217]:
              - status "Loading" [ref=e218]
              - generic [ref=e219]:
                - generic [ref=e220]:
                  - status "Loading" [ref=e221]
                  - status "Loading" [ref=e222]
                - generic [ref=e223]:
                  - status "Loading" [ref=e224]
                  - status "Loading" [ref=e225]
            - generic [ref=e226]:
              - status "Loading" [ref=e227]
              - generic [ref=e228]:
                - generic [ref=e229]:
                  - status "Loading" [ref=e230]
                  - status "Loading" [ref=e231]
                - generic [ref=e232]:
                  - status "Loading" [ref=e233]
                  - status "Loading" [ref=e234]
    - status [ref=e235]
    - alert [ref=e236]
```

# Test source

```ts
  162 |     await setupOnboardedApp(page);
  163 |   });
  164 | 
  165 |   async function openChat(page: Page) {
  166 |     const back = page.getByRole('button', { name: /back|назад/i }).first();
  167 |     if (await back.isVisible({ timeout: 1000 })) {
  168 |       await back.click();
  169 |       await page.waitForTimeout(400);
  170 |     }
  171 |     for (let attempt = 0; attempt < 3; attempt++) {
  172 |       const item = page.getByTestId('chat-item-katie').first();
  173 |       await item.scrollIntoViewIfNeeded().catch(() => undefined);
  174 |       try {
  175 |         await expect(item).toBeVisible({ timeout: 20000 });
  176 |         await item.click();
  177 |         await expect(page.locator('[role="log"]:visible').first()).toBeVisible({ timeout: 60_000 });
  178 |         return;
  179 |       } catch {
  180 |         if (attempt === 2) throw new Error('Chat did not open');
  181 |         await page.waitForTimeout(600);
  182 |       }
  183 |     }
  184 |   }
  185 | 
  186 |   test('no button overlap when attachment menu is open', async ({ page }) => {
  187 |     await openChat(page);
  188 |     await page.waitForTimeout(1200);
  189 | 
  190 |     const attach = page.getByRole('button', { name: 'Attach', exact: true }).first();
  191 |     await expect(attach).toBeVisible({ timeout: 10000 });
  192 |     await attach.click();
  193 | 
  194 |     const menu = page.getByRole('menu').first();
  195 |     await expect(menu).toBeVisible({ timeout: 5000 });
  196 | 
  197 |     // No overlapping buttons: composer row buttons should not be under the menu
  198 |     const composerRow = page.locator('[style*="z-index: 0"]').first();
  199 |     const overlaps = await page.evaluate((sel) => {
  200 |       const menuEl = document.querySelector(sel);
  201 |       if (!menuEl) return false;
  202 |       const menuRect = menuEl.getBoundingClientRect();
  203 |       const buttons = document.querySelectorAll('button');
  204 |       for (const btn of buttons) {
  205 |         const r = btn.getBoundingClientRect();
  206 |         if (r.width === 0 || r.height === 0) continue;
  207 |         const cx = r.left + r.width / 2;
  208 |         const cy = r.top + r.height / 2;
  209 |         if (cx >= menuRect.left && cx <= menuRect.right && cy >= menuRect.top && cy <= menuRect.bottom) {
  210 |           return true;
  211 |         }
  212 |       }
  213 |       return false;
  214 |     }, '[role="menu"]');
  215 | 
  216 |     expect(overlaps).toBeFalsy();
  217 |   });
  218 | 
  219 |   test('voice recording replaces mic button inline, no overlay', async ({ page }) => {
  220 |     await openChat(page);
  221 |     await page.waitForTimeout(1200);
  222 | 
  223 |     const attach = page.getByRole('button', { name: 'Attach', exact: true }).first();
  224 |     await expect(attach).toBeVisible({ timeout: 10000 });
  225 |     await attach.click();
  226 | 
  227 |     const voice = page.getByRole('button', { name: /voice/i }).first();
  228 |     await expect(voice).toBeVisible({ timeout: 5000 });
  229 |     await voice.click();
  230 | 
  231 |     // Recording should start inline, no full-screen z-[100] overlay
  232 |     const fullscreenOverlay = page.locator('fixed.z-\\[100\\], [style*="z-index: 100"]');
  233 |     await expect(fullscreenOverlay).toBeHidden({ timeout: 5000 });
  234 | 
  235 |     const stopButton = page.getByRole('button', { name: /stop recording|стоп/i }).first();
  236 |     await expect(stopButton).toBeVisible({ timeout: 10000 });
  237 | 
  238 |     const micButton = page.getByRole('button', { name: /voice|микрофон/i }).first();
  239 |     await expect(micButton).toBeHidden({ timeout: 5000 });
  240 |   });
  241 | 
  242 |   test('emoji bar hidden when attachment menu open', async ({ page }) => {
  243 |     await openChat(page);
  244 |     await page.waitForTimeout(1200);
  245 | 
  246 |     const attach = page.getByRole('button', { name: 'Attach', exact: true }).first();
  247 |     await expect(attach).toBeVisible({ timeout: 10000 });
  248 |     await attach.click();
  249 | 
  250 |     const emojiBtn = page.getByRole('button', { name: /react|эмоции/i }).first();
  251 |     await expect(emojiBtn).toBeVisible({ timeout: 5000 });
  252 |     await emojiBtn.click();
  253 | 
  254 |     const emojiBar = page.getByTestId('emoji-bar').first();
  255 |     await expect(emojiBar).toBeVisible({ timeout: 5000 });
  256 | 
  257 |     await attach.click();
  258 |     await expect(emojiBar).toBeHidden({ timeout: 5000 });
  259 |   });
  260 | 
  261 |   test('z-order correct on mobile viewport', async ({ page }, testInfo) => {
> 262 |     test.skip(({ browserName }) => browserName !== 'chromium', 'mobile viewport test');
      |          ^ Error: test.skip() with a function can only be called inside describe block
  263 |     await page.setViewportSize({ width: 375, height: 812 });
  264 |     await openChat(page);
  265 |     await page.waitForTimeout(1200);
  266 | 
  267 |     const attach = page.getByRole('button', { name: 'Attach', exact: true }).first();
  268 |     await attach.click();
  269 | 
  270 |     const menu = page.getByRole('menu').first();
  271 |     await expect(menu).toBeVisible({ timeout: 5000 });
  272 | 
  273 |     // Menu z-index should be above composer row
  274 |     const menuZ = await menu.evaluate((el) => {
  275 |       const s = window.getComputedStyle(el);
  276 |       return s.zIndex === 'auto' ? '0' : s.zIndex;
  277 |     });
  278 |     const composerZ = await page.locator('[data-testid="composer-row"]').evaluate((el) => {
  279 |       const s = window.getComputedStyle(el);
  280 |       return s.zIndex === 'auto' ? '0' : s.zIndex;
  281 |     });
  282 |     expect(Number(menuZ)).toBeGreaterThan(Number(composerZ));
  283 |   });
  284 | });
  285 | 
  286 | test.describe('Chat scroll restore', () => {
  287 |   test.beforeEach(async ({ page }) => {
  288 |     await setupOnboardedApp(page);
  289 |   });
  290 | 
  291 |   test('returns to the reading position after switching chats', async ({ page }) => {
  292 |     await openChat(page);
  293 | 
  294 |     const input = page.getByRole('textbox', { name: /type a message/i }).first();
  295 |     await input.waitFor({ state: 'visible', timeout: 30000 });
  296 |     for (let i = 0; i < 12; i++) {
  297 |       await input.fill(`scroll restore message ${i}`);
  298 |       await page.keyboard.press('Enter');
  299 |     }
  300 |     await page.waitForTimeout(1500);
  301 | 
  302 |     const list = page.locator('[role="log"]:visible').first();
  303 |     const metrics = await list.evaluate((element) => ({
  304 |       scrollHeight: element.scrollHeight,
  305 |       clientHeight: element.clientHeight,
  306 |     }));
  307 |     expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight + 200);
  308 | 
  309 |     // Move to a real reading position instead of the pinned top, switch to
  310 |     // another chat and back, and require the same offset to come back.
  311 |     await list.evaluate((element) => {
  312 |       element.scrollTop = Math.floor(element.scrollHeight / 3);
  313 |       element.dispatchEvent(new Event('scroll'));
  314 |     });
  315 |     await page.waitForTimeout(500);
  316 |     const before = await list.evaluate((element) => element.scrollTop);
  317 |     expect(before).toBeGreaterThan(50);
  318 | 
  319 |     await page.getByTestId('chat-item-kurt').first().click();
  320 |     await page.waitForTimeout(800);
  321 |     await openChat(page, 'chat-item-katie');
  322 | 
  323 |     const restoredList = page.locator('[role="log"]:visible').first();
  324 |     const restored = await restoredList.evaluate((element) => element.scrollTop);
  325 |     expect(restored).toBeGreaterThan(50);
  326 |     expect(Math.abs(restored - before)).toBeLessThan(80);
  327 |   });
  328 | });
  329 | 
```