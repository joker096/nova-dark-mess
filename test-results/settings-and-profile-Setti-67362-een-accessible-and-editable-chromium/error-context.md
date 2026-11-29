# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings-and-profile.spec.ts >> Settings & Profile Workflows >> Profile screen accessible and editable
- Location: e2e\settings-and-profile.spec.ts:116:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Katie Rogers')
Expected: visible
Error: strict mode violation: getByText('Katie Rogers') resolved to 3 elements:
    1) <h2 class="nova-title-md truncate tracking-tight group-hover:text-[var(--nova-accent-color)] transition-colors">Katie Rogers</h2> aka getByRole('button', { name: 'Chat with Katie Rogers' })
    2) <span class="font-semibold text-[13px] leading-tight text-[var(--nova-text-primary)] tracking-tight group-hover:text-[var(--nova-accent-color,#ff4e18)] transition truncate">Katie Rogers</span> aka getByRole('button', { name: 'Katie Rogers Last seen 2' })
    3) <h2 class="nova-title-md truncate tracking-tight group-hover:text-[var(--nova-accent-color)] transition-colors">Katie Rogers</h2> aka getByText('Katie Rogers').nth(2)

Call log:
  - Expect "toBeVisible" getByText('Katie Rogers') with timeout 3000ms
  - waiting for getByText('Katie Rogers')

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
          - button "Chat with Katie Rogers" [active] [ref=e86] [cursor=pointer]:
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
            - generic [ref=e121]:
              - generic [ref=e122]: KU
              - generic "chats.online" [ref=e123]
            - generic [ref=e124]:
              - generic [ref=e125]:
                - heading "Kurt Williamson" [level=2] [ref=e127]
                - generic [ref=e128]: 38 mins
              - generic [ref=e129]:
                - paragraph [ref=e130]: "Charlotte : Are they still open at sunday? We can give them a visit."
                - generic [ref=e131]: "3"
          - button "Chat with Stacy Roberts" [ref=e134] [cursor=pointer]:
            - generic [ref=e136]:
              - generic [ref=e137]: ST
              - generic "chats.online" [ref=e138]
            - generic [ref=e139]:
              - generic [ref=e140]:
                - heading "Stacy Roberts" [level=2] [ref=e142]
                - generic [ref=e143]: 40 mins
              - paragraph [ref=e145]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Daniel Bowey" [ref=e147] [cursor=pointer]:
            - generic [ref=e149]:
              - generic [ref=e150]: DA
              - generic "chats.online" [ref=e151]
            - generic [ref=e152]:
              - generic [ref=e153]:
                - heading "Daniel Bowey" [level=2] [ref=e155]
                - generic [ref=e156]: 2 hours
              - paragraph [ref=e158]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Real Kyiv Life" [ref=e160] [cursor=pointer]:
            - generic [ref=e165]:
              - generic [ref=e166]:
                - heading "Real Kyiv Life" [level=2] [ref=e168]
                - generic [ref=e169]: 10:35
              - generic [ref=e170]:
                - paragraph [ref=e171]: Ukraine keeps changing defense ministers. President Volodymyr Zelensky...
                - generic [ref=e172]: "12"
      - main [ref=e174]:
        - generic [ref=e176]:
          - generic [ref=e177]:
            - generic [ref=e178]:
              - button "Profile" [ref=e179] [cursor=pointer]:
                - img "Katie Rogers" [ref=e180]
              - generic [ref=e182]:
                - button "Katie Rogers Last seen 2 minutes ago" [ref=e183] [cursor=pointer]:
                  - generic [ref=e184]: Katie Rogers
                  - generic [ref=e186]: Last seen 2 minutes ago
                - tablist "Chat view" [ref=e187]:
                  - tab "Chat" [selected] [ref=e188] [cursor=pointer]
                  - tab "Gallery" [ref=e189] [cursor=pointer]:
                    - generic [ref=e195]: (11)
            - generic [ref=e196]:
              - button "Voice Call" [ref=e197] [cursor=pointer]
              - button "Video Call" [ref=e201] [cursor=pointer]
              - button "Search" [ref=e206] [cursor=pointer]
              - button "Pinned Messages" [ref=e211] [cursor=pointer]:
                - generic [aria-hidden] [ref=e217]: "3"
              - button "chat.moreActions" [ref=e219] [cursor=pointer]
          - generic [ref=e225]: Today, 24 June
          - generic [ref=e228]:
            - generic [ref=e234]:
              - paragraph [ref=e235]: security.firstContactTitle
              - paragraph [ref=e236]: security.firstContactDesc
              - generic [ref=e237]:
                - button "security.gotIt" [ref=e238] [cursor=pointer]
                - button "security.verifyContact" [ref=e239] [cursor=pointer]
            - log "Messages" [ref=e240]:
              - generic [ref=e242]:
                - generic [ref=e244]:
                  - generic [ref=e245]: NU
                  - generic [ref=e250] [cursor=pointer]:
                    - generic [ref=e251]:
                      - button "Reply to message" [ref=e252]
                      - button "Forward message" [ref=e256]
                      - button "Message actions" [ref=e259]
                    - generic [ref=e264]:
                      - generic [ref=e265]:
                        - paragraph [ref=e266]:
                          - generic [ref=e267]: Kyiv Independent Digest - summer series https://kyivindependent.com
                        - list "Link previews" [ref=e268]:
                          - generic [ref=e270]:
                            - generic [ref=e271]: kyivindependent.com
                            - heading "https://kyivindependent.com" [level=4] [ref=e277]
                            - generic [ref=e278]: https://kyivindependent.com
                      - generic [ref=e279]:
                        - generic [ref=e280]:
                          - button "Reply" [ref=e281]
                          - button "Edit" [ref=e286]
                        - generic [ref=e291]:
                          - generic [ref=e292]: 3 days ago
                          - generic "Sent" [ref=e293]
                - generic [ref=e298]:
                  - generic [ref=e299]: KR
                  - generic [ref=e304] [cursor=pointer]:
                    - generic [ref=e305]:
                      - button "Reply to message" [ref=e306]
                      - button "Forward message" [ref=e310]
                      - button "Message actions" [ref=e313]
                    - generic [ref=e318]:
                      - generic [ref=e320]:
                        - button "Play voice message" [ref=e321]
                        - generic [ref=e325]:
                          - generic "Click to seek" [ref=e326]:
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
                            - button [ref=e365]
                          - generic [ref=e367]:
                            - generic [ref=e368]: 0:42
                            - generic [ref=e369]: 0:42
                        - button "1x" [ref=e370]
                      - generic [ref=e371]:
                        - generic [ref=e372]:
                          - button "Reply" [ref=e373]
                          - button "Add reaction" [ref=e378]
                        - generic [ref=e381]: Today at 18:20
                - generic [ref=e383]:
                  - generic [ref=e384]: NU
                  - generic [ref=e389] [cursor=pointer]:
                    - generic [ref=e390]:
                      - button "Reply to message" [ref=e391]
                      - button "Forward message" [ref=e395]
                      - button "Message actions" [ref=e398]
                    - generic [ref=e403]:
                      - generic [ref=e404]:
                        - button "Play voice message" [ref=e405]
                        - generic [ref=e409]:
                          - generic "Click to seek" [ref=e410]:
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
                            - button [ref=e449]
                          - generic [ref=e451]:
                            - generic [ref=e452]: 1:15
                            - generic [ref=e453]: 1:15
                        - button "1x" [ref=e454]
                      - generic [ref=e455]:
                        - button "Reply" [ref=e456]
                        - generic [ref=e461]:
                          - generic [ref=e462]: Yesterday at 14:10
                          - generic "Sent" [ref=e463]
          - button "Scroll to 0 new messages" [ref=e467]
          - generic [ref=e471]:
            - button "Send options" [ref=e472] [cursor=pointer]
            - button "Attach" [ref=e476] [cursor=pointer]
            - generic [ref=e479]:
              - textbox "Type a message..." [ref=e480]
              - button "React" [ref=e481] [cursor=pointer]
            - button "Tap to record" [ref=e486] [cursor=pointer]
    - status [ref=e490]
    - alert [ref=e491]
```

# Test source

```ts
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
> 124 |       await expect(page.getByText('Katie Rogers')).toBeVisible({ timeout: 3000 });
      |                                                    ^ Error: expect(locator).toBeVisible() failed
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