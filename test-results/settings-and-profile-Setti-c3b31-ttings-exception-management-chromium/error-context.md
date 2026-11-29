# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings-and-profile.spec.ts >> Settings & Profile Workflows >> Notifications settings: exception management
- Location: e2e\settings-and-profile.spec.ts:67:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Priority Contacts')
Expected: visible
Error: strict mode violation: getByText('Priority Contacts') resolved to 2 elements:
    1) <span class="nova-caption mt-0.5">Configure notification behavior for each chat typ…</span> aka getByText('Configure notification')
    2) <label class="nova-label ">Priority contacts</label> aka getByText('Priority contacts', { exact: true })

Call log:
  - Expect "toBeVisible" getByText('Priority Contacts') with timeout 3000ms
  - waiting for getByText('Priority Contacts')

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
      - main [ref=e171]:
        - generic [ref=e173]:
          - generic [ref=e174]:
            - generic [ref=e175]:
              - button "Profile" [ref=e176] [cursor=pointer]:
                - img "Katie Rogers" [ref=e177]
              - generic [ref=e179]:
                - button "Katie Rogers Last seen 2 minutes ago" [ref=e180] [cursor=pointer]:
                  - generic [ref=e181]: Katie Rogers
                  - generic [ref=e183]: Last seen 2 minutes ago
                - tablist "Chat view" [ref=e184]:
                  - tab "Chat" [selected] [ref=e185] [cursor=pointer]
                  - tab "Gallery" [ref=e186] [cursor=pointer]:
                    - generic [ref=e191]: chat.tabGallery
                    - generic [ref=e192]: (11)
            - generic [ref=e193]:
              - button "Voice Call" [ref=e194] [cursor=pointer]
              - button "Video Call" [ref=e198] [cursor=pointer]
              - button "Search" [ref=e203] [cursor=pointer]
              - button "Pinned Messages" [ref=e208] [cursor=pointer]:
                - generic [aria-hidden] [ref=e214]: "3"
              - button "chat.moreActions" [ref=e216] [cursor=pointer]
          - generic [ref=e222]: Today, 24 June
          - generic [ref=e225]:
            - generic [ref=e231]:
              - paragraph [ref=e232]: security.firstContactTitle
              - paragraph [ref=e233]: security.firstContactDesc
              - generic [ref=e234]:
                - button "security.gotIt" [ref=e235] [cursor=pointer]
                - button "security.verifyContact" [ref=e236] [cursor=pointer]
            - log "Messages" [ref=e237]:
              - generic [ref=e239]:
                - generic [ref=e241]:
                  - generic [ref=e242]: NU
                  - generic [ref=e247] [cursor=pointer]:
                    - generic [ref=e248]:
                      - button "Reply to message" [ref=e249]
                      - button "Forward message" [ref=e253]
                      - button "Message actions" [ref=e256]
                    - generic [ref=e261]:
                      - generic [ref=e262]:
                        - paragraph [ref=e263]:
                          - generic [ref=e264]: Kyiv Independent Digest - summer series https://kyivindependent.com
                        - list "Link previews" [ref=e265]:
                          - generic [ref=e267]:
                            - generic [ref=e268]: kyivindependent.com
                            - heading "https://kyivindependent.com" [level=4] [ref=e274]
                            - generic [ref=e275]: https://kyivindependent.com
                      - generic [ref=e276]:
                        - generic [ref=e277]:
                          - button "Reply" [ref=e278]
                          - button "Edit" [ref=e283]
                        - generic [ref=e288]:
                          - generic [ref=e289]: 3 days ago
                          - generic "Sent" [ref=e290]
                - generic [ref=e295]:
                  - generic [ref=e296]: KR
                  - generic [ref=e301] [cursor=pointer]:
                    - generic [ref=e302]:
                      - button "Reply to message" [ref=e303]
                      - button "Forward message" [ref=e307]
                      - button "Message actions" [ref=e310]
                    - generic [ref=e315]:
                      - generic [ref=e317]:
                        - button "Play voice message" [ref=e318]
                        - generic [ref=e322]:
                          - generic "Click to seek" [ref=e323]:
                            - button [ref=e324]
                            - button [ref=e326]
                            - button [ref=e328]
                            - button [ref=e330]
                            - button [ref=e332]
                            - button [ref=e334]
                            - button [ref=e336]
                            - button [ref=e338]
                            - button [ref=e340]
                            - button [ref=e342]
                            - button [ref=e344]
                            - button [ref=e346]
                            - button [ref=e348]
                            - button [ref=e350]
                            - button [ref=e352]
                            - button [ref=e354]
                            - button [ref=e356]
                            - button [ref=e358]
                            - button [ref=e360]
                            - button [ref=e362]
                          - generic [ref=e364]:
                            - generic [ref=e365]: 0:42
                            - generic [ref=e366]: 0:42
                        - button "1x" [ref=e367]
                      - generic [ref=e368]:
                        - generic [ref=e369]:
                          - button "Reply" [ref=e370]
                          - button "Add reaction" [ref=e375]
                        - generic [ref=e378]: Today at 18:20
                - generic [ref=e380]:
                  - generic [ref=e381]: NU
                  - generic [ref=e386] [cursor=pointer]:
                    - generic [ref=e387]:
                      - button "Reply to message" [ref=e388]
                      - button "Forward message" [ref=e392]
                      - button "Message actions" [ref=e395]
                    - generic [ref=e400]:
                      - generic [ref=e401]:
                        - button "Play voice message" [ref=e402]
                        - generic [ref=e406]:
                          - generic "Click to seek" [ref=e407]:
                            - button [ref=e408]
                            - button [ref=e410]
                            - button [ref=e412]
                            - button [ref=e414]
                            - button [ref=e416]
                            - button [ref=e418]
                            - button [ref=e420]
                            - button [ref=e422]
                            - button [ref=e424]
                            - button [ref=e426]
                            - button [ref=e428]
                            - button [ref=e430]
                            - button [ref=e432]
                            - button [ref=e434]
                            - button [ref=e436]
                            - button [ref=e438]
                            - button [ref=e440]
                            - button [ref=e442]
                            - button [ref=e444]
                            - button [ref=e446]
                          - generic [ref=e448]:
                            - generic [ref=e449]: 1:15
                            - generic [ref=e450]: 1:15
                        - button "1x" [ref=e451]
                      - generic [ref=e452]:
                        - button "Reply" [ref=e453]
                        - generic [ref=e458]:
                          - generic [ref=e459]: Yesterday at 14:10
                          - generic "Sent" [ref=e460]
          - button "Scroll to 0 new messages" [ref=e464]
          - generic [ref=e468]:
            - button "Send options" [ref=e469] [cursor=pointer]
            - button "Attach" [ref=e473] [cursor=pointer]
            - generic [ref=e476]:
              - textbox "Type a message..." [ref=e477]
              - button "React" [ref=e478] [cursor=pointer]
            - button "Tap to record" [ref=e483] [cursor=pointer]
    - status [ref=e487]
    - alert [ref=e488]
  - dialog "Settings" [ref=e489]:
    - generic [ref=e490]:
      - generic [ref=e497]:
        - heading "Settings" [level=2] [ref=e498]
        - paragraph [ref=e499]: settings.subtitle
      - button "Close" [ref=e500]
    - tablist [ref=e505]:
      - tab "General Ctrl+1" [ref=e506] [cursor=pointer]:
        - generic [ref=e511]: General
        - generic [ref=e512]: Ctrl+1
      - tab "Notifications Ctrl+2" [active] [selected] [ref=e513] [cursor=pointer]:
        - generic [ref=e518]: Notifications
        - generic [ref=e520]: Ctrl+2
      - tab "Privacy Ctrl+3" [ref=e521] [cursor=pointer]:
        - generic [ref=e527]: Privacy
        - generic [ref=e528]: Ctrl+3
      - tab "Data Ctrl+4" [ref=e529] [cursor=pointer]:
        - generic [ref=e535]: Data
        - generic [ref=e536]: Ctrl+4
      - tab "Advanced Ctrl+5" [ref=e537] [cursor=pointer]:
        - generic [ref=e541]: Advanced
        - generic [ref=e542]: Ctrl+5
      - tab "About Ctrl+6" [ref=e543] [cursor=pointer]:
        - generic [ref=e548]: About
        - generic [ref=e549]: Ctrl+6
    - tabpanel "Notifications Ctrl+2" [ref=e551]:
      - generic [ref=e552]:
        - heading "Notifications" [level=3] [ref=e560]
        - generic [ref=e561]:
          - button "Notification Soundsettings.notificationSoundDesc" [ref=e562]
          - radiogroup "Notification Sound" [ref=e572]:
            - radio "Nova" [checked] [ref=e573] [cursor=pointer]:
              - generic [ref=e574]:
                - button "Play sound" [ref=e575]
                - text: Nova
            - radio "Pop" [ref=e579] [cursor=pointer]:
              - generic [ref=e580]:
                - button "Play sound" [ref=e581]
                - text: Pop
            - radio "Chime" [ref=e585] [cursor=pointer]:
              - generic [ref=e586]:
                - button "Play sound" [ref=e587]
                - text: Chime
            - radio "Chirp" [ref=e591] [cursor=pointer]:
              - generic [ref=e592]:
                - button "Play sound" [ref=e593]
                - text: Chirp
            - radio "Silent" [ref=e597] [cursor=pointer]
          - button "Vibrationsettings.vibrationDesc" [ref=e599]
          - button "Preview Messagessettings.previewMessagesDesc" [ref=e609]
          - button "Push NotificationsReceive push notifications when the app is in background" [ref=e617]
      - generic [ref=e627]:
        - generic [ref=e634]:
          - heading "Notification Settings" [level=3] [ref=e635]
          - text: Configure notification behavior for each chat type. Muted and priority contacts override these defaults.
        - generic [ref=e636]:
          - generic [ref=e637]: Default Notifications
          - generic [ref=e638]:
            - generic [ref=e639] [cursor=pointer]:
              - heading "Private Chats" [level=3] [ref=e644]
              - radiogroup "Private Chats" [ref=e645]:
                - radio "All" [checked] [ref=e646]
                - radio "Mentions" [ref=e653]
                - radio "None" [ref=e658]
            - generic [ref=e666] [cursor=pointer]:
              - heading "Groups" [level=3] [ref=e674]
              - radiogroup "Groups" [ref=e675]:
                - radio "All" [checked] [ref=e676]
                - radio "Mentions" [ref=e683]
                - radio "None" [ref=e688]
            - generic [ref=e696] [cursor=pointer]:
              - heading "Channels" [level=3] [ref=e703]
              - radiogroup "Channels" [ref=e704]:
                - radio "All" [ref=e705]
                - radio "Mentions" [checked] [ref=e711]
                - radio "None" [ref=e717]
            - generic [ref=e725] [cursor=pointer]:
              - heading "Bots" [level=3] [ref=e732]
              - radiogroup "Bots" [ref=e733]:
                - radio "All" [checked] [ref=e734]
                - radio "Mentions" [ref=e741]
                - radio "None" [ref=e746]
          - generic [ref=e754]:
            - generic [ref=e756]:
              - generic [ref=e757]: Muted contacts
              - button "Show list (0)" [ref=e758]
            - generic [ref=e761]:
              - generic [ref=e762]: Priority contacts
              - button "Show list (0)" [ref=e763]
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
  16  | test.describe('Settings & Profile Workflows', () => {
  17  |   test.beforeEach(async ({ page }) => {
  18  |     await setupOnboardedApp(page);
  19  |   });
  20  | 
  21  |   test('Settings modal opens and all tabs accessible', async ({ page }) => {
  22  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  23  |     
  24  |     await page.getByRole('button', { name: 'Settings' }).first().click();
  25  |     await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
  26  |     
  27  |     await expect(page.getByRole('tab', { name: 'General' })).toBeVisible();
  28  |     await expect(page.getByRole('tab', { name: 'Privacy' })).toBeVisible();
  29  |     await expect(page.getByRole('tab', { name: 'Notifications' })).toBeVisible();
  30  |     await expect(page.getByRole('tab', { name: 'Data' })).toBeVisible();
  31  |     await expect(page.getByRole('tab', { name: 'Advanced' })).toBeVisible();
  32  |     await expect(page.getByRole('tab', { name: 'About' })).toBeVisible();
  33  |     
  34  |     await page.keyboard.press('Escape');
  35  |     await expect(page.getByRole('dialog')).not.toBeVisible({ timeout: 2000 });
  36  |   });
  37  | 
  38  |   test('General settings: theme toggle works', async ({ page }) => {
  39  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  40  |     await page.getByRole('button', { name: 'Settings' }).first().click();
  41  |     await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
  42  |     
  43  |     await expect(page.getByRole('tab', { name: 'General' })).toBeVisible();
  44  |     
  45  |     const themeSelector = page.getByRole('combobox', { name: /theme|appearance/i }).first();
  46  |     if (await themeSelector.isVisible({ timeout: 2000 })) {
  47  |       await themeSelector.click();
  48  |       await expect(page.getByRole('option', { name: /light/i })).toBeVisible({ timeout: 2000 });
  49  |       await page.getByRole('option', { name: /light/i }).click();
  50  |       
  51  |       await expect(page.locator('html')).toHaveAttribute('data-theme', 'light', { timeout: 3000 });
  52  |     }
  53  |   });
  54  | 
  55  |   test('Privacy settings: passcode/pin toggle', async ({ page }) => {
  56  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  57  |     await page.getByRole('button', { name: 'Settings' }).first().click();
  58  |     await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
  59  |     
  60  |     await page.getByRole('tab', { name: 'Privacy' }).click();
  61  |     await expect(page.getByText('Passcode')).toBeVisible({ timeout: 5000 });
  62  |     
  63  |     const pinToggle = page.getByRole('switch', { name: /passcode|pin/i }).first();
  64  |     await expect(pinToggle).toBeVisible({ timeout: 3000 });
  65  |   });
  66  | 
  67  |   test('Notifications settings: exception management', async ({ page }) => {
  68  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  69  |     await page.getByRole('button', { name: 'Settings' }).first().click();
  70  |     await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
  71  |     
  72  |     await page.getByRole('tab', { name: 'Notifications' }).click();
  73  |     await expect(page.getByText('Muted Contacts')).toBeVisible({ timeout: 5000 });
> 74  |     await expect(page.getByText('Priority Contacts')).toBeVisible({ timeout: 3000 });
      |                                                       ^ Error: expect(locator).toBeVisible() failed
  75  |     
  76  |     const showMuted = page.getByRole('button', { name: /show.*muted/i }).first();
  77  |     if (await showMuted.isVisible({ timeout: 2000 })) {
  78  |       await showMuted.click();
  79  |       await expect(page.getByText('No muted contacts')).toBeVisible({ timeout: 3000 });
  80  |     }
  81  |   });
  82  | 
  83  |   test('Data settings: export and storage', async ({ page }) => {
  84  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  85  |     await page.getByRole('button', { name: 'Settings' }).first().click();
  86  |     await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
  87  |     
  88  |     await page.getByRole('tab', { name: 'Data' }).click();
  89  |     await expect(page.getByText('Export Data')).toBeVisible({ timeout: 5000 });
  90  |     await expect(page.getByText('Storage Usage')).toBeVisible({ timeout: 3000 });
  91  |     
  92  |     const exportButton = page.getByRole('button', { name: /export/i }).first();
  93  |     await expect(exportButton).toBeVisible({ timeout: 3000 });
  94  |   });
  95  | 
  96  |   test('Advanced settings: bots and debug', async ({ page }) => {
  97  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  98  |     await page.getByRole('button', { name: 'Settings' }).first().click();
  99  |     await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
  100 |     
  101 |     await page.getByRole('tab', { name: 'Advanced' }).click();
  102 |     await expect(page.getByText('Bots')).toBeVisible({ timeout: 5000 });
  103 |     await expect(page.getByText('Debug')).toBeVisible({ timeout: 3000 });
  104 |   });
  105 | 
  106 |   test('About tab: version and links', async ({ page }) => {
  107 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  108 |     await page.getByRole('button', { name: 'Settings' }).first().click();
  109 |     await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
  110 |     
  111 |     await page.getByRole('tab', { name: 'About' }).click();
  112 |     await expect(page.getByText(/version/i)).toBeVisible({ timeout: 3000 });
  113 |     await expect(page.getByRole('link', { name: /github|source/i })).toBeVisible({ timeout: 3000 });
  114 |   });
  115 | 
  116 |   test('Profile screen accessible and editable', async ({ page }) => {
  117 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  118 |     
  119 |     const profileButton = page.getByRole('button', { name: /profile|Katie Rogers/i }).first();
  120 |     if (await profileButton.isVisible({ timeout: 5000 })) {
  121 |       await profileButton.click();
  122 |       
  123 |       await expect(page.getByRole('main')).toBeVisible({ timeout: 5000 });
  124 |       await expect(page.getByText('Katie Rogers')).toBeVisible({ timeout: 3000 });
  125 |     }
  126 |   });
  127 | 
  128 |   test('Font size setting persists', async ({ page }) => {
  129 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  130 |     await page.getByRole('button', { name: 'Settings' }).first().click();
  131 |     await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
  132 |     
  133 |     const fontSizeSelector = page.getByRole('combobox', { name: /font|size/i }).first();
  134 |     if (await fontSizeSelector.isVisible({ timeout: 2000 })) {
  135 |       await fontSizeSelector.click();
  136 |       await page.getByRole('option', { name: /large/i }).click();
  137 |       
  138 |       const fontSize = await page.evaluate(() => 
  139 |         getComputedStyle(document.documentElement).getPropertyValue('--nova-font-size')
  140 |       );
  141 |       expect(fontSize).toContain('large');
  142 |     }
  143 |   });
  144 | });
```