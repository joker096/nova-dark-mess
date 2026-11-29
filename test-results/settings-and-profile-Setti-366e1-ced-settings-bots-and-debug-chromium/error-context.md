# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings-and-profile.spec.ts >> Settings & Profile Workflows >> Advanced settings: bots and debug
- Location: e2e\settings-and-profile.spec.ts:96:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Bots')
Expected: visible
Error: strict mode violation: getByText('Bots') resolved to 2 elements:
    1) <h3 class="nova-title-sm uppercase tracking-wider">Bots</h3> aka getByRole('heading', { name: 'Bots' })
    2) <label class="nova-label ">Bots</label> aka getByRole('button', { name: 'Bots' })

Call log:
  - Expect "toBeVisible" getByText('Bots') with timeout 5000ms
  - waiting for getByText('Bots')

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
      - main [ref=e172]:
        - generic [ref=e174]:
          - generic [ref=e175]:
            - generic [ref=e176]:
              - button "Profile" [ref=e177] [cursor=pointer]:
                - img "Katie Rogers" [ref=e178]
              - generic [ref=e180]:
                - button "Katie Rogers Last seen 2 minutes ago" [ref=e181] [cursor=pointer]:
                  - generic [ref=e182]: Katie Rogers
                  - generic [ref=e184]: Last seen 2 minutes ago
                - tablist "Chat view" [ref=e185]:
                  - tab "Chat" [selected] [ref=e186] [cursor=pointer]
                  - tab "Gallery" [ref=e187] [cursor=pointer]:
                    - generic [ref=e192]: chat.tabGallery
                    - generic [ref=e193]: (11)
            - generic [ref=e194]:
              - button "Voice Call" [ref=e195] [cursor=pointer]
              - button "Video Call" [ref=e199] [cursor=pointer]
              - button "Search" [ref=e204] [cursor=pointer]
              - button "Pinned Messages" [ref=e209] [cursor=pointer]:
                - generic [aria-hidden] [ref=e215]: "3"
              - button "chat.moreActions" [ref=e217] [cursor=pointer]
          - generic [ref=e223]: Today, 24 June
          - generic [ref=e226]:
            - generic [ref=e232]:
              - paragraph [ref=e233]: security.firstContactTitle
              - paragraph [ref=e234]: security.firstContactDesc
              - generic [ref=e235]:
                - button "security.gotIt" [ref=e236] [cursor=pointer]
                - button "security.verifyContact" [ref=e237] [cursor=pointer]
            - log "Messages" [ref=e238]:
              - generic [ref=e240]:
                - generic [ref=e242]:
                  - generic [ref=e243]: NU
                  - generic [ref=e248] [cursor=pointer]:
                    - generic [ref=e249]:
                      - button "Reply to message" [ref=e250]
                      - button "Forward message" [ref=e254]
                      - button "Message actions" [ref=e257]
                    - generic [ref=e262]:
                      - generic [ref=e263]:
                        - paragraph [ref=e264]:
                          - generic [ref=e265]: Kyiv Independent Digest - summer series https://kyivindependent.com
                        - list "Link previews" [ref=e266]:
                          - generic [ref=e268]:
                            - generic [ref=e269]: kyivindependent.com
                            - heading "https://kyivindependent.com" [level=4] [ref=e275]
                            - generic [ref=e276]: https://kyivindependent.com
                      - generic [ref=e277]:
                        - generic [ref=e278]:
                          - button "Reply" [ref=e279]
                          - button "Edit" [ref=e284]
                        - generic [ref=e289]:
                          - generic [ref=e290]: 3 days ago
                          - generic "Sent" [ref=e291]
                - generic [ref=e296]:
                  - generic [ref=e297]: KR
                  - generic [ref=e302] [cursor=pointer]:
                    - generic [ref=e303]:
                      - button "Reply to message" [ref=e304]
                      - button "Forward message" [ref=e308]
                      - button "Message actions" [ref=e311]
                    - generic [ref=e316]:
                      - generic [ref=e318]:
                        - button "Play voice message" [ref=e319]
                        - generic [ref=e323]:
                          - generic "Click to seek" [ref=e324]:
                            - button [ref=e325]
                            - button [ref=e327]
                            - button [ref=e329]
                            - button [ref=e331]
                            - button [ref=e333]
                            - button [ref=e335]
                            - button [ref=e337]
                            - button [ref=e339]
                            - button [ref=e341]
                            - button [ref=e343]
                            - button [ref=e345]
                            - button [ref=e347]
                            - button [ref=e349]
                            - button [ref=e351]
                            - button [ref=e353]
                            - button [ref=e355]
                            - button [ref=e357]
                            - button [ref=e359]
                            - button [ref=e361]
                            - button [ref=e363]
                          - generic [ref=e365]:
                            - generic [ref=e366]: 0:42
                            - generic [ref=e367]: 0:42
                        - button "1x" [ref=e368]
                      - generic [ref=e369]:
                        - generic [ref=e370]:
                          - button "Reply" [ref=e371]
                          - button "Add reaction" [ref=e376]
                        - generic [ref=e379]: Today at 18:20
                - generic [ref=e381]:
                  - generic [ref=e382]: NU
                  - generic [ref=e387] [cursor=pointer]:
                    - generic [ref=e388]:
                      - button "Reply to message" [ref=e389]
                      - button "Forward message" [ref=e393]
                      - button "Message actions" [ref=e396]
                    - generic [ref=e401]:
                      - generic [ref=e402]:
                        - button "Play voice message" [ref=e403]
                        - generic [ref=e407]:
                          - generic "Click to seek" [ref=e408]:
                            - button [ref=e409]
                            - button [ref=e411]
                            - button [ref=e413]
                            - button [ref=e415]
                            - button [ref=e417]
                            - button [ref=e419]
                            - button [ref=e421]
                            - button [ref=e423]
                            - button [ref=e425]
                            - button [ref=e427]
                            - button [ref=e429]
                            - button [ref=e431]
                            - button [ref=e433]
                            - button [ref=e435]
                            - button [ref=e437]
                            - button [ref=e439]
                            - button [ref=e441]
                            - button [ref=e443]
                            - button [ref=e445]
                            - button [ref=e447]
                          - generic [ref=e449]:
                            - generic [ref=e450]: 1:15
                            - generic [ref=e451]: 1:15
                        - button "1x" [ref=e452]
                      - generic [ref=e453]:
                        - button "Reply" [ref=e454]
                        - generic [ref=e459]:
                          - generic [ref=e460]: Yesterday at 14:10
                          - generic "Sent" [ref=e461]
          - button "Scroll to 0 new messages" [ref=e465]
          - generic [ref=e469]:
            - button "Send options" [ref=e470] [cursor=pointer]
            - button "Attach" [ref=e474] [cursor=pointer]
            - generic [ref=e477]:
              - textbox "Type a message..." [ref=e478]
              - button "React" [ref=e479] [cursor=pointer]
            - button "Tap to record" [ref=e484] [cursor=pointer]
    - status [ref=e488]
    - alert [ref=e489]
  - dialog "Settings" [ref=e490]:
    - generic [ref=e491]:
      - generic [ref=e498]:
        - heading "Settings" [level=2] [ref=e499]
        - paragraph [ref=e500]: settings.subtitle
      - button "Close" [ref=e501]
    - tablist [ref=e506]:
      - tab "General Ctrl+1" [ref=e507] [cursor=pointer]:
        - generic [ref=e512]: General
        - generic [ref=e513]: Ctrl+1
      - tab "Notifications Ctrl+2" [ref=e514] [cursor=pointer]:
        - generic [ref=e519]: Notifications
        - generic [ref=e520]: Ctrl+2
      - tab "Privacy Ctrl+3" [ref=e521] [cursor=pointer]:
        - generic [ref=e527]: Privacy
        - generic [ref=e528]: Ctrl+3
      - tab "Data Ctrl+4" [ref=e529] [cursor=pointer]:
        - generic [ref=e535]: Data
        - generic [ref=e536]: Ctrl+4
      - tab "Advanced Ctrl+5" [active] [selected] [ref=e537] [cursor=pointer]:
        - generic [ref=e541]: Advanced
        - generic [ref=e543]: Ctrl+5
      - tab "About Ctrl+6" [ref=e544] [cursor=pointer]:
        - generic [ref=e549]: About
        - generic [ref=e550]: Ctrl+6
    - tabpanel "Advanced Ctrl+5" [ref=e552]:
      - generic [ref=e553]:
        - heading "Advertising" [level=3] [ref=e562]
        - button "settings.adPreferencessettings.adPreferencesDesc" [ref=e564]
      - generic [ref=e574]:
        - heading "Join request delivery" [level=3] [ref=e582]
        - generic [ref=e583]:
          - text: Nothing queued
          - button "settings.retryAll" [ref=e584] [cursor=pointer]
      - generic [ref=e585]:
        - heading "Bots" [level=3] [ref=e597]
        - generic [ref=e599]:
          - button "@novafather_bot NovaFather 🤖 4 permissions · 11 commands Disable bot.block bot.uninstall" [ref=e600] [cursor=pointer]:
            - generic [ref=e601]:
              - generic [ref=e611]:
                - generic [ref=e612]:
                  - paragraph [ref=e613]: "@novafather_bot"
                  - generic [ref=e614]: NovaFather 🤖
                - generic [ref=e615]:
                  - generic [ref=e616]: 4 permissions
                  - generic [ref=e617]: ·
                  - generic [ref=e618]: 11 commands
              - generic [ref=e619]:
                - button "Disable" [ref=e620]
                - button "bot.block" [ref=e625]
                - button "bot.uninstall" [ref=e629]
          - button "@echo_bot Echo Bot 3 permissions · 2 commands Disable bot.block bot.uninstall" [ref=e634] [cursor=pointer]:
            - generic [ref=e635]:
              - generic [ref=e645]:
                - generic [ref=e646]:
                  - paragraph [ref=e647]: "@echo_bot"
                  - generic [ref=e648]: Echo Bot
                - generic [ref=e649]:
                  - generic [ref=e650]: 3 permissions
                  - generic [ref=e651]: ·
                  - generic [ref=e652]: 2 commands
              - generic [ref=e653]:
                - button "Disable" [ref=e654]
                - button "bot.block" [ref=e659]
                - button "bot.uninstall" [ref=e663]
      - generic [ref=e668]:
        - heading "Security" [level=3] [ref=e677]
        - generic [ref=e678]:
          - button "settings.pinEnabledsettings.pinDesc" [ref=e679]
          - button "Show Recovery Phrasesettings.showSeedPhraseDesc" [ref=e690]
      - generic [ref=e699]:
        - heading "Analytics" [level=3] [ref=e708]
        - button "Analyticsanalytics.openDesc" [ref=e710]
      - generic [ref=e720]:
        - heading "Sites" [level=3] [ref=e728]
        - button "Sitessites.openDesc" [ref=e730]
      - generic [ref=e739]:
        - heading "Mesh Map" [level=3] [ref=e747]
        - button "Mesh MapmeshMap.openDesc" [ref=e749]
      - generic [ref=e758]:
        - heading "Debug" [level=3] [ref=e770]
        - generic [ref=e771]:
          - generic [ref=e772]:
            - button "Performance" [ref=e774] [cursor=pointer]
            - button "Network" [ref=e785] [cursor=pointer]
            - button "Storage" [ref=e795] [cursor=pointer]
            - button "Bots" [ref=e805] [cursor=pointer]
            - button "Cryptography" [ref=e819] [cursor=pointer]
          - generic [ref=e829]:
            - generic [ref=e830]:
              - generic [ref=e831]: Logs
              - generic [ref=e837]:
                - combobox [ref=e838]:
                  - option "All" [selected]
                  - option "Debug"
                  - option "Info"
                  - option "Warning"
                  - option "Error"
                - button "Copy logs" [ref=e839]
                - button "Clear logs" [ref=e843]
            - generic [ref=e847]:
              - generic [ref=e848]:
                - generic [ref=e849]: "[14:32:15]"
                - text: INFOApp initialized
              - generic [ref=e850]:
                - generic [ref=e851]: "[14:32:16]"
                - text: DEBUGLoading settings from IndexedDB
              - generic [ref=e852]:
                - generic [ref=e853]: "[14:32:16]"
                - text: INFOSettings loaded
              - generic [ref=e854]:
                - generic [ref=e855]: "[14:32:17]"
                - text: DEBUGConnecting to relay wss://relay.nova.example
              - generic [ref=e856]:
                - generic [ref=e857]: "[14:32:18]"
                - text: INFORelay connection established
              - generic [ref=e858]:
                - generic [ref=e859]: "[14:32:19]"
                - text: DEBUGStarting ICE gathering
              - generic [ref=e860]:
                - generic [ref=e861]: "[14:32:20]"
                - text: "INFOICE candidates gathered: 6"
              - generic [ref=e862]:
                - generic [ref=e863]: "[14:32:21]"
                - text: WARNPeer connection timeout, retrying...
              - generic [ref=e864]:
                - generic [ref=e865]: "[14:32:23]"
                - text: INFOPeer connection established
              - generic [ref=e866]:
                - generic [ref=e867]: "[14:32:24]"
                - text: DEBUGSyncing message queue
              - generic [ref=e868]:
                - generic [ref=e869]: "[14:32:25]"
                - text: "INFOQueue synced: 42 messages"
              - generic [ref=e870]:
                - generic [ref=e871]: "[14:32:26]"
                - text: "ERRORFailed to decrypt message: invalid key"
              - generic [ref=e872]:
                - generic [ref=e873]: "[14:32:27]"
                - text: DEBUGRe-keying session
              - generic [ref=e874]:
                - generic [ref=e875]: "[14:32:28]"
                - text: INFOSession re-keyed successfully
```

# Test source

```ts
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
  74  |     await expect(page.getByText('Priority Contacts')).toBeVisible({ timeout: 3000 });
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
> 102 |     await expect(page.getByText('Bots')).toBeVisible({ timeout: 5000 });
      |                                          ^ Error: expect(locator).toBeVisible() failed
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