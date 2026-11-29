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
          - tablist [ref=e185]:
            - tab "New Folder Ctrl+1" [selected] [ref=e186] [cursor=pointer]:
              - generic [ref=e190]: New Folder
              - generic [ref=e192]: Ctrl+1
            - tab "Manage (5) Ctrl+2" [ref=e193] [cursor=pointer]:
              - generic [ref=e197]: Manage (5)
              - generic [ref=e198]: Ctrl+2
            - tab "Notifications Ctrl+3" [ref=e199] [cursor=pointer]:
              - generic [ref=e204]: Notifications
              - generic [ref=e205]: Ctrl+3
          - generic [ref=e208]:
            - generic [ref=e209]:
              - generic [ref=e212]:
                - heading "Folder Name" [level=3] [ref=e213]
                - text: This name will be shown in the folder list and on the tab
              - textbox "e.g. Work, Personal, Channels, Crypto" [ref=e214]
            - generic [ref=e215]:
              - generic [ref=e218]:
                - heading "Folder Icon" [level=3] [ref=e219]
                - text: Choose an icon to help quickly identify the folder
              - generic [ref=e220]:
                - button "Folder" [pressed] [ref=e221] [cursor=pointer]
                - button "Personal" [ref=e224] [cursor=pointer]
                - button "Work" [ref=e228] [cursor=pointer]
                - button "Channel" [ref=e233] [cursor=pointer]
                - button "Favorite" [ref=e236] [cursor=pointer]
                - button "Group" [ref=e239] [cursor=pointer]
                - button "Shield" [ref=e245] [cursor=pointer]
                - button "Crown" [ref=e248] [cursor=pointer]
                - button "Gift" [ref=e251] [cursor=pointer]
                - button "Rocket" [ref=e256] [cursor=pointer]
                - button "Sparkles" [ref=e261] [cursor=pointer]
                - button "Heart" [ref=e264] [cursor=pointer]
            - generic [ref=e267]:
              - generic [ref=e270]:
                - heading "Chats" [level=3] [ref=e271]
                - text: Select which chats will be included in this folder
              - generic [ref=e272]:
                - generic [ref=e273]: Included Chats (0 of 6)
                - group "Filter chat types" [ref=e274]:
                  - button "Direct chats" [ref=e275] [cursor=pointer]
                  - button "Groups" [ref=e280] [cursor=pointer]
                  - button "Channels" [ref=e287] [cursor=pointer]
              - generic [ref=e291]:
                - generic [ref=e297] [cursor=pointer]:
                  - paragraph [ref=e298]: Katie Rogers
                  - paragraph [ref=e299]: Direct
                - generic [ref=e308] [cursor=pointer]:
                  - paragraph [ref=e309]: Thailand Trip
                  - paragraph [ref=e310]: Group
                - generic [ref=e317] [cursor=pointer]:
                  - paragraph [ref=e318]: Kurt Williamson
                  - paragraph [ref=e319]: Direct
                - generic [ref=e326] [cursor=pointer]:
                  - paragraph [ref=e327]: Stacy Roberts
                  - paragraph [ref=e328]: Direct
                - generic [ref=e335] [cursor=pointer]:
                  - paragraph [ref=e336]: Daniel Bowey
                  - paragraph [ref=e337]: Direct
                - generic [ref=e343] [cursor=pointer]:
                  - paragraph [ref=e344]: Real Kyiv Life
                  - paragraph [ref=e345]: Channel
            - generic [ref=e347]:
              - button "Create Folder" [ref=e348] [cursor=pointer]
              - button "Cancel" [ref=e349] [cursor=pointer]
      - main [ref=e350]:
        - generic [ref=e352]:
          - generic [ref=e353]:
            - generic [ref=e354]:
              - button "Profile" [ref=e355] [cursor=pointer]:
                - img "Katie Rogers" [ref=e356]
              - generic [ref=e358]:
                - button "Katie Rogers Last seen 2 minutes ago" [ref=e359] [cursor=pointer]:
                  - generic [ref=e360]: Katie Rogers
                  - generic [ref=e362]: Last seen 2 minutes ago
                - tablist "Chat view" [ref=e363]:
                  - tab "Chat" [selected] [ref=e364] [cursor=pointer]
                  - tab "Gallery" [ref=e365] [cursor=pointer]:
                    - generic [ref=e371]: (11)
            - generic [ref=e372]:
              - button "Voice Call" [ref=e373] [cursor=pointer]
              - button "Video Call" [ref=e377] [cursor=pointer]
              - button "Search" [ref=e382] [cursor=pointer]
              - button "Pinned Messages" [ref=e387] [cursor=pointer]:
                - generic [aria-hidden] [ref=e393]: "3"
              - button "chat.moreActions" [ref=e395] [cursor=pointer]
          - generic [ref=e401]: Today, 24 June
          - generic [ref=e404]:
            - generic [ref=e410]:
              - paragraph [ref=e411]: security.firstContactTitle
              - paragraph [ref=e412]: security.firstContactDesc
              - generic [ref=e413]:
                - button "security.gotIt" [ref=e414] [cursor=pointer]
                - button "security.verifyContact" [ref=e415] [cursor=pointer]
            - log "Messages" [ref=e416]:
              - generic [ref=e418]:
                - generic [ref=e420]:
                  - generic [ref=e421]: NU
                  - generic [ref=e426] [cursor=pointer]:
                    - generic [ref=e427]:
                      - button "Reply to message" [ref=e428]
                      - button "Forward message" [ref=e432]
                      - button "Message actions" [ref=e435]
                    - generic [ref=e440]:
                      - generic [ref=e441]:
                        - paragraph [ref=e442]:
                          - generic [ref=e443]: Kyiv Independent Digest - summer series https://kyivindependent.com
                        - list "Link previews" [ref=e444]:
                          - generic [ref=e446]:
                            - generic [ref=e447]: kyivindependent.com
                            - heading "https://kyivindependent.com" [level=4] [ref=e453]
                            - generic [ref=e454]: https://kyivindependent.com
                      - generic [ref=e455]:
                        - generic [ref=e456]:
                          - button "Reply" [ref=e457]
                          - button "Edit" [ref=e462]
                        - generic [ref=e467]:
                          - generic [ref=e468]: 3 days ago
                          - generic "Sent" [ref=e469]
                - generic [ref=e474]:
                  - generic [ref=e475]: KR
                  - generic [ref=e480] [cursor=pointer]:
                    - generic [ref=e481]:
                      - button "Reply to message" [ref=e482]
                      - button "Forward message" [ref=e486]
                      - button "Message actions" [ref=e489]
                    - generic [ref=e494]:
                      - generic [ref=e496]:
                        - button "Play voice message" [ref=e497]
                        - generic [ref=e501]:
                          - generic "Click to seek" [ref=e502]:
                            - button [ref=e503]
                            - button [ref=e505]
                            - button [ref=e507]
                            - button [ref=e509]
                            - button [ref=e511]
                            - button [ref=e513]
                            - button [ref=e515]
                            - button [ref=e517]
                            - button [ref=e519]
                            - button [ref=e521]
                            - button [ref=e523]
                            - button [ref=e525]
                            - button [ref=e527]
                            - button [ref=e529]
                            - button [ref=e531]
                            - button [ref=e533]
                            - button [ref=e535]
                            - button [ref=e537]
                            - button [ref=e539]
                            - button [ref=e541]
                          - generic [ref=e543]:
                            - generic [ref=e544]: 0:42
                            - generic [ref=e545]: 0:42
                        - button "1x" [ref=e546]
                      - generic [ref=e547]:
                        - generic [ref=e548]:
                          - button "Reply" [ref=e549]
                          - button "Add reaction" [ref=e554]
                        - generic [ref=e557]: Today at 18:20
                - generic [ref=e559]:
                  - generic [ref=e560]: NU
                  - generic [ref=e565] [cursor=pointer]:
                    - generic [ref=e566]:
                      - button "Reply to message" [ref=e567]
                      - button "Forward message" [ref=e571]
                      - button "Message actions" [ref=e574]
                    - generic [ref=e579]:
                      - generic [ref=e580]:
                        - button "Play voice message" [ref=e581]
                        - generic [ref=e585]:
                          - generic "Click to seek" [ref=e586]:
                            - button [ref=e587]
                            - button [ref=e589]
                            - button [ref=e591]
                            - button [ref=e593]
                            - button [ref=e595]
                            - button [ref=e597]
                            - button [ref=e599]
                            - button [ref=e601]
                            - button [ref=e603]
                            - button [ref=e605]
                            - button [ref=e607]
                            - button [ref=e609]
                            - button [ref=e611]
                            - button [ref=e613]
                            - button [ref=e615]
                            - button [ref=e617]
                            - button [ref=e619]
                            - button [ref=e621]
                            - button [ref=e623]
                            - button [ref=e625]
                          - generic [ref=e627]:
                            - generic [ref=e628]: 1:15
                            - generic [ref=e629]: 1:15
                        - button "1x" [ref=e630]
                      - generic [ref=e631]:
                        - button "Reply" [ref=e632]
                        - generic [ref=e637]:
                          - generic [ref=e638]: Yesterday at 14:10
                          - generic "Sent" [ref=e639]
          - button "Scroll to 0 new messages" [ref=e643]
          - generic [ref=e647]:
            - button "Send options" [ref=e648] [cursor=pointer]
            - button "Attach" [ref=e652] [cursor=pointer]
            - generic [ref=e655]:
              - textbox "Type a message..." [ref=e656]
              - button "React" [ref=e657] [cursor=pointer]
            - button "Tap to record" [ref=e662] [cursor=pointer]
    - status [ref=e666]
    - alert [ref=e667]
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