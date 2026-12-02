# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: android-startup.spec.ts >> Android App Crash Detection >> no console errors on startup
- Location: e2e\android-startup.spec.ts:82:3

# Error details

```
Error: expect(received).toHaveLength(expected)

Expected length: 0
Received length: 2
Received array:  ["Failed to load resource: the server responded with a status of 401 ()", "Failed to load resource: the server responded with a status of 401 ()"]
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - link "Skip to main content" [ref=e2] [cursor=pointer]:
    - /url: "#main-content"
  - generic [ref=e3]:
    - link "Skip to main content" [ref=e4] [cursor=pointer]:
      - /url: "#main-content"
    - generic [ref=e5]:
      - 'navigation "TODO: common.mainNavigation" [ref=e6]':
        - generic [ref=e7]:
          - button "Chats" [ref=e9] [cursor=pointer]:
            - generic [ref=e13]: "16"
          - button "Channels" [ref=e16] [cursor=pointer]
          - button "Folders" [ref=e19] [cursor=pointer]
        - button "Contacts" [ref=e23] [cursor=pointer]
        - generic [ref=e29]:
          - button "Settings" [ref=e30] [cursor=pointer]
          - button "Nova user (Online)" [ref=e34] [cursor=pointer]:
            - generic [ref=e35]: "NO"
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
          - button "Story from Melinda" [ref=e60] [cursor=pointer]:
            - generic [ref=e63]: "4"
            - generic [ref=e64]: Melinda
          - button "Story from Sergey" [ref=e67] [cursor=pointer]:
            - generic [ref=e70]: "3"
            - generic [ref=e71]: Sergey
          - button "Story from Veronika" [ref=e74] [cursor=pointer]:
            - generic [ref=e77]: "5"
            - generic [ref=e78]: Veronika
          - button "Story from Miles" [ref=e81] [cursor=pointer]:
            - generic [ref=e84]: "8"
            - generic [ref=e85]: Miles
        - generic [ref=e88]:
          - button "Chat with Katie Rogers" [ref=e90] [cursor=pointer]:
            - generic [ref=e91]: KA
            - generic [ref=e94]:
              - generic [ref=e95]:
                - heading "Katie Rogers" [level=2] [ref=e97]
                - generic [ref=e98]: 17 mins
              - paragraph [ref=e100]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Thailand Trip" [ref=e109] [cursor=pointer]:
            - generic [ref=e115]:
              - generic [ref=e116]:
                - heading "Thailand Trip" [level=2] [ref=e118]
                - generic [ref=e119]: 24 mins
              - paragraph [ref=e121]: Any chance to fo that tomorrow? We going hard, haha
          - button "Chat with Kurt Williamson" [ref=e123] [cursor=pointer]:
            - generic [ref=e124]: KU
            - generic [ref=e127]:
              - generic [ref=e128]:
                - heading "Kurt Williamson" [level=2] [ref=e130]
                - generic [ref=e131]: 38 mins
              - generic [ref=e132]:
                - paragraph [ref=e133]: "Charlotte : Are they still open at sunday? We can give them a visit."
                - generic [ref=e134]: "3"
          - button "Chat with Stacy Roberts" [ref=e137] [cursor=pointer]:
            - generic [ref=e138]: ST
            - generic [ref=e141]:
              - generic [ref=e142]:
                - heading "Stacy Roberts" [level=2] [ref=e144]
                - generic [ref=e145]: 40 mins
              - paragraph [ref=e147]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Daniel Bowey" [ref=e149] [cursor=pointer]:
            - generic [ref=e150]: DA
            - generic [ref=e153]:
              - generic [ref=e154]:
                - heading "Daniel Bowey" [level=2] [ref=e156]
                - generic [ref=e157]: 2 hours
              - paragraph [ref=e159]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Real Kyiv Life" [ref=e161] [cursor=pointer]:
            - generic [ref=e166]:
              - generic [ref=e167]:
                - heading "Real Kyiv Life" [level=2] [ref=e169]
                - generic [ref=e170]: 10:35
              - generic [ref=e171]:
                - paragraph [ref=e172]: Ukraine keeps changing defense ministers. President Volodymyr Zelensky...
                - generic [ref=e173]: "12"
      - main [ref=e175]:
        - generic [ref=e177]:
          - generic [ref=e178]:
            - generic [ref=e179]:
              - button "Profile" [ref=e180] [cursor=pointer]:
                - img "Katie Rogers" [ref=e181]
              - generic [ref=e183]:
                - button "Katie Rogers Last seen 2 minutes ago" [ref=e184] [cursor=pointer]:
                  - generic [ref=e185]: Katie Rogers
                  - generic [ref=e187]: Last seen 2 minutes ago
                - 'tablist "TODO: chat.headerTabs" [ref=e188]':
                  - 'tab "TODO: chat.tabChat" [selected] [ref=e189] [cursor=pointer]': Chat
                  - tab "Gallery" [ref=e190] [cursor=pointer]:
                    - generic [ref=e196]: (11)
            - generic [ref=e197]:
              - button "Voice Call" [ref=e199] [cursor=pointer]
              - button "Video Call" [ref=e204] [cursor=pointer]
              - button "Search" [ref=e209] [cursor=pointer]
              - button "Pinned Messages" [ref=e214] [cursor=pointer]:
                - generic [aria-hidden] [ref=e220]: "3"
              - button "Reactions" [ref=e221] [cursor=pointer]
              - 'button "TODO: chat.moreActions" [ref=e227] [cursor=pointer]'
          - generic [ref=e233]: Today, 24 June
          - generic [ref=e236]:
            - generic [ref=e242]:
              - paragraph [ref=e243]: First message from Katie Rogers
              - paragraph [ref=e244]: You haven't chatted with Katie Rogers before and their encryption key isn't verified. Make sure this is the right person.
              - generic [ref=e245]:
                - button "Got it" [ref=e246] [cursor=pointer]
                - button "Verify contact" [ref=e247] [cursor=pointer]
            - log "Messages" [ref=e248]:
              - generic [ref=e250]:
                - generic [ref=e252]:
                  - generic [ref=e253]: NU
                  - generic [ref=e258] [cursor=pointer]:
                    - generic [ref=e259]:
                      - button "Reply to message" [ref=e260]
                      - button "Forward message" [ref=e264]
                      - button "Message actions" [ref=e267]
                    - generic [ref=e272]:
                      - generic [ref=e273]:
                        - paragraph [ref=e274]:
                          - generic [ref=e275]: Kyiv Independent Digest - summer series https://kyivindependent.com
                        - list "Link previews" [ref=e276]:
                          - generic [ref=e278]:
                            - generic [ref=e279]: kyivindependent.com
                            - heading "https://kyivindependent.com" [level=4] [ref=e285]
                            - generic [ref=e286]: https://kyivindependent.com
                      - generic [ref=e287]:
                        - generic [ref=e288]:
                          - button "Reply" [ref=e289]
                          - button "Edit" [ref=e294]
                        - generic [ref=e299]:
                          - generic [ref=e300]: 3 days ago
                          - generic "Sent" [ref=e301]
                - generic [ref=e306]:
                  - generic [ref=e307]: KR
                  - generic [ref=e312] [cursor=pointer]:
                    - generic [ref=e313]:
                      - button "Reply to message" [ref=e314]
                      - button "Forward message" [ref=e318]
                      - button "Message actions" [ref=e321]
                    - generic [ref=e326]:
                      - generic [ref=e328]:
                        - 'button "TODO: a11y.playVoice" [ref=e329]'
                        - generic [ref=e333]:
                          - generic "Click to seek" [ref=e334]:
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
                            - button [ref=e367]
                            - button [ref=e369]
                            - button [ref=e371]
                            - button [ref=e373]
                          - generic [ref=e375]:
                            - generic [ref=e376]: 0:42
                            - generic [ref=e377]: 0:42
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
                        - 'button "TODO: a11y.playVoice" [ref=e412]'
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
                      - generic [ref=e461]:
                        - button "Reply" [ref=e462]
                        - button "Voice Transcription" [ref=e467]
                        - generic [ref=e471]:
                          - generic [ref=e472]: Yesterday at 14:10
                          - generic "Sent" [ref=e473]
          - button "Scroll to 0 new messages" [ref=e477]
          - generic [ref=e481]:
            - button "Send options" [ref=e482] [cursor=pointer]
            - button "Attach" [ref=e486] [cursor=pointer]
            - generic [ref=e489]:
              - textbox "Type a message..." [ref=e490]
              - button "React" [ref=e491] [cursor=pointer]
            - button "Tap to record" [ref=e496] [cursor=pointer]
    - status [ref=e500]
    - alert [ref=e501]
```

