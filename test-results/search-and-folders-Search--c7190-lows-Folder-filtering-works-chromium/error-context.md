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
          - button "Folders" [ref=e19] [cursor=pointer]
        - generic [ref=e22]:
          - button "Settings" [ref=e23] [cursor=pointer]
          - button "NO Premium active" [ref=e27] [cursor=pointer]:
            - generic [ref=e28]: "NO"
            - generic "Premium active" [ref=e29]
      - generic [ref=e34]:
        - generic [ref=e35]:
          - heading "@nova_user" [level=1] [ref=e36]
          - generic [ref=e37]:
            - button "New Chat" [ref=e38] [cursor=pointer]
            - button "Menu" [ref=e44] [cursor=pointer]
        - generic:
          - generic:
            - textbox "Search chats..."
            - generic: ⌘K
        - generic [ref=e51]:
          - button "Add Story" [ref=e52] [cursor=pointer]
          - button "Story from Melinda" [ref=e56] [cursor=pointer]:
            - generic [ref=e59]: "4"
            - generic [ref=e60]: Melinda
          - button "Story from Sergey" [ref=e63] [cursor=pointer]:
            - generic [ref=e66]: "3"
            - generic [ref=e67]: Sergey
          - button "Story from Veronika" [ref=e70] [cursor=pointer]:
            - generic [ref=e73]: "5"
            - generic [ref=e74]: Veronika
          - button "Story from Miles" [ref=e77] [cursor=pointer]:
            - generic [ref=e80]: "8"
            - generic [ref=e81]: Miles
        - generic [ref=e84]:
          - button "Chat with Katie Rogers" [ref=e86] [cursor=pointer]:
            - generic [ref=e87]: KA
            - generic [ref=e90]:
              - generic [ref=e91]:
                - heading "Katie Rogers" [level=2] [ref=e93]
                - generic [ref=e94]: 17 mins
              - paragraph [ref=e96]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Thailand Trip" [ref=e105] [cursor=pointer]:
            - generic [ref=e111]:
              - generic [ref=e112]:
                - heading "Thailand Trip" [level=2] [ref=e114]
                - generic [ref=e115]: 24 mins
              - paragraph [ref=e117]: Any chance to fo that tomorrow? We going hard, haha
          - button "Chat with Kurt Williamson" [ref=e119] [cursor=pointer]:
            - generic [ref=e120]: KU
            - generic [ref=e123]:
              - generic [ref=e124]:
                - heading "Kurt Williamson" [level=2] [ref=e126]
                - generic [ref=e127]: 38 mins
              - generic [ref=e128]:
                - paragraph [ref=e129]: "Charlotte : Are they still open at sunday? We can give them a visit."
                - generic [ref=e130]: "3"
          - button "Chat with Stacy Roberts" [ref=e133] [cursor=pointer]:
            - generic [ref=e134]: ST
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
        - dialog "Chat Folders" [ref=e172]:
          - generic [ref=e173]:
            - generic [ref=e178]:
              - heading "Chat Folders" [level=3] [ref=e179]
              - paragraph [ref=e180]: Organize chats into custom categories
            - button "Close" [active] [ref=e181] [cursor=pointer]
          - tablist [ref=e186]:
            - tab "New Folder Ctrl+1" [selected] [ref=e187] [cursor=pointer]:
              - generic [ref=e191]: New Folder
              - generic [ref=e193]: Ctrl+1
            - tab "Manage (5) Ctrl+2" [ref=e194] [cursor=pointer]:
              - generic [ref=e198]: Manage (5)
              - generic [ref=e199]: Ctrl+2
            - tab "Notifications Ctrl+3" [ref=e200] [cursor=pointer]:
              - generic [ref=e205]: Notifications
              - generic [ref=e206]: Ctrl+3
          - generic [ref=e209]:
            - generic [ref=e210]:
              - generic [ref=e213]:
                - heading "Folder Name" [level=3] [ref=e214]
                - text: This name will be shown in the folder list and on the tab
              - textbox "e.g. Work, Personal, Channels, Crypto" [ref=e215]
            - generic [ref=e216]:
              - generic [ref=e219]:
                - heading "Folder Icon" [level=3] [ref=e220]
                - text: Choose an icon to help quickly identify the folder
              - generic [ref=e221]:
                - button "Folder" [pressed] [ref=e222] [cursor=pointer]
                - button "Personal" [ref=e225] [cursor=pointer]
                - button "Work" [ref=e229] [cursor=pointer]
                - button "Channel" [ref=e234] [cursor=pointer]
                - button "Favorite" [ref=e237] [cursor=pointer]
                - button "Group" [ref=e240] [cursor=pointer]
                - button "Shield" [ref=e246] [cursor=pointer]
                - button "Crown" [ref=e249] [cursor=pointer]
                - button "Gift" [ref=e252] [cursor=pointer]
                - button "Rocket" [ref=e257] [cursor=pointer]
                - button "Sparkles" [ref=e262] [cursor=pointer]
                - button "Heart" [ref=e265] [cursor=pointer]
            - generic [ref=e268]:
              - generic [ref=e271]:
                - heading "Chats" [level=3] [ref=e272]
                - text: Select which chats will be included in this folder
              - generic [ref=e273]:
                - generic [ref=e274]: Included Chats (0 of 6)
                - group "Filter chat types" [ref=e275]:
                  - button "Direct chats" [ref=e276] [cursor=pointer]
                  - button "Groups" [ref=e281] [cursor=pointer]
                  - button "Channels" [ref=e288] [cursor=pointer]
              - generic [ref=e292]:
                - generic [ref=e298] [cursor=pointer]:
                  - paragraph [ref=e299]: Katie Rogers
                  - paragraph [ref=e300]: Direct
                - generic [ref=e309] [cursor=pointer]:
                  - paragraph [ref=e310]: Thailand Trip
                  - paragraph [ref=e311]: Group
                - generic [ref=e318] [cursor=pointer]:
                  - paragraph [ref=e319]: Kurt Williamson
                  - paragraph [ref=e320]: Direct
                - generic [ref=e327] [cursor=pointer]:
                  - paragraph [ref=e328]: Stacy Roberts
                  - paragraph [ref=e329]: Direct
                - generic [ref=e336] [cursor=pointer]:
                  - paragraph [ref=e337]: Daniel Bowey
                  - paragraph [ref=e338]: Direct
                - generic [ref=e344] [cursor=pointer]:
                  - paragraph [ref=e345]: Real Kyiv Life
                  - paragraph [ref=e346]: Channel
            - generic [ref=e348]:
              - button "Create Folder" [ref=e349] [cursor=pointer]
              - button "Cancel" [ref=e350] [cursor=pointer]
      - main [ref=e351]:
        - generic [ref=e353]:
          - generic [ref=e354]:
            - generic [ref=e355]:
              - button "Profile" [ref=e356] [cursor=pointer]:
                - img "Katie Rogers" [ref=e357]
              - generic [ref=e359]:
                - button "Katie Rogers Last seen 2 minutes ago" [ref=e360] [cursor=pointer]:
                  - generic [ref=e361]: Katie Rogers
                  - generic [ref=e363]: Last seen 2 minutes ago
                - tablist "Chat view" [ref=e364]:
                  - tab "Chat" [selected] [ref=e365] [cursor=pointer]
                  - tab "Gallery" [ref=e366] [cursor=pointer]:
                    - generic [ref=e371]: chat.tabGallery
                    - generic [ref=e372]: (11)
            - generic [ref=e373]:
              - button "Voice Call" [ref=e374] [cursor=pointer]
              - button "Video Call" [ref=e378] [cursor=pointer]
              - button "Search" [ref=e383] [cursor=pointer]
              - button "Pinned Messages" [ref=e388] [cursor=pointer]:
                - generic [aria-hidden] [ref=e394]: "3"
              - button "chat.moreActions" [ref=e396] [cursor=pointer]
          - generic [ref=e402]: Today, 24 June
          - generic [ref=e405]:
            - generic [ref=e411]:
              - paragraph [ref=e412]: security.firstContactTitle
              - paragraph [ref=e413]: security.firstContactDesc
              - generic [ref=e414]:
                - button "security.gotIt" [ref=e415] [cursor=pointer]
                - button "security.verifyContact" [ref=e416] [cursor=pointer]
            - log "Messages" [ref=e417]:
              - generic [ref=e419]:
                - generic [ref=e421]:
                  - generic [ref=e422]: NU
                  - generic [ref=e427] [cursor=pointer]:
                    - generic [ref=e428]:
                      - button "Reply to message" [ref=e429]
                      - button "Forward message" [ref=e433]
                      - button "Message actions" [ref=e436]
                    - generic [ref=e441]:
                      - generic [ref=e442]:
                        - paragraph [ref=e443]:
                          - generic [ref=e444]: Kyiv Independent Digest - summer series https://kyivindependent.com
                        - list "Link previews" [ref=e445]:
                          - generic [ref=e447]:
                            - generic [ref=e448]: kyivindependent.com
                            - heading "https://kyivindependent.com" [level=4] [ref=e454]
                            - generic [ref=e455]: https://kyivindependent.com
                      - generic [ref=e456]:
                        - generic [ref=e457]:
                          - button "Reply" [ref=e458]
                          - button "Edit" [ref=e463]
                        - generic [ref=e468]:
                          - generic [ref=e469]: 3 days ago
                          - generic "Sent" [ref=e470]
                - generic [ref=e475]:
                  - generic [ref=e476]: KR
                  - generic [ref=e481] [cursor=pointer]:
                    - generic [ref=e482]:
                      - button "Reply to message" [ref=e483]
                      - button "Forward message" [ref=e487]
                      - button "Message actions" [ref=e490]
                    - generic [ref=e495]:
                      - generic [ref=e497]:
                        - button "Play voice message" [ref=e498]
                        - generic [ref=e502]:
                          - generic "Click to seek" [ref=e503]:
                            - button [ref=e504]
                            - button [ref=e506]
                            - button [ref=e508]
                            - button [ref=e510]
                            - button [ref=e512]
                            - button [ref=e514]
                            - button [ref=e516]
                            - button [ref=e518]
                            - button [ref=e520]
                            - button [ref=e522]
                            - button [ref=e524]
                            - button [ref=e526]
                            - button [ref=e528]
                            - button [ref=e530]
                            - button [ref=e532]
                            - button [ref=e534]
                            - button [ref=e536]
                            - button [ref=e538]
                            - button [ref=e540]
                            - button [ref=e542]
                          - generic [ref=e544]:
                            - generic [ref=e545]: 0:42
                            - generic [ref=e546]: 0:42
                        - button "1x" [ref=e547]
                      - generic [ref=e548]:
                        - generic [ref=e549]:
                          - button "Reply" [ref=e550]
                          - button "Add reaction" [ref=e555]
                        - generic [ref=e558]: Today at 18:20
                - generic [ref=e560]:
                  - generic [ref=e561]: NU
                  - generic [ref=e566] [cursor=pointer]:
                    - generic [ref=e567]:
                      - button "Reply to message" [ref=e568]
                      - button "Forward message" [ref=e572]
                      - button "Message actions" [ref=e575]
                    - generic [ref=e580]:
                      - generic [ref=e581]:
                        - button "Play voice message" [ref=e582]
                        - generic [ref=e586]:
                          - generic "Click to seek" [ref=e587]:
                            - button [ref=e588]
                            - button [ref=e590]
                            - button [ref=e592]
                            - button [ref=e594]
                            - button [ref=e596]
                            - button [ref=e598]
                            - button [ref=e600]
                            - button [ref=e602]
                            - button [ref=e604]
                            - button [ref=e606]
                            - button [ref=e608]
                            - button [ref=e610]
                            - button [ref=e612]
                            - button [ref=e614]
                            - button [ref=e616]
                            - button [ref=e618]
                            - button [ref=e620]
                            - button [ref=e622]
                            - button [ref=e624]
                            - button [ref=e626]
                          - generic [ref=e628]:
                            - generic [ref=e629]: 1:15
                            - generic [ref=e630]: 1:15
                        - button "1x" [ref=e631]
                      - generic [ref=e632]:
                        - button "Reply" [ref=e633]
                        - generic [ref=e638]:
                          - generic [ref=e639]: Yesterday at 14:10
                          - generic "Sent" [ref=e640]
          - button "Scroll to 0 new messages" [ref=e644]
          - generic [ref=e648]:
            - button "Send options" [ref=e649] [cursor=pointer]
            - button "Attach" [ref=e653] [cursor=pointer]
            - generic [ref=e656]:
              - textbox "Type a message..." [ref=e657]
              - button "React" [ref=e658] [cursor=pointer]
            - button "Tap to record" [ref=e663] [cursor=pointer]
    - status [ref=e667]
    - alert [ref=e668]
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