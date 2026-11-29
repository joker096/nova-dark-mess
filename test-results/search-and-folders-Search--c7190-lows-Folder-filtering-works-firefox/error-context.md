# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: search-and-folders.spec.ts >> Search & Folders Workflows >> Folder filtering works
- Location: e2e\search-and-folders.spec.ts:82:3

# Error details

```
Error: locator.click: Error: strict mode violation: getByRole('button', { name: 'All' }) resolved to 2 elements:
    1) <button type="button" title="Voice Call" aria-label="Voice Call" class="relative shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full transition cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 w-9 h-9 min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36…>…</button> aka getByRole('button', { name: 'Voice Call' })
    2) <button type="button" title="Video Call" aria-label="Video Call" class="relative shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full transition cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 w-9 h-9 min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36…>…</button> aka getByRole('button', { name: 'Video Call' })

Call log:
  - waiting for getByRole('button', { name: 'All' })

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
          - button "Channels" [ref=e16] [cursor=pointer]
          - button "Folders" [ref=e23] [cursor=pointer]
        - generic [ref=e26]:
          - button "Settings" [ref=e27] [cursor=pointer]
          - button "NO Premium active" [ref=e31] [cursor=pointer]:
            - generic [ref=e32]: "NO"
            - generic "Premium active" [ref=e33]
      - generic [ref=e38]:
        - generic [ref=e39]:
          - heading "@nova_user" [level=1] [ref=e40]
          - generic [ref=e41]:
            - button "New Chat" [ref=e42] [cursor=pointer]
            - button "Menu" [ref=e48] [cursor=pointer]
        - generic:
          - generic:
            - textbox "Search chats..."
            - generic: ⌘K
        - generic [ref=e55]:
          - button "Add Story" [ref=e56] [cursor=pointer]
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
            - generic [ref=e126]: KU
            - generic [ref=e129]:
              - generic [ref=e130]:
                - heading "Kurt Williamson" [level=2] [ref=e132]
                - generic [ref=e133]: 38 mins
              - generic [ref=e134]:
                - paragraph [ref=e135]: "Charlotte : Are they still open at sunday? We can give them a visit."
                - generic [ref=e136]: "3"
          - button "Chat with Stacy Roberts" [ref=e139] [cursor=pointer]:
            - generic [ref=e141]:
              - generic [ref=e142]: ST
              - generic "chats.online" [ref=e143]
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
        - dialog "Chat Folders" [ref=e179]:
          - generic [ref=e180]:
            - generic [ref=e187]:
              - heading "Chat Folders" [level=3] [ref=e188]
              - paragraph [ref=e189]: Organize chats into custom categories
            - button "Close" [active] [ref=e190] [cursor=pointer]
          - tablist [ref=e194]:
            - tab "New Folder Ctrl+1" [selected] [ref=e195] [cursor=pointer]:
              - generic [ref=e201]: New Folder
              - generic [ref=e203]: Ctrl+1
            - tab "Manage (5) Ctrl+2" [ref=e204] [cursor=pointer]:
              - generic [ref=e208]: Manage (5)
              - generic [ref=e209]: Ctrl+2
            - tab "Notifications Ctrl+3" [ref=e210] [cursor=pointer]:
              - generic [ref=e215]: Notifications
              - generic [ref=e216]: Ctrl+3
          - generic [ref=e219]:
            - generic [ref=e220]:
              - generic [ref=e223]:
                - heading "Folder Name" [level=3] [ref=e224]
                - text: This name will be shown in the folder list and on the tab
              - textbox "e.g. Work, Personal, Channels, Crypto" [ref=e225]
            - generic [ref=e226]:
              - generic [ref=e229]:
                - heading "Folder Icon" [level=3] [ref=e230]
                - text: Choose an icon to help quickly identify the folder
              - generic [ref=e231]:
                - button "Folder" [pressed] [ref=e232] [cursor=pointer]
                - button "Personal" [ref=e235] [cursor=pointer]
                - button "Work" [ref=e239] [cursor=pointer]
                - button "Channel" [ref=e245] [cursor=pointer]
                - button "Favorite" [ref=e252] [cursor=pointer]
                - button "Group" [ref=e255] [cursor=pointer]
                - button "Shield" [ref=e261] [cursor=pointer]
                - button "Crown" [ref=e264] [cursor=pointer]
                - button "Gift" [ref=e267] [cursor=pointer]
                - button "Rocket" [ref=e273] [cursor=pointer]
                - button "Sparkles" [ref=e278] [cursor=pointer]
                - button "Heart" [ref=e281] [cursor=pointer]
            - generic [ref=e284]:
              - generic [ref=e287]:
                - heading "Chats" [level=3] [ref=e288]
                - text: Select which chats will be included in this folder
              - generic [ref=e289]:
                - generic [ref=e290]: Included Chats (0 of 6)
                - group "Filter chat types" [ref=e291]:
                  - button "Direct chats" [ref=e292] [cursor=pointer]
                  - button "Groups" [ref=e297] [cursor=pointer]
                  - button "Channels" [ref=e304] [cursor=pointer]
              - generic [ref=e312]:
                - generic [ref=e318] [cursor=pointer]:
                  - paragraph [ref=e319]: Katie Rogers
                  - paragraph [ref=e320]: Direct
                - generic [ref=e329] [cursor=pointer]:
                  - paragraph [ref=e330]: Thailand Trip
                  - paragraph [ref=e331]: Group
                - generic [ref=e338] [cursor=pointer]:
                  - paragraph [ref=e339]: Kurt Williamson
                  - paragraph [ref=e340]: Direct
                - generic [ref=e347] [cursor=pointer]:
                  - paragraph [ref=e348]: Stacy Roberts
                  - paragraph [ref=e349]: Direct
                - generic [ref=e356] [cursor=pointer]:
                  - paragraph [ref=e357]: Daniel Bowey
                  - paragraph [ref=e358]: Direct
                - generic [ref=e368] [cursor=pointer]:
                  - paragraph [ref=e369]: Real Kyiv Life
                  - paragraph [ref=e370]: Channel
            - generic [ref=e372]:
              - button "Create Folder" [ref=e373] [cursor=pointer]
              - button "Cancel" [ref=e374] [cursor=pointer]
      - main [ref=e375]:
        - generic [ref=e377]:
          - generic [ref=e378]:
            - generic [ref=e379]:
              - button "Profile" [ref=e380] [cursor=pointer]:
                - img "Katie Rogers" [ref=e381]
              - generic [ref=e383]:
                - button "Katie Rogers Last seen 2 minutes ago" [ref=e384] [cursor=pointer]:
                  - generic [ref=e385]: Katie Rogers
                  - generic [ref=e387]: Last seen 2 minutes ago
                - tablist "Chat view" [ref=e388]:
                  - tab "Chat" [selected] [ref=e389] [cursor=pointer]
                  - tab "Gallery" [ref=e390] [cursor=pointer]:
                    - generic [ref=e397]: (11)
            - generic [ref=e398]:
              - button "Voice Call" [ref=e399] [cursor=pointer]
              - button "Video Call" [ref=e403] [cursor=pointer]
              - button "Search" [ref=e408] [cursor=pointer]
              - button "Pinned Messages" [ref=e413] [cursor=pointer]:
                - generic [aria-hidden] [ref=e419]: "3"
              - button "chat.moreActions" [ref=e421] [cursor=pointer]
          - generic [ref=e427]: Today, 24 June
          - generic [ref=e430]:
            - generic [ref=e438]:
              - paragraph [ref=e439]: security.firstContactTitle
              - paragraph [ref=e440]: security.firstContactDesc
              - generic [ref=e441]:
                - button "security.gotIt" [ref=e442] [cursor=pointer]
                - button "security.verifyContact" [ref=e443] [cursor=pointer]
            - log "Messages" [ref=e444]:
              - generic [ref=e446]:
                - generic [ref=e448]:
                  - generic [ref=e449]: NU
                  - generic [ref=e454] [cursor=pointer]:
                    - generic [ref=e455]:
                      - button "Reply to message" [ref=e456]
                      - button "Forward message" [ref=e460]
                      - button "Message actions" [ref=e463]
                    - generic [ref=e468]:
                      - generic [ref=e469]:
                        - paragraph [ref=e470]:
                          - generic [ref=e471]: Kyiv Independent Digest - summer series https://kyivindependent.com
                        - list "Link previews" [ref=e472]:
                          - generic [ref=e474]:
                            - generic [ref=e475]: kyivindependent.com
                            - heading "https://kyivindependent.com" [level=4] [ref=e481]
                            - generic [ref=e482]: https://kyivindependent.com
                      - generic [ref=e483]:
                        - generic [ref=e484]:
                          - button "Reply" [ref=e485]
                          - button "Edit" [ref=e490]
                        - generic [ref=e495]:
                          - generic [ref=e496]: 3 days ago
                          - generic "Sent" [ref=e497]
                - generic [ref=e502]:
                  - generic [ref=e503]: KR
                  - generic [ref=e508] [cursor=pointer]:
                    - generic [ref=e509]:
                      - button "Reply to message" [ref=e510]
                      - button "Forward message" [ref=e514]
                      - button "Message actions" [ref=e517]
                    - generic [ref=e522]:
                      - generic [ref=e524]:
                        - button "Play voice message" [ref=e525]
                        - generic [ref=e529]:
                          - generic "Click to seek" [ref=e530]:
                            - button [ref=e531]
                            - button [ref=e533]
                            - button [ref=e535]
                            - button [ref=e537]
                            - button [ref=e539]
                            - button [ref=e541]
                            - button [ref=e543]
                            - button [ref=e545]
                            - button [ref=e547]
                            - button [ref=e549]
                            - button [ref=e551]
                            - button [ref=e553]
                            - button [ref=e555]
                            - button [ref=e557]
                            - button [ref=e559]
                            - button [ref=e561]
                            - button [ref=e563]
                            - button [ref=e565]
                            - button [ref=e567]
                            - button [ref=e569]
                          - generic [ref=e571]:
                            - generic [ref=e572]: 0:42
                            - generic [ref=e573]: 0:42
                        - button "1x" [ref=e574]
                      - generic [ref=e575]:
                        - generic [ref=e576]:
                          - button "Reply" [ref=e577]
                          - button "Add reaction" [ref=e582]
                        - generic [ref=e585]: Today at 18:20
                - generic [ref=e587]:
                  - generic [ref=e588]: NU
                  - generic [ref=e593] [cursor=pointer]:
                    - generic [ref=e594]:
                      - button "Reply to message" [ref=e595]
                      - button "Forward message" [ref=e599]
                      - button "Message actions" [ref=e602]
                    - generic [ref=e607]:
                      - generic [ref=e608]:
                        - button "Play voice message" [ref=e609]
                        - generic [ref=e613]:
                          - generic "Click to seek" [ref=e614]:
                            - button [ref=e615]
                            - button [ref=e617]
                            - button [ref=e619]
                            - button [ref=e621]
                            - button [ref=e623]
                            - button [ref=e625]
                            - button [ref=e627]
                            - button [ref=e629]
                            - button [ref=e631]
                            - button [ref=e633]
                            - button [ref=e635]
                            - button [ref=e637]
                            - button [ref=e639]
                            - button [ref=e641]
                            - button [ref=e643]
                            - button [ref=e645]
                            - button [ref=e647]
                            - button [ref=e649]
                            - button [ref=e651]
                            - button [ref=e653]
                          - generic [ref=e655]:
                            - generic [ref=e656]: 1:15
                            - generic [ref=e657]: 1:15
                        - button "1x" [ref=e658]
                      - generic [ref=e659]:
                        - button "Reply" [ref=e660]
                        - generic [ref=e665]:
                          - generic [ref=e666]: Yesterday at 14:10
                          - generic "Sent" [ref=e667]
          - button "Scroll to 0 new messages" [ref=e671]
          - generic [ref=e675]:
            - button "Send options" [ref=e676] [cursor=pointer]
            - button "Attach" [ref=e680] [cursor=pointer]
            - generic [ref=e683]:
              - textbox "Type a message..." [ref=e684]
              - button "React" [ref=e685] [cursor=pointer]
            - button "Tap to record" [ref=e692] [cursor=pointer]
    - status [ref=e698]
    - alert [ref=e699]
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
> 90  |       await page.getByRole('button', { name: 'All' }).click();
      |                                                       ^ Error: locator.click: Error: strict mode violation: getByRole('button', { name: 'All' }) resolved to 2 elements:
  91  |       
  92  |       await expect(page.getByRole('navigation')).toBeVisible({ timeout: 3000 });
  93  |     }
  94  |   });
  95  | 
  96  |   test('Search filters: photos, videos, links, files', async ({ page }) => {
  97  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  98  |     await page.getByRole('button', { name: 'Channels' }).click();
  99  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
  100 |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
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