# Test source

```ts
  3   | /**
  4   |  * Android startup and crash detection E2E tests.
  5   |  * These tests verify the Android app launches correctly and doesn't crash on startup.
  6   |  */
  7   | 
  8   | test.describe('Android App Startup', () => {
  9   |   test.beforeEach(async ({ page }) => {
  10  |     // Set up localStorage for onboarding completion
  11  |     await page.addInitScript(() => {
  12  |       localStorage.setItem(
  13  |         'nova_onboarding_v1',
  14  |         JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
  15  |       );
  16  |       localStorage.setItem('nova_app_theme', 'dark');
  17  |       localStorage.setItem('nova_font_size', 'medium');
  18  |     });
  19  |   });
  20  | 
  21  |   test('app loads without crashing', async ({ page }) => {
  22  |     // Navigate to the app
  23  |     await page.goto('/');
  24  |     
  25  |     // Wait for the app to fully load
  26  |     await page.waitForTimeout(3000);
  27  |     
  28  |     // Check that the main navigation is visible
  29  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  30  |     
  31  |     // Check that we can see the chat list
  32  |     const chatButton = page.getByRole('button', { name: /katie/i }).first();
  33  |     await expect(chatButton).toBeVisible({ timeout: 10000 });
  34  |   });
  35  | 
  36  |   test('deep link handling works on startup', async ({ page }) => {
  37  |     // Set a deep link hash before navigation
  38  |     await page.goto('/#nova://chat/katie');
  39  |     await page.waitForTimeout(3000);
  40  |     
  41  |     // App should handle the deep link and navigate to chat
  42  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  43  |   });
  44  | 
  45  |   test('channel deep link works', async ({ page }) => {
  46  |     await page.goto('/#nova://channel/kyiv-channel');
  47  |     await page.waitForTimeout(3000);
  48  |     
  49  |     // Channel screen should be visible
  50  |     await expect(page.getByText('Kyiv')).toBeVisible({ timeout: 10000 });
  51  |   });
  52  | 
  53  |   test('profile deep link works', async ({ page }) => {
  54  |     await page.goto('/#nova://profile/katie');
  55  |     await page.waitForTimeout(3000);
  56  |     
  57  |     // Profile screen should be visible
  58  |     await expect(page.getByText('Katie Rogers')).toBeVisible({ timeout: 10000 });
  59  |   });
  60  | 
  61  |   test('app handles invite deep link with confirmation', async ({ page }) => {
  62  |     await page.goto('/#nova://chat/thailand?invite=abcdef123456');
  63  |     await page.waitForTimeout(3000);
  64  |     
  65  |     // Join group dialog should appear
  66  |     const dialog = await page.getByTestId('join-group-dialog');
  67  |     await expect(dialog).toBeVisible({ timeout: 5000 });
  68  |     await expect(dialog).toContainText('Thailand Trip');
  69  |   });
  70  | });
  71  | 
  72  | test.describe('Android App Crash Detection', () => {
  73  |   test.beforeEach(async ({ page }) => {
  74  |     await page.addInitScript(() => {
  75  |       localStorage.setItem(
  76  |         'nova_onboarding_v1',
  77  |         JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
  78  |       );
  79  |     });
  80  |   });
  81  | 
  82  |   test('no console errors on startup', async ({ page }) => {
  83  |     const errors: string[] = [];
  84  |     page.on('console', (msg) => {
  85  |       if (msg.type() === 'error') {
  86  |         errors.push(msg.text());
  87  |       }
  88  |     });
  89  |     
  90  |     await page.goto('/');
  91  |     await page.waitForTimeout(3000);
  92  |     
  93  |     // Filter out known benign errors
  94  |     const criticalErrors = errors.filter(
  95  |       (error) => 
  96  |         !error.includes('favicon') &&
  97  |         !error.includes('manifest') &&
  98  |         !error.includes('webSocket') &&
  99  |         !error.includes('DevTools') &&
  100 |         !error.includes('Source map')
  101 |     );
  102 |     
> 103 |     expect(criticalErrors).toHaveLength(0);
      |                            ^ Error: expect(received).toHaveLength(expected)
  104 |   });
  105 | 
  106 |   test('no unhandled promise rejections', async ({ page }) => {
  107 |     const rejections: string[] = [];
  108 |     page.on('pageerror', (error) => {
  109 |       rejections.push(error.message);
  110 |     });
  111 |     
  112 |     await page.goto('/');
  113 |     await page.waitForTimeout(3000);
  114 |     
  115 |     expect(rejections).toHaveLength(0);
  116 |   });
  117 | 
  118 |   test('app recovers from offline state', async ({ page }) => {
  119 |     await page.goto('/');
  120 |     await page.waitForTimeout(3000);
  121 |     
  122 |     // Wait for app to be ready
  123 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  124 |     
  125 |     // Simulate offline
  126 |     await page.context().setOffline(true);
  127 |     await page.waitForTimeout(1000);
  128 |     
  129 |     // Simulate online
  130 |     await page.context().setOffline(false);
  131 |     await page.waitForTimeout(2000);
  132 |     
  133 |     // App should still be functional
  134 |     const chatButton = page.getByRole('button', { name: /katie/i }).first();
  135 |     await expect(chatButton).toBeVisible({ timeout: 5000 });
  136 |   });
  137 | });
  138 | 
  139 | test.describe('Android Permissions', () => {
  140 |   test.beforeEach(async ({ page }) => {
  141 |     await page.addInitScript(() => {
  142 |       localStorage.setItem(
  143 |         'nova_onboarding_v1',
  144 |         JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
  145 |       );
  146 |     });
  147 |   });
  148 | 
  149 |   test('camera permission request works', async ({ page }) => {
  150 |     await page.goto('/');
  151 |     await page.waitForTimeout(3000);
  152 |     
  153 |     // Open chat to access call features
  154 |     const chatButton = page.getByRole('button', { name: /katie/i }).first();
  155 |     await chatButton.click();
  156 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  157 |     await page.waitForTimeout(2000);
  158 |     
  159 |     // Check for video call button
  160 |     const videoButton = page.getByRole('button', { name: /video/i }).first();
  161 |     if (await videoButton.isVisible({ timeout: 3000 })) {
  162 |       // Clicking should trigger permission request
  163 |       // In headless mode, we just verify the button exists
  164 |       await expect(videoButton).toBeVisible();
  165 |     }
  166 |   });
  167 | 
  168 |   test('microphone permission request works', async ({ page }) => {
  169 |     await page.goto('/');
  170 |     await page.waitForTimeout(3000);
  171 |     
  172 |     const chatButton = page.getByRole('button', { name: /katie/i }).first();
  173 |     await chatButton.click();
  174 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  175 |     await page.waitForTimeout(2000);
  176 |     
  177 |     // Check for voice call button
  178 |     const voiceButton = page.getByRole('button', { name: /voice|call/i }).first();
  179 |     if (await voiceButton.isVisible({ timeout: 3000 })) {
  180 |       await expect(voiceButton).toBeVisible();
  181 |     }
  182 |   });
  183 | });
  184 | 
  185 | test.describe('Android App Lifecycle', () => {
  186 |   test.beforeEach(async ({ page }) => {
  187 |     await page.addInitScript(() => {
  188 |       localStorage.setItem(
  189 |         'nova_onboarding_v1',
  190 |         JSON.stringify({ version: 1, completedAt: new Date().toISOString(), path: 'create' })
  191 |       );
  192 |     });
  193 |   });
  194 | 
  195 |   test('app persists state across navigation', async ({ page }) => {
  196 |     await page.goto('/');
  197 |     await page.waitForTimeout(3000);
  198 |     
  199 |     // Open chat
  200 |     const chatButton = page.getByRole('button', { name: /katie/i }).first();
  201 |     await chatButton.click();
  202 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  203 |     await page.waitForTimeout(2000);
```