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
      - main [ref=e178]:
        - generic [ref=e180]:
          - generic [ref=e181]:
            - generic [ref=e182]:
              - button "Profile" [ref=e183] [cursor=pointer]:
                - img "Katie Rogers" [ref=e184]
              - generic [ref=e186]:
                - button "Katie Rogers Last seen 2 minutes ago" [ref=e187] [cursor=pointer]:
                  - generic [ref=e188]: Katie Rogers
                  - generic [ref=e190]: Last seen 2 minutes ago
                - tablist "Chat view" [ref=e191]:
                  - tab "Chat" [selected] [ref=e192] [cursor=pointer]
                  - tab "Gallery" [ref=e193] [cursor=pointer]:
                    - generic [ref=e200]: (11)
            - generic [ref=e201]:
              - button "Voice Call" [ref=e202] [cursor=pointer]
              - button "Video Call" [ref=e206] [cursor=pointer]
              - button "Search" [ref=e211] [cursor=pointer]
              - button "Pinned Messages" [ref=e216] [cursor=pointer]:
                - generic [aria-hidden] [ref=e222]: "3"
              - button "chat.moreActions" [ref=e224] [cursor=pointer]
          - generic [ref=e230]: Today, 24 June
          - generic [ref=e233]:
            - generic [ref=e241]:
              - paragraph [ref=e242]: security.firstContactTitle
              - paragraph [ref=e243]: security.firstContactDesc
              - generic [ref=e244]:
                - button "security.gotIt" [ref=e245] [cursor=pointer]
                - button "security.verifyContact" [ref=e246] [cursor=pointer]
            - log "Messages" [ref=e247]:
              - generic [ref=e249]:
                - generic [ref=e251]:
                  - generic [ref=e252]: NU
                  - generic [ref=e257] [cursor=pointer]:
                    - generic [ref=e258]:
                      - button "Reply to message" [ref=e259]
                      - button "Forward message" [ref=e263]
                      - button "Message actions" [ref=e266]
                    - generic [ref=e271]:
                      - generic [ref=e272]:
                        - paragraph [ref=e273]:
                          - generic [ref=e274]: Kyiv Independent Digest - summer series https://kyivindependent.com
                        - list "Link previews" [ref=e275]:
                          - generic [ref=e277]:
                            - generic [ref=e278]: kyivindependent.com
                            - heading "https://kyivindependent.com" [level=4] [ref=e284]
                            - generic [ref=e285]: https://kyivindependent.com
                      - generic [ref=e286]:
                        - generic [ref=e287]:
                          - button "Reply" [ref=e288]
                          - button "Edit" [ref=e293]
                        - generic [ref=e298]:
                          - generic [ref=e299]: 3 days ago
                          - generic "Sent" [ref=e300]
                - generic [ref=e305]:
                  - generic [ref=e306]: KR
                  - generic [ref=e311] [cursor=pointer]:
                    - generic [ref=e312]:
                      - button "Reply to message" [ref=e313]
                      - button "Forward message" [ref=e317]
                      - button "Message actions" [ref=e320]
                    - generic [ref=e325]:
                      - generic [ref=e327]:
                        - button "Play voice message" [ref=e328]
                        - generic [ref=e332]:
                          - generic "Click to seek" [ref=e333]:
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
                            - button [ref=e366]
                            - button [ref=e368]
                            - button [ref=e370]
                            - button [ref=e372]
                          - generic [ref=e374]:
                            - generic [ref=e375]: 0:42
                            - generic [ref=e376]: 0:42
                        - button "1x" [ref=e377]
                      - generic [ref=e378]:
                        - generic [ref=e379]:
                          - button "Reply" [ref=e380]
                          - button "Add reaction" [ref=e385]
                        - generic [ref=e388]: Today at 18:20
                - generic [ref=e390]:
                  - generic [ref=e391]: NU
                  - generic [ref=e396] [cursor=pointer]:
                    - generic [ref=e397]:
                      - button "Reply to message" [ref=e398]
                      - button "Forward message" [ref=e402]
                      - button "Message actions" [ref=e405]
                    - generic [ref=e410]:
                      - generic [ref=e411]:
                        - button "Play voice message" [ref=e412]
                        - generic [ref=e416]:
                          - generic "Click to seek" [ref=e417]:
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
                            - button [ref=e450]
                            - button [ref=e452]
                            - button [ref=e454]
                            - button [ref=e456]
                          - generic [ref=e458]:
                            - generic [ref=e459]: 1:15
                            - generic [ref=e460]: 1:15
                        - button "1x" [ref=e461]
                      - generic [ref=e462]:
                        - button "Reply" [ref=e463]
                        - generic [ref=e468]:
                          - generic [ref=e469]: Yesterday at 14:10
                          - generic "Sent" [ref=e470]
          - button "Scroll to 0 new messages" [ref=e474]
          - generic [ref=e478]:
            - button "Send options" [ref=e479] [cursor=pointer]
            - button "Attach" [ref=e483] [cursor=pointer]
            - generic [ref=e486]:
              - textbox "Type a message..." [ref=e487]
              - button "React" [ref=e488] [cursor=pointer]
            - button "Tap to record" [ref=e495] [cursor=pointer]
    - status [ref=e501]
    - alert [ref=e502]
  - dialog "Settings" [ref=e503]:
    - generic [ref=e504]:
      - generic [ref=e511]:
        - heading "Settings" [level=2] [ref=e512]
        - paragraph [ref=e513]: settings.subtitle
      - button "Close" [ref=e514]
    - tablist [ref=e519]:
      - tab "General Ctrl+1" [ref=e520] [cursor=pointer]:
        - generic [ref=e525]: General
        - generic [ref=e526]: Ctrl+1
      - tab "Notifications Ctrl+2" [active] [selected] [ref=e527] [cursor=pointer]:
        - generic [ref=e532]: Notifications
        - generic [ref=e534]: Ctrl+2
      - tab "Privacy Ctrl+3" [ref=e535] [cursor=pointer]:
        - generic [ref=e541]: Privacy
        - generic [ref=e542]: Ctrl+3
      - tab "Data Ctrl+4" [ref=e543] [cursor=pointer]:
        - generic [ref=e549]: Data
        - generic [ref=e550]: Ctrl+4
      - tab "Advanced Ctrl+5" [ref=e551] [cursor=pointer]:
        - generic [ref=e557]: Advanced
        - generic [ref=e558]: Ctrl+5
      - tab "About Ctrl+6" [ref=e559] [cursor=pointer]:
        - generic [ref=e565]: About
        - generic [ref=e566]: Ctrl+6
    - tabpanel "Notifications Ctrl+2" [ref=e568]:
      - generic [ref=e569]:
        - heading "Notifications" [level=3] [ref=e577]
        - generic [ref=e578]:
          - button "Notification Soundsettings.notificationSoundDesc" [ref=e579]
          - radiogroup "Notification Sound" [ref=e589]:
            - radio "Nova" [checked] [ref=e590] [cursor=pointer]:
              - generic [ref=e591]:
                - button "Play sound" [ref=e592]
                - text: Nova
            - radio "Pop" [ref=e596] [cursor=pointer]:
              - generic [ref=e597]:
                - button "Play sound" [ref=e598]
                - text: Pop
            - radio "Chime" [ref=e602] [cursor=pointer]:
              - generic [ref=e603]:
                - button "Play sound" [ref=e604]
                - text: Chime
            - radio "Chirp" [ref=e608] [cursor=pointer]:
              - generic [ref=e609]:
                - button "Play sound" [ref=e610]
                - text: Chirp
            - radio "Silent" [ref=e614] [cursor=pointer]
          - button "Vibrationsettings.vibrationDesc" [ref=e616]
          - button "Preview Messagessettings.previewMessagesDesc" [ref=e628]
          - button "Push NotificationsReceive push notifications when the app is in background" [ref=e638]
      - generic [ref=e648]:
        - generic [ref=e655]:
          - heading "Notification Settings" [level=3] [ref=e656]
          - text: Configure notification behavior for each chat type. Muted and priority contacts override these defaults.
        - generic [ref=e657]:
          - generic [ref=e658]: Default Notifications
          - generic [ref=e659]:
            - generic [ref=e660] [cursor=pointer]:
              - heading "Private Chats" [level=3] [ref=e667]
              - radiogroup "Private Chats" [ref=e668]:
                - radio "All" [checked] [ref=e669]
                - radio "Mentions" [ref=e676]
                - radio "None" [ref=e683]
            - generic [ref=e691] [cursor=pointer]:
              - heading "Groups" [level=3] [ref=e699]
              - radiogroup "Groups" [ref=e700]:
                - radio "All" [checked] [ref=e701]
                - radio "Mentions" [ref=e708]
                - radio "None" [ref=e715]
            - generic [ref=e723] [cursor=pointer]:
              - heading "Channels" [level=3] [ref=e730]
              - radiogroup "Channels" [ref=e731]:
                - radio "All" [ref=e732]
                - radio "Mentions" [checked] [ref=e738]
                - radio "None" [ref=e746]
            - generic [ref=e754] [cursor=pointer]:
              - heading "Bots" [level=3] [ref=e767]
              - radiogroup "Bots" [ref=e768]:
                - radio "All" [checked] [ref=e769]
                - radio "Mentions" [ref=e776]
                - radio "None" [ref=e783]
          - generic [ref=e791]:
            - generic [ref=e793]:
              - generic [ref=e794]: Muted contacts
              - button "Show list (0)" [ref=e795]
            - generic [ref=e798]:
              - generic [ref=e799]: Priority contacts
              - button "Show list (0)" [ref=e800]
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