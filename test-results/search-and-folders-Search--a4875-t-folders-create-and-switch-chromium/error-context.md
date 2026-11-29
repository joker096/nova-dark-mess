# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: search-and-folders.spec.ts >> Search & Folders Workflows >> Chat folders: create and switch
- Location: e2e\search-and-folders.spec.ts:57:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('All')
Expected: visible
Error: strict mode violation: getByText('All') resolved to 2 elements:
    1) <span>chat.tabGallery</span> aka getByRole('tab', { name: 'Gallery' })
    2) <label class="nova-label ">All</label> aka getByTestId('nav-folders').getByText('All')

Call log:
  - Expect "toBeVisible" getByText('All') with timeout 2000ms
  - waiting for getByText('All')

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
            - generic [ref=e147]:
              - generic [ref=e148]: DA
              - generic "chats.online" [ref=e149]
            - generic [ref=e150]:
              - generic [ref=e151]:
                - heading "Daniel Bowey" [level=2] [ref=e153]
                - generic [ref=e154]: 2 hours
              - paragraph [ref=e156]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Real Kyiv Life" [ref=e158] [cursor=pointer]:
            - generic [ref=e163]:
              - generic [ref=e164]:
                - heading "Real Kyiv Life" [level=2] [ref=e166]
                - generic [ref=e167]: 10:35
              - generic [ref=e168]:
                - paragraph [ref=e169]: Ukraine keeps changing defense ministers. President Volodymyr Zelensky...
                - generic [ref=e170]: "12"
        - dialog "Chat Folders" [ref=e173]:
          - generic [ref=e174]:
            - generic [ref=e179]:
              - heading "Chat Folders" [level=3] [ref=e180]
              - paragraph [ref=e181]: Organize chats into custom categories
            - button "Close" [active] [ref=e182] [cursor=pointer]
          - tablist [ref=e187]:
            - tab "New Folder Ctrl+1" [selected] [ref=e188] [cursor=pointer]:
              - generic [ref=e192]: New Folder
              - generic [ref=e194]: Ctrl+1
            - tab "Manage (5) Ctrl+2" [ref=e195] [cursor=pointer]:
              - generic [ref=e199]: Manage (5)
              - generic [ref=e200]: Ctrl+2
            - tab "Notifications Ctrl+3" [ref=e201] [cursor=pointer]:
              - generic [ref=e206]: Notifications
              - generic [ref=e207]: Ctrl+3
          - generic [ref=e210]:
            - generic [ref=e211]:
              - generic [ref=e214]:
                - heading "Folder Name" [level=3] [ref=e215]
                - text: This name will be shown in the folder list and on the tab
              - textbox "e.g. Work, Personal, Channels, Crypto" [ref=e216]
            - generic [ref=e217]:
              - generic [ref=e220]:
                - heading "Folder Icon" [level=3] [ref=e221]
                - text: Choose an icon to help quickly identify the folder
              - generic [ref=e222]:
                - button "Folder" [pressed] [ref=e223] [cursor=pointer]
                - button "Personal" [ref=e226] [cursor=pointer]
                - button "Work" [ref=e230] [cursor=pointer]
                - button "Channel" [ref=e235] [cursor=pointer]
                - button "Favorite" [ref=e238] [cursor=pointer]
                - button "Group" [ref=e241] [cursor=pointer]
                - button "Shield" [ref=e247] [cursor=pointer]
                - button "Crown" [ref=e250] [cursor=pointer]
                - button "Gift" [ref=e253] [cursor=pointer]
                - button "Rocket" [ref=e258] [cursor=pointer]
                - button "Sparkles" [ref=e263] [cursor=pointer]
                - button "Heart" [ref=e266] [cursor=pointer]
            - generic [ref=e269]:
              - generic [ref=e272]:
                - heading "Chats" [level=3] [ref=e273]
                - text: Select which chats will be included in this folder
              - generic [ref=e274]:
                - generic [ref=e275]: Included Chats (0 of 6)
                - group "Filter chat types" [ref=e276]:
                  - button "Direct chats" [ref=e277] [cursor=pointer]
                  - button "Groups" [ref=e282] [cursor=pointer]
                  - button "Channels" [ref=e289] [cursor=pointer]
              - generic [ref=e293]:
                - generic [ref=e299] [cursor=pointer]:
                  - paragraph [ref=e300]: Katie Rogers
                  - paragraph [ref=e301]: Direct
                - generic [ref=e310] [cursor=pointer]:
                  - paragraph [ref=e311]: Thailand Trip
                  - paragraph [ref=e312]: Group
                - generic [ref=e319] [cursor=pointer]:
                  - paragraph [ref=e320]: Kurt Williamson
                  - paragraph [ref=e321]: Direct
                - generic [ref=e328] [cursor=pointer]:
                  - paragraph [ref=e329]: Stacy Roberts
                  - paragraph [ref=e330]: Direct
                - generic [ref=e337] [cursor=pointer]:
                  - paragraph [ref=e338]: Daniel Bowey
                  - paragraph [ref=e339]: Direct
                - generic [ref=e345] [cursor=pointer]:
                  - paragraph [ref=e346]: Real Kyiv Life
                  - paragraph [ref=e347]: Channel
            - generic [ref=e349]:
              - button "Create Folder" [ref=e350] [cursor=pointer]
              - button "Cancel" [ref=e351] [cursor=pointer]
      - main [ref=e352]:
        - generic [ref=e354]:
          - generic [ref=e355]:
            - generic [ref=e356]:
              - button "Profile" [ref=e357] [cursor=pointer]:
                - img "Katie Rogers" [ref=e358]
              - generic [ref=e360]:
                - button "Katie Rogers Last seen 2 minutes ago" [ref=e361] [cursor=pointer]:
                  - generic [ref=e362]: Katie Rogers
                  - generic [ref=e364]: Last seen 2 minutes ago
                - tablist "Chat view" [ref=e365]:
                  - tab "Chat" [selected] [ref=e366] [cursor=pointer]
                  - tab "Gallery" [ref=e367] [cursor=pointer]:
                    - generic [ref=e372]: chat.tabGallery
                    - generic [ref=e373]: (11)
            - generic [ref=e374]:
              - button "Voice Call" [ref=e375] [cursor=pointer]
              - button "Video Call" [ref=e379] [cursor=pointer]
              - button "Search" [ref=e384] [cursor=pointer]
              - button "Pinned Messages" [ref=e389] [cursor=pointer]:
                - generic [aria-hidden] [ref=e395]: "3"
              - button "chat.moreActions" [ref=e397] [cursor=pointer]
          - generic [ref=e403]: Today, 24 June
          - generic [ref=e406]:
            - generic [ref=e412]:
              - paragraph [ref=e413]: security.firstContactTitle
              - paragraph [ref=e414]: security.firstContactDesc
              - generic [ref=e415]:
                - button "security.gotIt" [ref=e416] [cursor=pointer]
                - button "security.verifyContact" [ref=e417] [cursor=pointer]
            - log "Messages" [ref=e418]:
              - generic [ref=e420]:
                - generic [ref=e422]:
                  - generic [ref=e423]: NU
                  - generic [ref=e428] [cursor=pointer]:
                    - generic [ref=e429]:
                      - button "Reply to message" [ref=e430]
                      - button "Forward message" [ref=e434]
                      - button "Message actions" [ref=e437]
                    - generic [ref=e442]:
                      - generic [ref=e443]:
                        - paragraph [ref=e444]:
                          - generic [ref=e445]: Kyiv Independent Digest - summer series https://kyivindependent.com
                        - list "Link previews" [ref=e446]:
                          - generic [ref=e448]:
                            - generic [ref=e449]: kyivindependent.com
                            - heading "https://kyivindependent.com" [level=4] [ref=e455]
                            - generic [ref=e456]: https://kyivindependent.com
                      - generic [ref=e457]:
                        - generic [ref=e458]:
                          - button "Reply" [ref=e459]
                          - button "Edit" [ref=e464]
                        - generic [ref=e469]:
                          - generic [ref=e470]: 3 days ago
                          - generic "Sent" [ref=e471]
                - generic [ref=e476]:
                  - generic [ref=e477]: KR
                  - generic [ref=e482] [cursor=pointer]:
                    - generic [ref=e483]:
                      - button "Reply to message" [ref=e484]
                      - button "Forward message" [ref=e488]
                      - button "Message actions" [ref=e491]
                    - generic [ref=e496]:
                      - generic [ref=e498]:
                        - button "Play voice message" [ref=e499]
                        - generic [ref=e503]:
                          - generic "Click to seek" [ref=e504]:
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
                            - button [ref=e543]
                          - generic [ref=e545]:
                            - generic [ref=e546]: 0:42
                            - generic [ref=e547]: 0:42
                        - button "1x" [ref=e548]
                      - generic [ref=e549]:
                        - generic [ref=e550]:
                          - button "Reply" [ref=e551]
                          - button "Add reaction" [ref=e556]
                        - generic [ref=e559]: Today at 18:20
                - generic [ref=e561]:
                  - generic [ref=e562]: NU
                  - generic [ref=e567] [cursor=pointer]:
                    - generic [ref=e568]:
                      - button "Reply to message" [ref=e569]
                      - button "Forward message" [ref=e573]
                      - button "Message actions" [ref=e576]
                    - generic [ref=e581]:
                      - generic [ref=e582]:
                        - button "Play voice message" [ref=e583]
                        - generic [ref=e587]:
                          - generic "Click to seek" [ref=e588]:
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
                            - button [ref=e627]
                          - generic [ref=e629]:
                            - generic [ref=e630]: 1:15
                            - generic [ref=e631]: 1:15
                        - button "1x" [ref=e632]
                      - generic [ref=e633]:
                        - button "Reply" [ref=e634]
                        - generic [ref=e639]:
                          - generic [ref=e640]: Yesterday at 14:10
                          - generic "Sent" [ref=e641]
          - button "Scroll to 0 new messages" [ref=e645]
          - generic [ref=e649]:
            - button "Send options" [ref=e650] [cursor=pointer]
            - button "Attach" [ref=e654] [cursor=pointer]
            - generic [ref=e657]:
              - textbox "Type a message..." [ref=e658]
              - button "React" [ref=e659] [cursor=pointer]
            - button "Tap to record" [ref=e664] [cursor=pointer]
    - status [ref=e668]
    - alert [ref=e669]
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
> 65  |       await expect(page.getByText('All')).toBeVisible({ timeout: 2000 });
      |                                           ^ Error: expect(locator).toBeVisible() failed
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