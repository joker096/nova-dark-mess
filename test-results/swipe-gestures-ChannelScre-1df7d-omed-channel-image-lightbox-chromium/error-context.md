# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: swipe-gestures.spec.ts >> ChannelScreen Lightbox Pinch & Pan (Desktop) >> drag-to-pan on zoomed channel image lightbox
- Location: e2e\swipe-gestures.spec.ts:308:3

# Error details

```
Test timeout of 60000ms exceeded while running "beforeEach" hook.
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - link "Skip to main content" [ref=e2] [cursor=pointer]:
    - /url: "#main-content"
  - generic [ref=e3]:
    - link "Skip to main content" [ref=e4] [cursor=pointer]:
      - /url: "#main-content"
    - generic [ref=e5]:
      - 'navigation "TODO: common.mainNavigation" [ref=e6]':
        - generic [ref=e7]:
          - button "Chats" [ref=e9] [cursor=pointer]:
            - generic [ref=e12]: "16"
          - generic [ref=e13]:
            - button "Channels" [active] [ref=e14] [cursor=pointer]
            - tooltip "Channels"
          - button "Folders" [ref=e18] [cursor=pointer]
        - button "Contacts" [ref=e22] [cursor=pointer]
        - generic [ref=e28]:
          - button "Settings" [ref=e29] [cursor=pointer]
          - button "Nova user (Online)" [ref=e33] [cursor=pointer]:
            - generic [ref=e34]: "NO"
            - generic "Premium active" [ref=e35]
      - generic [ref=e39]:
        - generic [ref=e40]:
          - generic [ref=e41]:
            - heading "@nova_user" [level=1] [ref=e42]
            - generic [ref=e43]:
              - button "New Chat" [ref=e44] [cursor=pointer]
              - button "Menu" [ref=e50] [cursor=pointer]
          - generic:
            - generic:
              - textbox "Search chats..."
              - generic: ⌘K
          - generic [ref=e57]:
            - button "Add Story" [ref=e58] [cursor=pointer]
            - button "Story from Melinda" [ref=e62] [cursor=pointer]:
              - generic [ref=e65]: "4"
              - generic [ref=e66]: Melinda
            - button "Story from Sergey" [ref=e69] [cursor=pointer]:
              - generic [ref=e72]: "3"
              - generic [ref=e73]: Sergey
            - button "Story from Veronika" [ref=e76] [cursor=pointer]:
              - generic [ref=e79]: "5"
              - generic [ref=e80]: Veronika
            - button "Story from Miles" [ref=e83] [cursor=pointer]:
              - generic [ref=e86]: "8"
              - generic [ref=e87]: Miles
          - generic [ref=e90]:
            - button "Chat with Katie Rogers" [ref=e92] [cursor=pointer]:
              - generic [ref=e93]: KA
              - generic [ref=e96]:
                - generic [ref=e97]:
                  - heading "Katie Rogers" [level=2] [ref=e99]
                  - generic [ref=e100]: 17 mins
                - paragraph [ref=e102]: "Charlotte : Are they still open at sunday? We can give them a visit."
            - button "Chat with Thailand Trip" [ref=e111] [cursor=pointer]:
              - generic [ref=e117]:
                - generic [ref=e118]:
                  - heading "Thailand Trip" [level=2] [ref=e120]
                  - generic [ref=e121]: 24 mins
                - paragraph [ref=e123]: Any chance to fo that tomorrow? We going hard, haha
            - button "Chat with Kurt Williamson" [ref=e125] [cursor=pointer]:
              - generic [ref=e127]:
                - generic [ref=e128]: KU
                - 'generic "TODO: chats.online" [ref=e129]'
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
            - button "Chat with Real Kyiv Life" [ref=e164] [cursor=pointer]:
              - generic [ref=e169]:
                - generic [ref=e170]:
                  - heading "Real Kyiv Life" [level=2] [ref=e172]
                  - generic [ref=e173]: 10:35
                - generic [ref=e174]:
                  - paragraph [ref=e175]: Ukraine keeps changing defense ministers. President Volodymyr Zelensky...
                  - generic [ref=e176]: "12"
        - generic [ref=e179]:
          - generic [ref=e180]:
            - generic [ref=e181]:
              - heading "Channels" [level=3] [ref=e182]
              - generic [ref=e183]: "1"
            - generic [ref=e184]:
              - button "Search channels..." [ref=e185] [cursor=pointer]
              - button "Create channel" [ref=e190] [cursor=pointer]
              - button "Menu" [ref=e193] [cursor=pointer]
          - textbox "Search channels..." [ref=e201]
          - generic [ref=e203]:
            - heading "Recommended" [level=3] [ref=e204]
            - button "RK Real Kyiv Life Popular channels Daily stories, photos and city news from Kyiv. Remove from popular" [ref=e206]:
              - generic [ref=e207]: RK
              - generic [ref=e210]:
                - generic [ref=e211]:
                  - heading "Real Kyiv Life" [level=3] [ref=e212]
                  - img "Popular channels" [ref=e213]
                - text: Daily stories, photos and city news from Kyiv.
              - button "Remove from popular" [ref=e215]
          - button "Create channel" [ref=e220]
      - main [ref=e222]:
        - generic [ref=e224]:
          - generic [ref=e227]:
            - button "Switch channel" [ref=e228] [cursor=pointer]:
              - generic [ref=e229]: RK
              - generic [ref=e232]:
                - generic [ref=e233]: Real Kyiv Life
                - generic [ref=e235]: 3.5M subscribers
                - generic [ref=e236]: Daily stories, photos and city news from Kyiv.
            - button "Search" [ref=e237] [cursor=pointer]
            - button "Disable notifications" [ref=e242] [cursor=pointer]
            - button "More" [ref=e247] [cursor=pointer]
          - generic [ref=e253]:
            - generic [ref=e254]:
              - button "Previous month" [ref=e255] [cursor=pointer]
              - generic [ref=e259]:
                - button "Go to month (Premium)" [ref=e260]: December 2026
                - button "Today" [ref=e263]
              - button "Next month" [ref=e264] [cursor=pointer]
            - grid "December 2026" [ref=e268]:
              - button "Tue 1" [ref=e269]:
                - generic [ref=e270]: Tue
                - generic [ref=e271]: "1"
              - button "Wed 2" [ref=e272]:
                - generic [ref=e273]: Wed
                - generic [ref=e274]: "2"
              - button "Thu 3" [ref=e275]:
                - generic [ref=e276]: Thu
                - generic [ref=e277]: "3"
              - button "Fri 4" [ref=e278]:
                - generic [ref=e279]: Fri
                - generic [ref=e280]: "4"
              - button "Sat 5" [ref=e281]:
                - generic [ref=e282]: Sat
                - generic [ref=e283]: "5"
              - button "Sun 6" [ref=e284]:
                - generic [ref=e285]: Sun
                - generic [ref=e286]: "6"
              - button "Mon 7" [ref=e287]:
                - generic [ref=e288]: Mon
                - generic [ref=e289]: "7"
              - button "Tue 8" [ref=e290]:
                - generic [ref=e291]: Tue
                - generic [ref=e292]: "8"
              - button "Wed 9" [ref=e293]:
                - generic [ref=e294]: Wed
                - generic [ref=e295]: "9"
              - button "Thu 10" [ref=e296]:
                - generic [ref=e297]: Thu
                - generic [ref=e298]: "10"
              - button "Fri 11" [ref=e299]:
                - generic [ref=e300]: Fri
                - generic [ref=e301]: "11"
              - button "Sat 12" [ref=e302]:
                - generic [ref=e303]: Sat
                - generic [ref=e304]: "12"
              - button "Sun 13" [ref=e305]:
                - generic [ref=e306]: Sun
                - generic [ref=e307]: "13"
              - button "Mon 14" [ref=e308]:
                - generic [ref=e309]: Mon
                - generic [ref=e310]: "14"
              - button "Tue 15" [ref=e311]:
                - generic [ref=e312]: Tue
                - generic [ref=e313]: "15"
              - button "Wed 16" [ref=e314]:
                - generic [ref=e315]: Wed
                - generic [ref=e316]: "16"
              - button "Thu 17" [ref=e317]:
                - generic [ref=e318]: Thu
                - generic [ref=e319]: "17"
              - button "Fri 18" [ref=e320]:
                - generic [ref=e321]: Fri
                - generic [ref=e322]: "18"
              - button "Sat 19" [ref=e323]:
                - generic [ref=e324]: Sat
                - generic [ref=e325]: "19"
              - button "Sun 20" [ref=e326]:
                - generic [ref=e327]: Sun
                - generic [ref=e328]: "20"
              - button "Mon 21" [ref=e329]:
                - generic [ref=e330]: Mon
                - generic [ref=e331]: "21"
              - button "Tue 22" [ref=e332]:
                - generic [ref=e333]: Tue
                - generic [ref=e334]: "22"
              - button "Wed 23" [ref=e335]:
                - generic [ref=e336]: Wed
                - generic [ref=e337]: "23"
              - button "Thu 24" [ref=e338]:
                - generic [ref=e339]: Thu
                - generic [ref=e340]: "24"
              - button "Fri 25" [ref=e341]:
                - generic [ref=e342]: Fri
                - generic [ref=e343]: "25"
              - button "Sat 26" [ref=e344]:
                - generic [ref=e345]: Sat
                - generic [ref=e346]: "26"
              - button "Sun 27" [ref=e347]:
                - generic [ref=e348]: Sun
                - generic [ref=e349]: "27"
              - button "Mon 28" [ref=e350]:
                - generic [ref=e351]: Mon
                - generic [ref=e352]: "28"
              - button "Tue 29" [ref=e353]:
                - generic [ref=e354]: Tue
                - generic [ref=e355]: "29"
              - button "Wed 30" [ref=e356]:
                - generic [ref=e357]: Wed
                - generic [ref=e358]: "30"
              - button "Thu 31" [ref=e359]:
                - generic [ref=e360]: Thu
                - generic [ref=e361]: "31"
          - generic [ref=e362]:
            - generic [ref=e363]: Monday, November 30
            - generic [ref=e366]: 6 posts
            - generic [ref=e368]:
              - generic [ref=e369]: Monday, November 30
              - generic [ref=e370]:
                - generic [ref=e371]: 19:30
                - button "2:45" [ref=e373]
                - generic [ref=e376]:
                  - 'heading "Kyiv by Drone: Aerial Tour of the Capital" [level=3] [ref=e378]'
                  - button "More" [ref=e380]
                - paragraph [ref=e386]: Watch our exclusive 4K aerial footage of Kyiv landmarks — Maidan, St. Sophia, Lavra, and the Dnipro river bridges.
                - generic [ref=e387]:
                  - button "892" [ref=e388]:
                    - generic [aria-hidden] [ref=e389]: 😍
                  - button "456" [ref=e391]:
                    - generic [aria-hidden] [ref=e392]: 🔥
                  - button "234" [ref=e394]:
                    - generic [aria-hidden] [ref=e395]: 👏
                  - button "78" [ref=e397]:
                    - generic [aria-hidden] [ref=e398]: 🥶
                  - button "React" [ref=e400] [cursor=pointer]
                  - generic [ref=e405]:
                    - button "256 comments" [ref=e406]
                    - button "Share post" [ref=e410] [cursor=pointer]
              - generic [ref=e415]:
                - generic [ref=e416]: 18:15
                - generic [ref=e417]:
                  - button [ref=e418]:
                    - img "Evening Sunset Over St. Andrew’s Descent" [ref=e419]
                  - generic: 1 of 12
                - generic [ref=e420]:
                  - heading "Evening Sunset Over St. Andrew’s Descent" [level=3] [ref=e422]
                  - button "More" [ref=e424]
                - paragraph [ref=e430]: A panoramic photo taken during the quiet golden hour after the light rainfall.
                - generic [ref=e431]:
                  - button "114" [ref=e432]:
                    - generic [aria-hidden] [ref=e433]: 😍
                  - button "78" [ref=e435]:
                    - generic [aria-hidden] [ref=e436]: ❤️
                  - button "React" [ref=e438] [cursor=pointer]
                  - generic [ref=e443]:
                    - button "19 comments" [ref=e444]
                    - button "Share post" [ref=e448] [cursor=pointer]
              - generic [ref=e453]:
                - generic [ref=e454]: 15:40
                - generic [ref=e455]:
                  - 'heading "Community Poll: Preferred Weekend Spot?" [level=3] [ref=e457]'
                  - button "More" [ref=e459]
                - paragraph [ref=e465]: "Cast your vote for the best outdoor work and chill spot in central Kyiv:"
                - generic [ref=e467]:
                  - generic [ref=e468]: Anonymous Poll
                  - heading "Which Kyiv park is your favorite for weekend walks?" [level=4] [ref=e475]
                  - generic [ref=e476]:
                    - button "Mariinsky Park & Viewpoint 245 28%" [ref=e477] [cursor=pointer]:
                      - generic [ref=e478]:
                        - generic [ref=e479]: Mariinsky Park & Viewpoint
                        - generic [ref=e482]:
                          - generic [ref=e483]: "245"
                          - generic [ref=e484]: 28%
                    - button "Botanical Garden (Pechersk) 312 35%" [ref=e485] [cursor=pointer]:
                      - generic [ref=e486]:
                        - generic [ref=e487]: Botanical Garden (Pechersk)
                        - generic [ref=e492]:
                          - generic [ref=e493]: "312"
                          - generic [ref=e494]: 35%
                    - button "Taras Shevchenko Park 128 15%" [ref=e495] [cursor=pointer]:
                      - generic [ref=e496]:
                        - generic [ref=e497]: Taras Shevchenko Park
                        - generic [ref=e500]:
                          - generic [ref=e501]: "128"
                          - generic [ref=e502]: 15%
                    - button "Podil Waterfront & River Station 194 22%" [ref=e503] [cursor=pointer]:
                      - generic [ref=e504]:
                        - generic [ref=e505]: Podil Waterfront & River Station
                        - generic [ref=e508]:
                          - generic [ref=e509]: "194"
                          - generic [ref=e510]: 22%
                  - generic [ref=e511]:
                    - generic [ref=e512]: 879 votes
                    - button "Retract vote" [ref=e513] [cursor=pointer]
                - generic [ref=e517]:
                  - button "180" [ref=e518]:
                    - generic [aria-hidden] [ref=e519]: 🔥
                  - button "95" [ref=e521]:
                    - generic [aria-hidden] [ref=e522]: 😍
                  - button "React" [ref=e524] [cursor=pointer]
                  - generic [ref=e529]:
                    - button "142 comments" [ref=e530]
                    - button "Share post" [ref=e534] [cursor=pointer]
              - generic [ref=e539]:
                - generic [ref=e540]: 14:20
                - generic [ref=e541]:
                  - heading "New Metro Station Architecture Project Approved" [level=3] [ref=e543]
                  - button "More" [ref=e545]
                - paragraph [ref=e551]: Kyiv city administration unveiled the finalized blueprints for the underground extension connecting northern districts.
                - generic [ref=e552]:
                  - button "92" [ref=e553]:
                    - generic [aria-hidden] [ref=e554]: 🔥
                  - button "54" [ref=e556]:
                    - generic [aria-hidden] [ref=e557]: ❤️
                  - button "31" [ref=e559]:
                    - generic [aria-hidden] [ref=e560]: 👏
                  - button "React" [ref=e562] [cursor=pointer]
                  - generic [ref=e567]:
                    - button "86 comments" [ref=e568]
                    - button "Share post" [ref=e572] [cursor=pointer]
              - generic [ref=e577]:
                - generic [ref=e578]: 10:35
                - generic [ref=e579]:
                  - button [ref=e580]:
                    - 'img "Behind the Scenes: The Kyiv Independent''s June Digest" [ref=e581]'
                  - generic: 1 of 230
                - generic [ref=e582]:
                  - 'heading "Behind the Scenes: The Kyiv Independent''s June Digest" [level=3] [ref=e584]'
                  - button "More" [ref=e586]
                - paragraph [ref=e592]: Explore our users photos made on this day. We've received over 200 photos.
                - generic [ref=e593]:
                  - button "28" [ref=e594]:
                    - generic [aria-hidden] [ref=e595]: 😱
                  - button "4" [ref=e597]:
                    - generic [aria-hidden] [ref=e598]: 😡
                  - button "36" [ref=e600]:
                    - generic [aria-hidden] [ref=e601]: 😍
                  - button "10" [ref=e603]:
                    - generic [aria-hidden] [ref=e604]: 🥶
                  - button "React" [ref=e606] [cursor=pointer]
                  - generic [ref=e611]:
                    - button "63 comments" [ref=e612]
                    - button "Share post" [ref=e616] [cursor=pointer]
              - generic [ref=e621]:
                - generic [ref=e622]: 10:30
                - generic [ref=e623]:
                  - heading "Ukraine keeps changing defense ministers." [level=3] [ref=e625]
                  - button "More" [ref=e627]
                - paragraph [ref=e633]: President Volodymyr Zelensky's unexpected dismissal of Ukraine's defense minister triggered protests across the country.
                - generic [ref=e634]:
                  - button "28" [ref=e635]:
                    - generic [aria-hidden] [ref=e636]: 😱
                  - button "4" [ref=e638]:
                    - generic [aria-hidden] [ref=e639]: 😡
                  - button "36" [ref=e641]:
                    - generic [aria-hidden] [ref=e642]: 😍
                  - button "10" [ref=e644]:
                    - generic [aria-hidden] [ref=e645]: 🥶
                  - button "React" [ref=e647] [cursor=pointer]
                  - generic [ref=e652]:
                    - button "44 comments" [ref=e653]
                    - button "Share post" [ref=e657] [cursor=pointer]
    - status [ref=e662]
    - alert [ref=e663]
```

