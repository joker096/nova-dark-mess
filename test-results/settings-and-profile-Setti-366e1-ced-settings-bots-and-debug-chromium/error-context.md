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
            - generic [ref=e135]:
              - generic [ref=e136]: ST
              - generic "chats.online" [ref=e137]
            - generic [ref=e138]:
              - generic [ref=e139]:
                - heading "Stacy Roberts" [level=2] [ref=e141]
                - generic [ref=e142]: 40 mins
              - paragraph [ref=e144]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Daniel Bowey" [ref=e146] [cursor=pointer]:
            - generic [ref=e148]:
              - generic [ref=e149]: DA
              - generic "chats.online" [ref=e150]
            - generic [ref=e151]:
              - generic [ref=e152]:
                - heading "Daniel Bowey" [level=2] [ref=e154]
                - generic [ref=e155]: 2 hours
              - paragraph [ref=e157]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Real Kyiv Life" [ref=e159] [cursor=pointer]:
            - generic [ref=e164]:
              - generic [ref=e165]:
                - heading "Real Kyiv Life" [level=2] [ref=e167]
                - generic [ref=e168]: 10:35
              - generic [ref=e169]:
                - paragraph [ref=e170]: Ukraine keeps changing defense ministers. President Volodymyr Zelensky...
                - generic [ref=e171]: "12"
      - main [ref=e173]:
        - generic [ref=e175]:
          - generic [ref=e176]:
            - generic [ref=e177]:
              - button "Profile" [ref=e178] [cursor=pointer]:
                - img "Katie Rogers" [ref=e179]
              - generic [ref=e181]:
                - button "Katie Rogers Last seen 2 minutes ago" [ref=e182] [cursor=pointer]:
                  - generic [ref=e183]: Katie Rogers
                  - generic [ref=e185]: Last seen 2 minutes ago
                - tablist "Chat view" [ref=e186]:
                  - tab "Chat" [selected] [ref=e187] [cursor=pointer]
                  - tab "Gallery" [ref=e188] [cursor=pointer]:
                    - generic [ref=e194]: (11)
            - generic [ref=e195]:
              - button "Voice Call" [ref=e196] [cursor=pointer]
              - button "Video Call" [ref=e200] [cursor=pointer]
              - button "Search" [ref=e205] [cursor=pointer]
              - button "Pinned Messages" [ref=e210] [cursor=pointer]:
                - generic [aria-hidden] [ref=e216]: "3"
              - button "chat.moreActions" [ref=e218] [cursor=pointer]
          - generic [ref=e224]: Today, 24 June
          - generic [ref=e227]:
            - generic [ref=e233]:
              - paragraph [ref=e234]: security.firstContactTitle
              - paragraph [ref=e235]: security.firstContactDesc
              - generic [ref=e236]:
                - button "security.gotIt" [ref=e237] [cursor=pointer]
                - button "security.verifyContact" [ref=e238] [cursor=pointer]
            - log "Messages" [ref=e239]:
              - generic [ref=e241]:
                - generic [ref=e243]:
                  - generic [ref=e244]: NU
                  - generic [ref=e249] [cursor=pointer]:
                    - generic [ref=e250]:
                      - button "Reply to message" [ref=e251]
                      - button "Forward message" [ref=e255]
                      - button "Message actions" [ref=e258]
                    - generic [ref=e263]:
                      - generic [ref=e264]:
                        - paragraph [ref=e265]:
                          - generic [ref=e266]: Kyiv Independent Digest - summer series https://kyivindependent.com
                        - list "Link previews" [ref=e267]:
                          - generic [ref=e269]:
                            - generic [ref=e270]: kyivindependent.com
                            - heading "https://kyivindependent.com" [level=4] [ref=e276]
                            - generic [ref=e277]: https://kyivindependent.com
                      - generic [ref=e278]:
                        - generic [ref=e279]:
                          - button "Reply" [ref=e280]
                          - button "Edit" [ref=e285]
                        - generic [ref=e290]:
                          - generic [ref=e291]: 3 days ago
                          - generic "Sent" [ref=e292]
                - generic [ref=e297]:
                  - generic [ref=e298]: KR
                  - generic [ref=e303] [cursor=pointer]:
                    - generic [ref=e304]:
                      - button "Reply to message" [ref=e305]
                      - button "Forward message" [ref=e309]
                      - button "Message actions" [ref=e312]
                    - generic [ref=e317]:
                      - generic [ref=e319]:
                        - button "Play voice message" [ref=e320]
                        - generic [ref=e324]:
                          - generic "Click to seek" [ref=e325]:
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
                            - button [ref=e364]
                          - generic [ref=e366]:
                            - generic [ref=e367]: 0:42
                            - generic [ref=e368]: 0:42
                        - button "1x" [ref=e369]
                      - generic [ref=e370]:
                        - generic [ref=e371]:
                          - button "Reply" [ref=e372]
                          - button "Add reaction" [ref=e377]
                        - generic [ref=e380]: Today at 18:20
                - generic [ref=e382]:
                  - generic [ref=e383]: NU
                  - generic [ref=e388] [cursor=pointer]:
                    - generic [ref=e389]:
                      - button "Reply to message" [ref=e390]
                      - button "Forward message" [ref=e394]
                      - button "Message actions" [ref=e397]
                    - generic [ref=e402]:
                      - generic [ref=e403]:
                        - button "Play voice message" [ref=e404]
                        - generic [ref=e408]:
                          - generic "Click to seek" [ref=e409]:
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
                            - button [ref=e448]
                          - generic [ref=e450]:
                            - generic [ref=e451]: 1:15
                            - generic [ref=e452]: 1:15
                        - button "1x" [ref=e453]
                      - generic [ref=e454]:
                        - button "Reply" [ref=e455]
                        - generic [ref=e460]:
                          - generic [ref=e461]: Yesterday at 14:10
                          - generic "Sent" [ref=e462]
          - button "Scroll to 0 new messages" [ref=e466]
          - generic [ref=e470]:
            - button "Send options" [ref=e471] [cursor=pointer]
            - button "Attach" [ref=e475] [cursor=pointer]
            - generic [ref=e478]:
              - textbox "Type a message..." [ref=e479]
              - button "React" [ref=e480] [cursor=pointer]
            - button "Tap to record" [ref=e485] [cursor=pointer]
    - status [ref=e489]
    - alert [ref=e490]
  - dialog "Settings" [ref=e491]:
    - generic [ref=e492]:
      - generic [ref=e499]:
        - heading "Settings" [level=2] [ref=e500]
        - paragraph [ref=e501]: settings.subtitle
      - button "Close" [ref=e502]
    - tablist [ref=e507]:
      - tab "General Ctrl+1" [ref=e508] [cursor=pointer]:
        - generic [ref=e513]: General
        - generic [ref=e514]: Ctrl+1
      - tab "Notifications Ctrl+2" [ref=e515] [cursor=pointer]:
        - generic [ref=e520]: Notifications
        - generic [ref=e521]: Ctrl+2
      - tab "Privacy Ctrl+3" [ref=e522] [cursor=pointer]:
        - generic [ref=e528]: Privacy
        - generic [ref=e529]: Ctrl+3
      - tab "Data Ctrl+4" [ref=e530] [cursor=pointer]:
        - generic [ref=e536]: Data
        - generic [ref=e537]: Ctrl+4
      - tab "Advanced Ctrl+5" [active] [selected] [ref=e538] [cursor=pointer]:
        - generic [ref=e542]: Advanced
        - generic [ref=e544]: Ctrl+5
      - tab "About Ctrl+6" [ref=e545] [cursor=pointer]:
        - generic [ref=e550]: About
        - generic [ref=e551]: Ctrl+6
    - tabpanel "Advanced Ctrl+5" [ref=e553]:
      - generic [ref=e554]:
        - heading "Advertising" [level=3] [ref=e563]
        - button "settings.adPreferencessettings.adPreferencesDesc" [ref=e565]
      - generic [ref=e575]:
        - heading "Join request delivery" [level=3] [ref=e583]
        - generic [ref=e584]:
          - text: Nothing queued
          - button "settings.retryAll" [ref=e585] [cursor=pointer]
      - generic [ref=e586]:
        - heading "Bots" [level=3] [ref=e598]
        - generic [ref=e600]:
          - button "@novafather_bot NovaFather 🤖 4 permissions · 11 commands Disable bot.block bot.uninstall" [ref=e601] [cursor=pointer]:
            - generic [ref=e602]:
              - generic [ref=e612]:
                - generic [ref=e613]:
                  - paragraph [ref=e614]: "@novafather_bot"
                  - generic [ref=e615]: NovaFather 🤖
                - generic [ref=e616]:
                  - generic [ref=e617]: 4 permissions
                  - generic [ref=e618]: ·
                  - generic [ref=e619]: 11 commands
              - generic [ref=e620]:
                - button "Disable" [ref=e621]
                - button "bot.block" [ref=e626]
                - button "bot.uninstall" [ref=e630]
          - button "@echo_bot Echo Bot 3 permissions · 2 commands Disable bot.block bot.uninstall" [ref=e635] [cursor=pointer]:
            - generic [ref=e636]:
              - generic [ref=e646]:
                - generic [ref=e647]:
                  - paragraph [ref=e648]: "@echo_bot"
                  - generic [ref=e649]: Echo Bot
                - generic [ref=e650]:
                  - generic [ref=e651]: 3 permissions
                  - generic [ref=e652]: ·
                  - generic [ref=e653]: 2 commands
              - generic [ref=e654]:
                - button "Disable" [ref=e655]
                - button "bot.block" [ref=e660]
                - button "bot.uninstall" [ref=e664]
      - generic [ref=e669]:
        - heading "Security" [level=3] [ref=e678]
        - generic [ref=e679]:
          - button "settings.pinEnabledsettings.pinDesc" [ref=e680]
          - button "Show Recovery Phrasesettings.showSeedPhraseDesc" [ref=e691]
      - generic [ref=e700]:
        - heading "Analytics Dashboard" [level=3] [ref=e709]
        - button "Analytics Dashboardanalytics.openDesc" [ref=e711]
      - generic [ref=e721]:
        - heading "Sites" [level=3] [ref=e729]
        - button "Sitessites.openDesc" [ref=e731]
      - generic [ref=e740]:
        - heading "Mesh Map" [level=3] [ref=e748]
        - button "Mesh MapmeshMap.openDesc" [ref=e750]
      - generic [ref=e759]:
        - heading "Debug" [level=3] [ref=e771]
        - generic [ref=e772]:
          - generic [ref=e773]:
            - button "Performance" [ref=e775] [cursor=pointer]
            - button "Network" [ref=e786] [cursor=pointer]
            - button "Storage" [ref=e796] [cursor=pointer]
            - button "Bots" [ref=e806] [cursor=pointer]
            - button "Cryptography" [ref=e820] [cursor=pointer]
          - generic [ref=e830]:
            - generic [ref=e831]:
              - generic [ref=e832]: Logs
              - generic [ref=e838]:
                - combobox [ref=e839]:
                  - option "All" [selected]
                  - option "Debug"
                  - option "Info"
                  - option "Warning"
                  - option "Error"
                - button "Copy logs" [ref=e840]
                - button "Clear logs" [ref=e844]
            - generic [ref=e848]:
              - generic [ref=e849]:
                - generic [ref=e850]: "[14:32:15]"
                - text: INFOApp initialized
              - generic [ref=e851]:
                - generic [ref=e852]: "[14:32:16]"
                - text: DEBUGLoading settings from IndexedDB
              - generic [ref=e853]:
                - generic [ref=e854]: "[14:32:16]"
                - text: INFOSettings loaded
              - generic [ref=e855]:
                - generic [ref=e856]: "[14:32:17]"
                - text: DEBUGConnecting to relay wss://relay.nova.example
              - generic [ref=e857]:
                - generic [ref=e858]: "[14:32:18]"
                - text: INFORelay connection established
              - generic [ref=e859]:
                - generic [ref=e860]: "[14:32:19]"
                - text: DEBUGStarting ICE gathering
              - generic [ref=e861]:
                - generic [ref=e862]: "[14:32:20]"
                - text: "INFOICE candidates gathered: 6"
              - generic [ref=e863]:
                - generic [ref=e864]: "[14:32:21]"
                - text: WARNPeer connection timeout, retrying...
              - generic [ref=e865]:
                - generic [ref=e866]: "[14:32:23]"
                - text: INFOPeer connection established
              - generic [ref=e867]:
                - generic [ref=e868]: "[14:32:24]"
                - text: DEBUGSyncing message queue
              - generic [ref=e869]:
                - generic [ref=e870]: "[14:32:25]"
                - text: "INFOQueue synced: 42 messages"
              - generic [ref=e871]:
                - generic [ref=e872]: "[14:32:26]"
                - text: "ERRORFailed to decrypt message: invalid key"
              - generic [ref=e873]:
                - generic [ref=e874]: "[14:32:27]"
                - text: DEBUGRe-keying session
              - generic [ref=e875]:
                - generic [ref=e876]: "[14:32:28]"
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