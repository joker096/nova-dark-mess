# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: search-and-folders.spec.ts >> Search & Folders Workflows >> Search filters: photos, videos, links, files
- Location: e2e\search-and-folders.spec.ts:96:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: /Real Kyiv Life/i }).first()
    - locator resolved to <div tabindex="0" role="button" data-testid="chat-item-kyiv-channel" aria-label="Chat with Real Kyiv Life" class="group relative border rounded-xl p-2 transition-all duration-150 cursor-pointer flex items-center gap-2 shadow-sm nova-chat-item-density-comfortable   bg-[var(--nova-surface-raised)]/90 hover:bg-[var(--nova-surface-high)] active:bg-[var(--nova-surface-high)] border-[var(--nova-border-color)]">…</div>
  - attempting click action
    2 × waiting for element to be visible, enabled and stable
      - element is visible, enabled and stable
      - scrolling into view if needed
      - done scrolling
      - <button type="button" class="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/5 py-2 text-xs font-semibold text-[var(--nova-accent-color)] transition hover:bg-[var(--nova-accent-color)]/10 active:scale-[0.99]">…</button> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
    - retrying click action
    - waiting 20ms
    2 × waiting for element to be visible, enabled and stable
      - element is visible, enabled and stable
      - scrolling into view if needed
      - done scrolling
      - <div class="shrink-0 border-t border-[var(--nova-border-color)] p-2.5">…</div> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
    - retrying click action
      - waiting 100ms
    11 × waiting for element to be visible, enabled and stable
       - element is visible, enabled and stable
       - scrolling into view if needed
       - done scrolling
       - <div class="shrink-0 border-t border-[var(--nova-border-color)] p-2.5">…</div> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
     - retrying click action
       - waiting 500ms
       - waiting for element to be visible, enabled and stable
       - element is visible, enabled and stable
       - scrolling into view if needed
       - done scrolling
       - <button type="button" class="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/5 py-2 text-xs font-semibold text-[var(--nova-accent-color)] transition hover:bg-[var(--nova-accent-color)]/10 active:scale-[0.99]">…</button> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
     - retrying click action
       - waiting 500ms
       - waiting for element to be visible, enabled and stable
       - element is visible, enabled and stable
       - scrolling into view if needed
       - done scrolling
       - <div class="shrink-0 border-t border-[var(--nova-border-color)] p-2.5">…</div> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
     - retrying click action
       - waiting 500ms
       - waiting for element to be visible, enabled and stable
       - element is visible, enabled and stable
       - scrolling into view if needed
       - done scrolling
       - <div class="shrink-0 border-t border-[var(--nova-border-color)] p-2.5">…</div> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
     - retrying click action
       - waiting 500ms
    - waiting for element to be visible, enabled and stable
    - element is visible, enabled and stable
    - scrolling into view if needed
    - done scrolling
    - <div class="shrink-0 border-t border-[var(--nova-border-color)] p-2.5">…</div> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
  - retrying click action
    - waiting 500ms
    - waiting for element to be visible, enabled and stable
    - element is visible, enabled and stable
    - scrolling into view if needed
    - done scrolling
    - <button type="button" class="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/5 py-2 text-xs font-semibold text-[var(--nova-accent-color)] transition hover:bg-[var(--nova-accent-color)]/10 active:scale-[0.99]">…</button> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
  - retrying click action
    - waiting 500ms
    - waiting for element to be visible, enabled and stable
    - element is visible, enabled and stable
    - scrolling into view if needed
    - done scrolling
    - <div class="shrink-0 border-t border-[var(--nova-border-color)] p-2.5">…</div> from <div class="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">…</div> subtree intercepts pointer events
  - retrying click action
    - waiting 500ms
    - waiting for element to be visible, enabled and stable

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
      - complementary [ref=e6]:
        - navigation [ref=e7]:
          - button "16" [ref=e9] [cursor=pointer]
          - generic [ref=e13]:
            - button "Channels" [active] [ref=e14] [cursor=pointer]
            - tooltip "Channels"
          - button "Folders" [ref=e18] [cursor=pointer]
        - generic [ref=e21]:
          - button "Settings" [ref=e22] [cursor=pointer]
          - button "NO Premium active" [ref=e26] [cursor=pointer]:
            - generic [ref=e27]: "NO"
            - generic "Premium active" [ref=e28]
      - generic [ref=e32]:
        - generic [ref=e33]:
          - generic [ref=e34]:
            - heading "@nova_user" [level=1] [ref=e35]
            - generic [ref=e36]:
              - button "New Chat" [ref=e37] [cursor=pointer]
              - button "Menu" [ref=e43] [cursor=pointer]
          - generic:
            - generic:
              - textbox "Search chats..."
              - generic: ⌘K
          - generic [ref=e50]:
            - button "Add Story" [ref=e51] [cursor=pointer]
            - button "Story from Melinda" [ref=e55] [cursor=pointer]:
              - generic [ref=e58]: "4"
              - generic [ref=e59]: Melinda
            - button "Story from Sergey" [ref=e62] [cursor=pointer]:
              - generic [ref=e65]: "3"
              - generic [ref=e66]: Sergey
            - button "Story from Veronika" [ref=e69] [cursor=pointer]:
              - generic [ref=e72]: "5"
              - generic [ref=e73]: Veronika
            - button "Story from Miles" [ref=e76] [cursor=pointer]:
              - generic [ref=e79]: "8"
              - generic [ref=e80]: Miles
          - generic [ref=e83]:
            - button "Chat with Katie Rogers" [ref=e85] [cursor=pointer]:
              - generic [ref=e86]: KA
              - generic [ref=e89]:
                - generic [ref=e90]:
                  - heading "Katie Rogers" [level=2] [ref=e92]
                  - generic [ref=e93]: 17 mins
                - paragraph [ref=e95]: "Charlotte : Are they still open at sunday? We can give them a visit."
            - button "Chat with Thailand Trip" [ref=e104] [cursor=pointer]:
              - generic [ref=e110]:
                - generic [ref=e111]:
                  - heading "Thailand Trip" [level=2] [ref=e113]
                  - generic [ref=e114]: 24 mins
                - paragraph [ref=e116]: Any chance to fo that tomorrow? We going hard, haha
            - button "Chat with Kurt Williamson" [ref=e118] [cursor=pointer]:
              - generic [ref=e119]: KU
              - generic [ref=e122]:
                - generic [ref=e123]:
                  - heading "Kurt Williamson" [level=2] [ref=e125]
                  - generic [ref=e126]: 38 mins
                - generic [ref=e127]:
                  - paragraph [ref=e128]: "Charlotte : Are they still open at sunday? We can give them a visit."
                  - generic [ref=e129]: "3"
            - button "Chat with Stacy Roberts" [ref=e132] [cursor=pointer]:
              - generic [ref=e134]:
                - generic [ref=e135]: ST
                - generic "chats.online" [ref=e136]
              - generic [ref=e137]:
                - generic [ref=e138]:
                  - heading "Stacy Roberts" [level=2] [ref=e140]
                  - generic [ref=e141]: 40 mins
                - paragraph [ref=e143]: "Charlotte : Are they still open at sunday? We can give them a visit."
            - button "Chat with Daniel Bowey" [ref=e145] [cursor=pointer]:
              - generic [ref=e146]: DA
              - generic [ref=e149]:
                - generic [ref=e150]:
                  - heading "Daniel Bowey" [level=2] [ref=e152]
                  - generic [ref=e153]: 2 hours
                - paragraph [ref=e155]: "Charlotte : Are they still open at sunday? We can give them a visit."
            - button "Chat with Real Kyiv Life" [ref=e157] [cursor=pointer]:
              - generic [ref=e162]:
                - generic [ref=e163]:
                  - heading "Real Kyiv Life" [level=2] [ref=e165]
                  - generic [ref=e166]: 10:35
                - generic [ref=e167]:
                  - paragraph [ref=e168]: Ukraine keeps changing defense ministers. President Volodymyr Zelensky...
                  - generic [ref=e169]: "12"
        - generic [ref=e172]:
          - generic [ref=e173]:
            - generic [ref=e174]:
              - heading "Channels" [level=3] [ref=e175]
              - generic [ref=e176]: "1"
            - generic [ref=e177]:
              - button "Search channels..." [ref=e178] [cursor=pointer]
              - button "Create channel" [ref=e183] [cursor=pointer]
              - button "Menu" [ref=e186] [cursor=pointer]
          - textbox "Search channels..." [ref=e194]
          - generic [ref=e196]:
            - heading "Recommended" [level=3] [ref=e197]
            - button "RK Real Kyiv Life Popular channels Daily stories, photos and city news from Kyiv. Remove from popular" [ref=e199]:
              - generic [ref=e200]: RK
              - generic [ref=e203]:
                - generic [ref=e204]:
                  - heading "Real Kyiv Life" [level=3] [ref=e205]
                  - img "Popular channels" [ref=e206]
                - text: Daily stories, photos and city news from Kyiv.
              - button "Remove from popular" [ref=e208]
          - button "Create channel" [ref=e213]
      - main [ref=e215]:
        - generic [ref=e217]:
          - generic [ref=e220]:
            - button "Switch channel" [ref=e221] [cursor=pointer]:
              - generic [ref=e222]: RK
              - generic [ref=e225]:
                - generic [ref=e226]: Real Kyiv Life
                - generic [ref=e228]: 3.5M subscribers
                - generic [ref=e229]: Daily stories, photos and city news from Kyiv.
            - button "Search" [ref=e230] [cursor=pointer]
            - button "Disable notifications" [ref=e235] [cursor=pointer]
            - button "More" [ref=e240] [cursor=pointer]
          - generic [ref=e246]:
            - generic [ref=e247]:
              - button "Previous month" [ref=e248] [cursor=pointer]
              - generic [ref=e252]:
                - button "Go to month (Premium)" [ref=e253]: November 2026
                - button "Today" [ref=e256]
              - button "Next month" [ref=e257] [cursor=pointer]
            - grid "November 2026" [ref=e261]:
              - button "Sun 1" [ref=e262]:
                - generic [ref=e263]: Sun
                - generic [ref=e264]: "1"
              - button "Mon 2" [ref=e265]:
                - generic [ref=e266]: Mon
                - generic [ref=e267]: "2"
              - button "Tue 3" [ref=e268]:
                - generic [ref=e269]: Tue
                - generic [ref=e270]: "3"
              - button "Wed 4" [ref=e271]:
                - generic [ref=e272]: Wed
                - generic [ref=e273]: "4"
              - button "Thu 5" [ref=e274]:
                - generic [ref=e275]: Thu
                - generic [ref=e276]: "5"
              - button "Fri 6" [ref=e277]:
                - generic [ref=e278]: Fri
                - generic [ref=e279]: "6"
              - button "Sat 7" [ref=e280]:
                - generic [ref=e281]: Sat
                - generic [ref=e282]: "7"
              - button "Sun 8" [ref=e283]:
                - generic [ref=e284]: Sun
                - generic [ref=e285]: "8"
              - button "Mon 9" [ref=e286]:
                - generic [ref=e287]: Mon
                - generic [ref=e288]: "9"
              - button "Tue 10" [ref=e289]:
                - generic [ref=e290]: Tue
                - generic [ref=e291]: "10"
              - button "Wed 11" [ref=e292]:
                - generic [ref=e293]: Wed
                - generic [ref=e294]: "11"
              - button "Thu 12" [ref=e295]:
                - generic [ref=e296]: Thu
                - generic [ref=e297]: "12"
              - button "Fri 13" [ref=e298]:
                - generic [ref=e299]: Fri
                - generic [ref=e300]: "13"
              - button "Sat 14" [ref=e301]:
                - generic [ref=e302]: Sat
                - generic [ref=e303]: "14"
              - button "Sun 15" [ref=e304]:
                - generic [ref=e305]: Sun
                - generic [ref=e306]: "15"
              - button "Mon 16" [ref=e307]:
                - generic [ref=e308]: Mon
                - generic [ref=e309]: "16"
              - button "Tue 17" [ref=e310]:
                - generic [ref=e311]: Tue
                - generic [ref=e312]: "17"
              - button "Wed 18" [ref=e313]:
                - generic [ref=e314]: Wed
                - generic [ref=e315]: "18"
              - button "Thu 19" [ref=e316]:
                - generic [ref=e317]: Thu
                - generic [ref=e318]: "19"
              - button "Fri 20" [ref=e319]:
                - generic [ref=e320]: Fri
                - generic [ref=e321]: "20"
              - button "Sat 21" [ref=e322]:
                - generic [ref=e323]: Sat
                - generic [ref=e324]: "21"
              - button "Sun 22" [ref=e325]:
                - generic [ref=e326]: Sun
                - generic [ref=e327]: "22"
              - button "Mon 23" [ref=e328]:
                - generic [ref=e329]: Mon
                - generic [ref=e330]: "23"
              - button "Tue 24" [ref=e331]:
                - generic [ref=e332]: Tue
                - generic [ref=e333]: "24"
              - button "Wed 25" [ref=e334]:
                - generic [ref=e335]: Wed
                - generic [ref=e336]: "25"
              - button "Thu 26" [ref=e337]:
                - generic [ref=e338]: Thu
                - generic [ref=e339]: "26"
              - button "Fri 27" [ref=e340]:
                - generic [ref=e341]: Fri
                - generic [ref=e342]: "27"
              - button "Sat 28" [ref=e347]:
                - generic [ref=e348]: Sat
                - generic [ref=e349]: "28"
              - button "Sun 29" [ref=e350]:
                - generic [ref=e351]: Sun
                - generic [ref=e352]: "29"
              - button "Mon 30" [ref=e353]:
                - generic [ref=e354]: Mon
                - generic [ref=e355]: "30"
          - generic [ref=e356]:
            - generic [ref=e357]: Friday, November 27
            - generic [ref=e360]: 6 posts
            - generic [ref=e362]:
              - generic [ref=e363]: Friday, November 27
              - generic [ref=e364]:
                - generic [ref=e365]: 19:30
                - button "2:45" [ref=e367]
                - generic [ref=e370]:
                  - 'heading "Kyiv by Drone: Aerial Tour of the Capital" [level=3] [ref=e372]'
                  - button "More" [ref=e374]
                - paragraph [ref=e380]: Watch our exclusive 4K aerial footage of Kyiv landmarks — Maidan, St. Sophia, Lavra, and the Dnipro river bridges.
                - generic [ref=e381]:
                  - button "892" [ref=e382]:
                    - generic [aria-hidden] [ref=e383]: 😍
                  - button "456" [ref=e385]:
                    - generic [aria-hidden] [ref=e386]: 🔥
                  - button "234" [ref=e388]:
                    - generic [aria-hidden] [ref=e389]: 👏
                  - button "78" [ref=e391]:
                    - generic [aria-hidden] [ref=e392]: 🥶
                  - button "React" [ref=e394] [cursor=pointer]
                  - generic [ref=e399]:
                    - button "256 comments" [ref=e400]
                    - button "Share post" [ref=e404] [cursor=pointer]
              - generic [ref=e409]:
                - generic [ref=e410]: 18:15
                - generic [ref=e411]:
                  - button [ref=e412]:
                    - img "Evening Sunset Over St. Andrew’s Descent" [ref=e413]
                  - generic: 1 of 12
                - generic [ref=e414]:
                  - heading "Evening Sunset Over St. Andrew’s Descent" [level=3] [ref=e416]
                  - button "More" [ref=e418]
                - paragraph [ref=e424]: A panoramic photo taken during the quiet golden hour after the light rainfall.
                - generic [ref=e425]:
                  - button "114" [ref=e426]:
                    - generic [aria-hidden] [ref=e427]: 😍
                  - button "78" [ref=e429]:
                    - generic [aria-hidden] [ref=e430]: ❤️
                  - button "React" [ref=e432] [cursor=pointer]
                  - generic [ref=e437]:
                    - button "19 comments" [ref=e438]
                    - button "Share post" [ref=e442] [cursor=pointer]
              - generic [ref=e447]:
                - generic [ref=e448]: 15:40
                - generic [ref=e449]:
                  - 'heading "Community Poll: Preferred Weekend Spot?" [level=3] [ref=e451]'
                  - button "More" [ref=e453]
                - paragraph [ref=e459]: "Cast your vote for the best outdoor work and chill spot in central Kyiv:"
                - generic [ref=e461]:
                  - generic [ref=e462]: Anonymous Poll
                  - heading "Which Kyiv park is your favorite for weekend walks?" [level=4] [ref=e469]
                  - generic [ref=e470]:
                    - button "Mariinsky Park & Viewpoint 245 28%" [ref=e471] [cursor=pointer]:
                      - generic [ref=e472]:
                        - generic [ref=e473]: Mariinsky Park & Viewpoint
                        - generic [ref=e476]:
                          - generic [ref=e477]: "245"
                          - generic [ref=e478]: 28%
                    - button "Botanical Garden (Pechersk) 312 35%" [ref=e479] [cursor=pointer]:
                      - generic [ref=e480]:
                        - generic [ref=e481]: Botanical Garden (Pechersk)
                        - generic [ref=e486]:
                          - generic [ref=e487]: "312"
                          - generic [ref=e488]: 35%
                    - button "Taras Shevchenko Park 128 15%" [ref=e489] [cursor=pointer]:
                      - generic [ref=e490]:
                        - generic [ref=e491]: Taras Shevchenko Park
                        - generic [ref=e494]:
                          - generic [ref=e495]: "128"
                          - generic [ref=e496]: 15%
                    - button "Podil Waterfront & River Station 194 22%" [ref=e497] [cursor=pointer]:
                      - generic [ref=e498]:
                        - generic [ref=e499]: Podil Waterfront & River Station
                        - generic [ref=e502]:
                          - generic [ref=e503]: "194"
                          - generic [ref=e504]: 22%
                  - generic [ref=e505]:
                    - generic [ref=e506]: 879 votes
                    - button "Retract vote" [ref=e507] [cursor=pointer]
                - generic [ref=e511]:
                  - button "180" [ref=e512]:
                    - generic [aria-hidden] [ref=e513]: 🔥
                  - button "95" [ref=e515]:
                    - generic [aria-hidden] [ref=e516]: 😍
                  - button "React" [ref=e518] [cursor=pointer]
                  - generic [ref=e523]:
                    - button "142 comments" [ref=e524]
                    - button "Share post" [ref=e528] [cursor=pointer]
              - generic [ref=e533]:
                - generic [ref=e534]: 14:20
                - generic [ref=e535]:
                  - heading "New Metro Station Architecture Project Approved" [level=3] [ref=e537]
                  - button "More" [ref=e539]
                - paragraph [ref=e545]: Kyiv city administration unveiled the finalized blueprints for the underground extension connecting northern districts.
                - generic [ref=e546]:
                  - button "92" [ref=e547]:
                    - generic [aria-hidden] [ref=e548]: 🔥
                  - button "54" [ref=e550]:
                    - generic [aria-hidden] [ref=e551]: ❤️
                  - button "31" [ref=e553]:
                    - generic [aria-hidden] [ref=e554]: 👏
                  - button "React" [ref=e556] [cursor=pointer]
                  - generic [ref=e561]:
                    - button "86 comments" [ref=e562]
                    - button "Share post" [ref=e566] [cursor=pointer]
              - generic [ref=e571]:
                - generic [ref=e572]: 10:35
                - generic [ref=e573]:
                  - button [ref=e574]:
                    - 'img "Behind the Scenes: The Kyiv Independent''s June Digest" [ref=e575]'
                  - generic: 1 of 230
                - generic [ref=e576]:
                  - 'heading "Behind the Scenes: The Kyiv Independent''s June Digest" [level=3] [ref=e578]'
                  - button "More" [ref=e580]
                - paragraph [ref=e586]: Explore our users photos made on this day. We've received over 200 photos.
                - generic [ref=e587]:
                  - button "28" [ref=e588]:
                    - generic [aria-hidden] [ref=e589]: 😱
                  - button "4" [ref=e591]:
                    - generic [aria-hidden] [ref=e592]: 😡
                  - button "36" [ref=e594]:
                    - generic [aria-hidden] [ref=e595]: 😍
                  - button "10" [ref=e597]:
                    - generic [aria-hidden] [ref=e598]: 🥶
                  - button "React" [ref=e600] [cursor=pointer]
                  - generic [ref=e605]:
                    - button "63 comments" [ref=e606]
                    - button "Share post" [ref=e610] [cursor=pointer]
              - generic [ref=e615]:
                - generic [ref=e616]: 10:30
                - generic [ref=e617]:
                  - heading "Ukraine keeps changing defense ministers." [level=3] [ref=e619]
                  - button "More" [ref=e621]
                - paragraph [ref=e627]: President Volodymyr Zelensky's unexpected dismissal of Ukraine's defense minister triggered protests across the country.
                - generic [ref=e628]:
                  - button "28" [ref=e629]:
                    - generic [aria-hidden] [ref=e630]: 😱
                  - button "4" [ref=e632]:
                    - generic [aria-hidden] [ref=e633]: 😡
                  - button "36" [ref=e635]:
                    - generic [aria-hidden] [ref=e636]: 😍
                  - button "10" [ref=e638]:
                    - generic [aria-hidden] [ref=e639]: 🥶
                  - button "React" [ref=e641] [cursor=pointer]
                  - generic [ref=e646]:
                    - button "44 comments" [ref=e647]
                    - button "Share post" [ref=e651] [cursor=pointer]
    - status [ref=e656]
    - alert [ref=e657]
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | 
  3   | async function setupOnboardedApp(page) {
  4   |   await page.addInitScript(() => {
  5   |     localStorage.setItem(
  6   |       'nova_onboarding_v1',
  7   |       JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
  8   |     );
  9   |     localStorage.setItem('nova_app_theme', 'dark');
  10  |     localStorage.setItem('nova_font_size', 'medium');
  11  |   });
  12  |   await page.goto('/');
  13  |   await page.waitForTimeout(3000);
  14  | }
  15  | 
  16  | test.describe('Search & Folders Workflows', () => {
  17  |   test.beforeEach(async ({ page }) => {
  18  |     await setupOnboardedApp(page);
  19  |   });
  20  | 
  21  |   test('Global message search works', async ({ page }) => {
  22  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  23  |     
  24  |     await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
  25  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
  26  |     
  27  |     await page.keyboard.press('Control+K');
  28  |     const searchButton = page.getByRole('button', { name: /search/i }).first();
  29  |     if (await searchButton.isVisible({ timeout: 2000 })) {
  30  |       await searchButton.click();
  31  |     }
  32  |     
  33  |     const searchInput = page.getByPlaceholder(/search/i).first();
  34  |     await expect(searchInput).toBeVisible({ timeout: 3000 });
  35  |     await searchInput.fill('Hello');
  36  |     
  37  |     await expect(page.getByText('Hello')).toBeVisible({ timeout: 3000 });
  38  |   });
  39  | 
  40  |   test('Channel search filters posts', async ({ page }) => {
  41  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  42  |     await page.getByRole('button', { name: 'Channels' }).click();
  43  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
  44  |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
  45  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  46  |     
  47  |     const searchInput = page.getByPlaceholder(/search/i).first();
  48  |     if (await searchInput.isVisible({ timeout: 3000 })) {
  49  |       await searchInput.fill('Welcome');
  50  |       await expect(page.getByText('Welcome to Real Kyiv Life!')).toBeVisible({ timeout: 3000 });
  51  |       
  52  |       await searchInput.fill('xyz123');
  53  |       await expect(page.getByText('No posts found')).toBeVisible({ timeout: 3000 });
  54  |     }
  55  |   });
  56  | 
  57  |   test('Chat folders: create and switch', async ({ page }) => {
  58  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  59  |     
  60  |     const folderButton = page.getByRole('button', { name: /folder/i }).first();
  61  |     if (await folderButton.isVisible({ timeout: 2000 })) {
  62  |       await folderButton.click();
  63  |       
  64  |       await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
  65  |       await expect(page.getByText('All')).toBeVisible({ timeout: 2000 });
  66  |       
  67  |       const createButton = page.getByRole('button', { name: /create|new folder/i }).first();
  68  |       if (await createButton.isVisible({ timeout: 2000 })) {
  69  |         await createButton.click();
  70  |         
  71  |         const nameInput = page.getByPlaceholder(/folder name/i).first();
  72  |         await nameInput.fill('Work');
  73  |         await page.getByRole('button', { name: /create|save/i }).first().click();
  74  |         
  75  |         await expect(page.getByText('Work')).toBeVisible({ timeout: 3000 });
  76  |       }
  77  |       
  78  |       await page.keyboard.press('Escape');
  79  |     }
  80  |   });
  81  | 
  82  |   test('Folder filtering works', async ({ page }) => {
  83  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  84  |     
  85  |     const folderButton = page.getByRole('button', { name: /folder/i }).first();
  86  |     if (await folderButton.isVisible({ timeout: 2000 })) {
  87  |       await folderButton.click();
  88  |       await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
  89  |       
  90  |       await page.getByRole('button', { name: 'All' }).click();
  91  |       
  92  |       await expect(page.getByRole('navigation')).toBeVisible({ timeout: 3000 });
  93  |     }
  94  |   });
  95  | 
  96  |   test('Search filters: photos, videos, links, files', async ({ page }) => {
  97  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  98  |     await page.getByRole('button', { name: 'Channels' }).click();
  99  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
> 100 |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
      |                                                                         ^ Error: locator.click: Test timeout of 30000ms exceeded.
  101 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  102 |     
  103 |     const searchButton = page.getByRole('button', { name: /search/i }).first();
  104 |     if (await searchButton.isVisible({ timeout: 2000 })) {
  105 |       await searchButton.click();
  106 |       
  107 |       await expect(page.getByRole('button', { name: /photos/i })).toBeVisible({ timeout: 3000 });
  108 |       await expect(page.getByRole('button', { name: /videos/i })).toBeVisible({ timeout: 3000 });
  109 |       await expect(page.getByRole('button', { name: /links/i })).toBeVisible({ timeout: 3000 });
  110 |       await expect(page.getByRole('button', { name: /files/i })).toBeVisible({ timeout: 3000 });
  111 |       
  112 |       await page.getByRole('button', { name: /photos/i }).click();
  113 |       await expect(page.getByRole('button', { name: /photos/i })).toHaveAttribute('aria-pressed', 'true', { timeout: 2000 });
  114 |     }
  115 |   });
  116 | });
```