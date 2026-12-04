# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui-ux-polish.spec.ts >> Button overlap audit (Phase 9) >> z-order correct on mobile viewport
- Location: e2e\ui-ux-polish.spec.ts:235:3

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
            - generic [ref=e126]: KU
            - generic [ref=e129]:
              - generic [ref=e130]:
                - heading "Kurt Williamson" [level=2] [ref=e132]
                - generic [ref=e133]: 38 mins
              - generic [ref=e134]:
                - paragraph [ref=e135]: "Charlotte : Are they still open at sunday? We can give them a visit."
                - generic [ref=e136]: "3"
          - button "Chat with Stacy Roberts" [ref=e139] [cursor=pointer]:
            - generic [ref=e140]: ST
            - generic [ref=e143]:
              - generic [ref=e144]:
                - heading "Stacy Roberts" [level=2] [ref=e146]
                - generic [ref=e147]: 40 mins
              - paragraph [ref=e149]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Daniel Bowey" [ref=e151] [cursor=pointer]:
            - generic [ref=e152]: DA
            - generic [ref=e155]:
              - generic [ref=e156]:
                - heading "Daniel Bowey" [level=2] [ref=e158]
                - generic [ref=e159]: 2 hours
              - paragraph [ref=e161]: "Charlotte : Are they still open at sunday? We can give them a visit."
      - main [ref=e162]:
        - status "Loading screen" [ref=e163]:
          - generic [ref=e164]:
            - status "Loading" [ref=e165]
            - generic [ref=e166]:
              - status "Loading" [ref=e167]
              - status "Loading" [ref=e168]
            - status "Loading" [ref=e169]
          - status "Loading chats" [ref=e170]:
            - generic [ref=e171]:
              - status "Loading" [ref=e172]
              - generic [ref=e173]:
                - generic [ref=e174]:
                  - status "Loading" [ref=e175]
                  - status "Loading" [ref=e176]
                - generic [ref=e177]:
                  - status "Loading" [ref=e178]
                  - status "Loading" [ref=e179]
            - generic [ref=e180]:
              - status "Loading" [ref=e181]
              - generic [ref=e182]:
                - generic [ref=e183]:
                  - status "Loading" [ref=e184]
                  - status "Loading" [ref=e185]
                - generic [ref=e186]:
                  - status "Loading" [ref=e187]
                  - status "Loading" [ref=e188]
            - generic [ref=e189]:
              - status "Loading" [ref=e190]
              - generic [ref=e191]:
                - generic [ref=e192]:
                  - status "Loading" [ref=e193]
                  - status "Loading" [ref=e194]
                - generic [ref=e195]:
                  - status "Loading" [ref=e196]
                  - status "Loading" [ref=e197]
            - generic [ref=e198]:
              - status "Loading" [ref=e199]
              - generic [ref=e200]:
                - generic [ref=e201]:
                  - status "Loading" [ref=e202]
                  - status "Loading" [ref=e203]
                - generic [ref=e204]:
                  - status "Loading" [ref=e205]
                  - status "Loading" [ref=e206]
            - generic [ref=e207]:
              - status "Loading" [ref=e208]
              - generic [ref=e209]:
                - generic [ref=e210]:
                  - status "Loading" [ref=e211]
                  - status "Loading" [ref=e212]
                - generic [ref=e213]:
                  - status "Loading" [ref=e214]
                  - status "Loading" [ref=e215]
            - generic [ref=e216]:
              - status "Loading" [ref=e217]
              - generic [ref=e218]:
                - generic [ref=e219]:
                  - status "Loading" [ref=e220]
                  - status "Loading" [ref=e221]
                - generic [ref=e222]:
                  - status "Loading" [ref=e223]
                  - status "Loading" [ref=e224]
            - generic [ref=e225]:
              - status "Loading" [ref=e226]
              - generic [ref=e227]:
                - generic [ref=e228]:
                  - status "Loading" [ref=e229]
                  - status "Loading" [ref=e230]
                - generic [ref=e231]:
                  - status "Loading" [ref=e232]
                  - status "Loading" [ref=e233]
    - status [ref=e234]
    - alert [ref=e235]