# Test source

```ts
  164 | 
  165 | test.describe('Swipe-to-Reply on Message Bubbles (Desktop)', () => {
  166 |   test.beforeEach(async ({ page }) => {
  167 |     test.setTimeout(60000);
  168 |     await setupOnboardedApp(page);
  169 |     // Ensure chat list is visible
  170 |     await page.getByTestId('chat-item-katie').first().waitFor({ state: 'visible', timeout: 20000 });
  171 |     // Open a chat
  172 |     const chatItem = page.getByTestId('chat-item-katie').first();
  173 |     await chatItem.click();
  174 |     // Wait for chat screen to load
  175 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  176 |     // Wait for messages to load - bubble test IDs are bubble-{msg.id}
  177 |     await page.locator('[data-testid^="bubble-"]').first().waitFor({ state: 'attached', timeout: 20000 });
  178 |     await page.waitForTimeout(3000);
  179 |   });
  180 | 
  181 |   test('rightward swipe past threshold starts reply', async ({ page }) => {
  182 |     const bubbles = page.locator('[data-testid^="bubble-"]');
  183 |     const count = await bubbles.count();
  184 |     expect(count).toBeGreaterThan(0);
  185 |     
  186 |     const bubble = bubbles.first();
  187 |     await expect(bubble).toBeVisible({ timeout: 10000 });
  188 | 
  189 |     const bubbleBox = await bubble.boundingBox();
  190 |     expect(bubbleBox).not.toBeNull();
  191 | 
  192 |     // Perform rightward swipe past threshold (100px)
  193 |     await page.mouse.move(bubbleBox!.x + 20, bubbleBox!.y + bubbleBox!.height / 2);
  194 |     await page.mouse.down();
  195 |     await page.mouse.move(bubbleBox!.x + 120, bubbleBox!.y + bubbleBox!.height / 2, { steps: 10 });
  196 |     await page.mouse.up();
  197 | 
  198 |     await page.waitForTimeout(500);
  199 | 
  200 |     // Reply input should appear - use getByPlaceholder
  201 |     const replyInput = page.getByPlaceholder(/replying|type a message/i).first();
  202 |     await expect(replyInput).toBeVisible({ timeout: 3000 });
  203 |   });
  204 | 
  205 |   // Skipped: Reply indicator visibility and sub-threshold tests are flaky with mouse events
  206 |   // The swipe-to-reply uses pointer events which may not fully capture mouse simulation
  207 |   test.skip('rightward swipe on message bubble shows reply indicator', async ({ page }) => {
  208 |     // Would test: swipe shows visual indicator at 42px threshold
  209 |   });
  210 | 
  211 |   test.skip('swipe below threshold cancels and does not start reply', async ({ page }) => {
  212 |     // Would test: swipe < 42px doesn't trigger reply
  213 |   });
  214 | });
  215 | 
  216 | test.describe('Edge Swipe-to-Back (Desktop)', () => {
  217 |   test.beforeEach(async ({ page }) => {
  218 |     test.setTimeout(60000);
  219 |     await setupOnboardedApp(page);
  220 |     await page.getByTestId('chat-item-katie').first().waitFor({ state: 'visible', timeout: 20000 });
  221 |     // Open a chat
  222 |     const chatItem = page.getByTestId('chat-item-katie').first();
  223 |     await chatItem.click();
  224 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  225 |     await page.waitForTimeout(2000);
  226 |   });
  227 | 
  228 |   test('left-edge swipe navigates back to chat list', async ({ page }) => {
  229 |     // Start swipe from left edge (within 44px)
  230 |     const viewportSize = page.viewportSize();
  231 |     expect(viewportSize).not.toBeNull();
  232 | 
  233 |     // Start from left edge
  234 |     await page.mouse.move(10, viewportSize!.height / 2);
  235 |     await page.mouse.down();
  236 |     // Swipe rightward past 75px threshold
  237 |     await page.mouse.move(120, viewportSize!.height / 2, { steps: 15 });
  238 |     await page.mouse.up();
  239 | 
  240 |     await page.waitForTimeout(500);
  241 | 
  242 |     // Should navigate back to chat list
  243 |     await expect(page.getByTestId('chat-item-katie').first()).toBeVisible({ timeout: 5000 });
  244 |   });
  245 | 
  246 |   test('short edge swipe does not navigate back', async ({ page }) => {
  247 |     const viewportSize = page.viewportSize();
  248 |     expect(viewportSize).not.toBeNull();
  249 | 
  250 |     // Start from left edge but swipe short distance
  251 |     await page.mouse.move(10, viewportSize!.height / 2);
  252 |     await page.mouse.down();
  253 |     await page.mouse.move(40, viewportSize!.height / 2, { steps: 5 });
  254 |     await page.mouse.up();
  255 | 
  256 |     await page.waitForTimeout(500);
  257 | 
  258 |     // Should stay on chat screen
  259 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 3000 });
  260 |   });
  261 | });
  262 | 
  263 | test.describe('ChannelScreen Lightbox Pinch & Pan (Desktop)', () => {
> 264 |   test.beforeEach(async ({ page }) => {
      |        ^ Test timeout of 60000ms exceeded while running "beforeEach" hook.
  265 |     test.setTimeout(60000);
  266 |     await setupOnboardedApp(page);
  267 |     // Go to Channels tab
  268 |     await page.getByRole('button', { name: /^Channels$/ }).first().click({ force: true });
  269 |     await page.waitForTimeout(2000);
  270 |     // Open a channel
  271 |     const channelButton = page.getByRole('button', { name: /Real Kyiv Life/i }).first();
  272 |     await expect(channelButton).toBeVisible({ timeout: 10000 });
  273 |     await channelButton.click();
  274 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  275 |     await page.waitForTimeout(3000);
  276 |     // Click on an image to open lightbox
  277 |     const imageButton = page.locator('[data-testid^="bubble-"]').filter({ has: page.locator('img') }).first();
  278 |     if (await imageButton.isVisible({ timeout: 5000 }).catch(() => false)) {
  279 |       await imageButton.click();
  280 |       await page.waitForTimeout(1000);
  281 |     }
  282 |   });
  283 | 
  284 |   test('pinch-to-zoom on channel image lightbox', async ({ page }) => {
  285 |     // Check if lightbox is open
  286 |     const lightboxImage = page.locator('[class*="max-h-[85vh]"]').first();
  287 |     if (!(await lightboxImage.isVisible({ timeout: 5000 }).catch(() => false))) {
  288 |       test.skip('No image in lightbox to test pinch-zoom');
  289 |     }
  290 |     
  291 |     const box = await lightboxImage.boundingBox();
  292 |     expect(box).not.toBeNull();
  293 |     
  294 |     // Two-finger pinch (simulate with two mouse movements - approximate)
  295 |     // Start with two fingers close together
  296 |     await page.mouse.move(box!.x + box!.width / 2 - 20, box!.y + box!.height / 2);
  297 |     await page.mouse.down();
  298 |     await page.mouse.move(box!.x + box!.width / 2 - 100, box!.y + box!.height / 2, { steps: 10 });
  299 |     await page.mouse.up();
  300 |     
  301 |     await page.waitForTimeout(500);
  302 |     
  303 |     // Image should be scaled (transform should change)
  304 |     const style = await lightboxImage.getAttribute('style');
  305 |     expect(style).toContain('scale(');
  306 |   });
  307 | 
  308 |   test('drag-to-pan on zoomed channel image lightbox', async ({ page }) => {
  309 |     const lightboxImage = page.locator('[class*="max-h-[85vh]"]').first();
  310 |     if (!(await lightboxImage.isVisible({ timeout: 5000 }).catch(() => false))) {
  311 |       test.skip('No image in lightbox to test pan');
  312 |     }
  313 |     
  314 |     // First zoom in (need scale > 1 for pan to work)
  315 |     const box = await lightboxImage.boundingBox();
  316 |     expect(box).not.toBeNull();
  317 |     
  318 |     // Simulate zoom with wheel (ctrl+wheel)
  319 |     await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  320 |     await page.mouse.wheel(0, -300); // zoom in
  321 |     
  322 |     await page.waitForTimeout(500);
  323 |     
  324 |     // Now drag to pan
  325 |     await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  326 |     await page.mouse.down();
  327 |     await page.mouse.move(box!.x + box!.width / 2 + 100, box!.y + box!.height / 2 + 50, { steps: 10 });
  328 |     await page.mouse.up();
  329 |     
  330 |     await page.waitForTimeout(500);
  331 |     
  332 |     // Image position should change (transform should have translate)
  333 |     const style = await lightboxImage.getAttribute('style');
  334 |     expect(style).toContain('translate(');
  335 |   });
  336 | });
  337 | 
  338 | test.describe('VideoPlayer Touch Gestures (Desktop)', () => {
  339 |   test.beforeEach(async ({ page }) => {
  340 |     test.setTimeout(60000);
  341 |     await setupOnboardedApp(page);
  342 |     // Go to Chats tab
  343 |     await page.getByTestId('chat-item-katie').first().waitFor({ state: 'visible', timeout: 20000 });
  344 |     const chatItem = page.getByTestId('chat-item-katie').first();
  345 |     await chatItem.click();
  346 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  347 |     await page.waitForTimeout(3000);
  348 |     // Find a video message bubble
  349 |     const videoBubble = page.locator('[data-testid^="bubble-"]').filter({ has: page.locator('video') }).first();
  350 |     if (await videoBubble.isVisible({ timeout: 5000 }).catch(() => false)) {
  351 |       await videoBubble.click();
  352 |       await page.waitForTimeout(1000);
  353 |     }
  354 |   });
  355 | 
  356 |   test('tap on video toggles play/pause', async ({ page }) => {
  357 |     const videoPlayer = page.locator('video').first();
  358 |     if (!(await videoPlayer.isVisible({ timeout: 5000 }).catch(() => false))) {
  359 |       test.skip('No video player visible');
  360 |     }
  361 |     
  362 |     // Tap center of video
  363 |     const box = await videoPlayer.boundingBox();
  364 |     expect(box).not.toBeNull();
```