```

# Test source

```ts
  136 | 
  137 |     const recordButton = page.getByRole('button', { name: /tap to record/i }).first();
  138 |     await expect(recordButton).toBeVisible({ timeout: 10000 });
  139 |     await recordButton.click();
  140 | 
  141 |     // The controls are teleported to a fixed portal, so the composer row never
  142 |     // changes size while capture is running.
  143 |     const portal = page.locator('#video-message-recording-portal');
  144 |     await expect(portal).toBeVisible({ timeout: 10000 });
  145 |     await expect(portal.getByText(/Recording|Locked/i).first()).toBeVisible({ timeout: 10000 });
  146 | 
  147 |     await portal.getByTitle('Stop and preview').click();
  148 | 
  149 |     // The preview offers trimming and discarding; the recorder is returned to
  150 |     // its idle state once the capture is discarded.
  151 |     await expect(page.getByText(/Trim video/i).first()).toBeVisible({ timeout: 20000 });
  152 |     await expect(page.getByRole('button', { name: 'Discard video recording' })).toBeVisible({
  153 |       timeout: 5000,
  154 |     });
  155 |     await page.getByRole('button', { name: 'Discard video recording' }).click();
  156 |     await expect(page.getByText(/Trim video/i).first()).toBeHidden({ timeout: 5000 });
  157 |   });
  158 | });
  159 | 
  160 | test.describe('Button overlap audit (Phase 9)', () => {
  161 |   test.beforeEach(async ({ page }) => {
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
  181 |         await page.waitForTimeout(800);
  182 |       }
  183 |     }
  184 |   }
  185 | 
  186 |   test('no full-screen z-[100] overlay when voice recording starts', async ({ page }) => {
  187 |     await openChat(page);
  188 |     await page.waitForTimeout(1500);
  189 | 
  190 |     const attach = page.getByRole('button', { name: /attach|прикрепить/i }).first();
  191 |     await expect(attach).toBeVisible({ timeout: 15000 });
  192 |     await attach.click();
  193 | 
  194 |     const voice = page.getByRole('button', { name: /voice|голос/i }).first();
  195 |     await expect(voice).toBeVisible({ timeout: 8000 });
  196 |     await voice.click();
  197 | 
  198 |     // Recording should start inline, no full-screen z-[100] overlay (Phase 7.2)
  199 |     const fullscreenOverlay = page.locator('[style*="z-index: 100"]');
  200 |     await expect(fullscreenOverlay).toBeHidden({ timeout: 8000 });
  201 |   });
  202 | 
  203 |   test('no button overlap when attachment menu is open', async ({ page }) => {
  204 |     test.skip(({ browserName }) => browserName !== 'chromium', 'chromium only');
  205 |     await openChat(page);
  206 |     await page.waitForTimeout(1500);
  207 | 
  208 |     const attach = page.getByRole('button', { name: /attach|прикрепить/i }).first();
  209 |     await expect(attach).toBeVisible({ timeout: 15000 });
  210 |     await attach.click();
  211 | 
  212 |     const menu = page.getByRole('menu').first();
  213 |     await expect(menu).toBeVisible({ timeout: 8000 });
  214 | 
  215 |     const overlaps = await page.evaluate(() => {
  216 |       const menuEl = document.querySelector('[role="menu"]');
  217 |       if (!menuEl) return false;
  218 |       const menuRect = menuEl.getBoundingClientRect();
  219 |       const buttons = document.querySelectorAll('button');
  220 |       for (const btn of buttons) {
  221 |         const r = btn.getBoundingClientRect();
  222 |         if (r.width === 0 || r.height === 0) continue;
  223 |         const cx = r.left + r.width / 2;
  224 |         const cy = r.top + r.height / 2;
  225 |         if (cx >= menuRect.left && cx <= menuRect.right && cy >= menuRect.top && cy <= menuRect.bottom) {
  226 |           return true;
  227 |         }
  228 |       }
  229 |       return false;
  230 |     });
  231 | 
  232 |     expect(overlaps).toBeFalsy();
  233 |   });
  234 | 
  235 |   test('z-order correct on mobile viewport', async ({ page }) => {
> 236 |     test.skip(({ browserName }) => browserName !== 'chromium', 'chromium only');
      |          ^ Error: test.skip() with a function can only be called inside describe block
  237 |     await page.setViewportSize({ width: 375, height: 812 });
  238 |     await openChat(page);
  239 |     await page.waitForTimeout(1500);
  240 | 
  241 |     const attach = page.getByRole('button', { name: /attach|прикрепить/i }).first();
  242 |     await attach.click();
  243 | 
  244 |     const menu = page.getByRole('menu').first();
  245 |     await expect(menu).toBeVisible({ timeout: 8000 });
  246 | 
  247 |     const menuZ = await menu.evaluate((el) => {
  248 |       const s = window.getComputedStyle(el);
  249 |       return s.zIndex === 'auto' ? '0' : s.zIndex;
  250 |     });
  251 |     const composerRow = page.locator('.composer-row, [style*="z-index: 0"]').first();
  252 |     const composerZ = await composerRow.evaluate((el) => {
  253 |       const s = window.getComputedStyle(el);
  254 |       return s.zIndex === 'auto' ? '0' : s.zIndex;
  255 |     });
  256 |     expect(Number(menuZ)).toBeGreaterThan(Number(composerZ));
  257 |   });
  258 | });
  259 | 
  260 | test.describe('Chat scroll restore', () => {
  261 |   test.beforeEach(async ({ page }) => {
  262 |     await setupOnboardedApp(page);
  263 |   });
  264 | 
  265 |   test('returns to the reading position after switching chats', async ({ page }) => {
  266 |     await openChat(page);
  267 | 
  268 |     const input = page.getByRole('textbox', { name: /type a message/i }).first();
  269 |     await input.waitFor({ state: 'visible', timeout: 30000 });
  270 |     for (let i = 0; i < 12; i++) {
  271 |       await input.fill(`scroll restore message ${i}`);
  272 |       await page.keyboard.press('Enter');
  273 |     }
  274 |     await page.waitForTimeout(1500);
  275 | 
  276 |     const list = page.locator('[role="log"]:visible').first();
  277 |     const metrics = await list.evaluate((element) => ({
  278 |       scrollHeight: element.scrollHeight,
  279 |       clientHeight: element.clientHeight,
  280 |     }));
  281 |     expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight + 200);
  282 | 
  283 |     // Move to a real reading position instead of the pinned top, switch to
  284 |     // another chat and back, and require the same offset to come back.
  285 |     await list.evaluate((element) => {
  286 |       element.scrollTop = Math.floor(element.scrollHeight / 3);
  287 |       element.dispatchEvent(new Event('scroll'));
  288 |     });
  289 |     await page.waitForTimeout(500);
  290 |     const before = await list.evaluate((element) => element.scrollTop);
  291 |     expect(before).toBeGreaterThan(50);
  292 | 
  293 |     await page.getByTestId('chat-item-kurt').first().click();
  294 |     await page.waitForTimeout(800);
  295 |     await openChat(page, 'chat-item-katie');
  296 | 
  297 |     const restoredList = page.locator('[role="log"]:visible').first();
  298 |     const restored = await restoredList.evaluate((element) => element.scrollTop);
  299 |     expect(restored).toBeGreaterThan(50);
  300 |     expect(Math.abs(restored - before)).toBeLessThan(80);
  301 |   });
  302 | });
  303 | 
```