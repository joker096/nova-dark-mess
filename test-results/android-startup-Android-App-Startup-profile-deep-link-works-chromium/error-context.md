# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: android-startup.spec.ts >> Android App Startup >> profile deep link works
- Location: e2e\android-startup.spec.ts:53:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Katie Rogers')
Expected: visible
Error: strict mode violation: getByText('Katie Rogers') resolved to 7 elements:
    1) <h2 class="nova-title-md truncate tracking-tight group-hover:text-[var(--nova-accent-color)] transition-colors">Katie Rogers</h2> aka getByRole('button', { name: 'Chat with Katie Rogers' })
    2) <span class="font-semibold text-[13px] leading-tight text-[var(--nova-text-primary)] tracking-tight group-hover:text-[var(--nova-accent-color,#ff4e18)] transition truncate">Katie Rogers</span> aka locator('span').filter({ hasText: 'Katie Rogers' })
    3) <p class="text-sm font-semibold text-[var(--nova-text-primary)]">First message from Katie Rogers</p> aka getByText('First message from Katie')
    4) <p class="text-[12px] text-[var(--nova-text-secondary)] mt-0.5">You haven't chatted with Katie Rogers before and …</p> aka getByText('You haven\'t chatted with')
    5) <h1 class="nova-display-md tracking-tight">Katie Rogers</h1> aka locator('#main-content').getByRole('heading', { name: 'Katie Rogers' })
    6) <h2 class="nova-title-md truncate tracking-tight group-hover:text-[var(--nova-accent-color)] transition-colors">Katie Rogers</h2> aka getByText('Katie Rogers').nth(5)
    7) <h1 class="nova-display-md tracking-tight">Katie Rogers</h1> aka getByText('Katie Rogers', { exact: true }).nth(4)

Call log:
  - Expect "toBeVisible" getByText('Katie Rogers') with timeout 10000ms
  - waiting for getByText('Katie Rogers')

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
            - generic [ref=e12]: "16"
          - button "Channels" [ref=e14] [cursor=pointer]
          - button "Folders" [ref=e17] [cursor=pointer]
        - button "Contacts" [ref=e21] [cursor=pointer]
        - generic [ref=e27]:
          - button "Settings" [ref=e28] [cursor=pointer]
          - button "Nova user (Online)" [ref=e32] [cursor=pointer]:
            - generic [ref=e33]: "NO"
      - generic [ref=e36]:
        - generic [ref=e37]:
          - heading "@nova_user" [level=1] [ref=e38]
          - generic [ref=e39]:
            - button "New Chat" [ref=e40] [cursor=pointer]
            - button "Menu" [ref=e46] [cursor=pointer]
        - generic:
          - generic:
            - textbox "Search chats..."
            - generic: ⌘K
        - generic [ref=e53]:
          - button "Add Story" [ref=e54] [cursor=pointer]
          - button "Story from Melinda" [ref=e58] [cursor=pointer]:
            - generic [ref=e61]: "4"
            - generic [ref=e62]: Melinda
          - button "Story from Sergey" [ref=e65] [cursor=pointer]:
            - generic [ref=e68]: "3"
            - generic [ref=e69]: Sergey
          - button "Story from Veronika" [ref=e72] [cursor=pointer]:
            - generic [ref=e75]: "5"
            - generic [ref=e76]: Veronika
          - button "Story from Miles" [ref=e79] [cursor=pointer]:
            - generic [ref=e82]: "8"
            - generic [ref=e83]: Miles
        - generic [ref=e86]:
          - button "Chat with Katie Rogers" [ref=e88] [cursor=pointer]:
            - generic [ref=e89]: KA
            - generic [ref=e92]:
              - generic [ref=e93]:
                - heading "Katie Rogers" [level=2] [ref=e95]
                - generic [ref=e96]: 17 mins
              - paragraph [ref=e98]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Thailand Trip" [ref=e107] [cursor=pointer]:
            - generic [ref=e113]:
              - generic [ref=e114]:
                - heading "Thailand Trip" [level=2] [ref=e116]
                - generic [ref=e117]: 24 mins
              - paragraph [ref=e119]: Any chance to fo that tomorrow? We going hard, haha
          - button "Chat with Kurt Williamson" [ref=e121] [cursor=pointer]:
            - generic [ref=e123]:
              - generic [ref=e124]: KU
              - 'generic "TODO: chats.online" [ref=e125]'
            - generic [ref=e126]:
              - generic [ref=e127]:
                - heading "Kurt Williamson" [level=2] [ref=e129]
                - generic [ref=e130]: 38 mins
              - generic [ref=e131]:
                - paragraph [ref=e132]: "Charlotte : Are they still open at sunday? We can give them a visit."
                - generic [ref=e133]: "3"
          - button "Chat with Stacy Roberts" [ref=e136] [cursor=pointer]:
            - generic [ref=e137]: ST
            - generic [ref=e140]:
              - generic [ref=e141]:
                - heading "Stacy Roberts" [level=2] [ref=e143]
                - generic [ref=e144]: 40 mins
              - paragraph [ref=e146]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Daniel Bowey" [ref=e148] [cursor=pointer]:
            - generic [ref=e150]:
              - generic [ref=e151]: DA
              - 'generic "TODO: chats.online" [ref=e152]'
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
            - button "Back" [ref=e179] [cursor=pointer]
            - generic [ref=e183]:
              - button "Edit contact" [ref=e184] [cursor=pointer]
              - button "Share" [ref=e189] [cursor=pointer]
          - generic [ref=e193]:
            - 'button "TODO: profile.viewAvatar" [ref=e196]':
              - img "Katie Rogers" [ref=e197]
            - heading "Katie Rogers" [level=1] [ref=e199]
            - paragraph [ref=e200]: Last seen 2 minutes ago
            - generic [ref=e201]:
              - button "Message" [ref=e202] [cursor=pointer]
              - button "Audio" [ref=e207] [cursor=pointer]
              - button "Video" [ref=e212] [cursor=pointer]
              - button "More" [ref=e218] [cursor=pointer]
          - generic [ref=e226]:
            - generic [ref=e228]:
              - generic [ref=e229]:
                - generic [ref=e230]: "@"
                - generic [ref=e231]:
                  - paragraph [ref=e232]: Nickname
                  - paragraph [ref=e233]: "@Katie_Rogers"
              - generic [ref=e234]:
                - button "Edit" [ref=e235] [cursor=pointer]
                - button "Contact" [ref=e240] [cursor=pointer]
            - generic [ref=e245]:
              - generic [ref=e246]:
                - generic [ref=e247]: "@"
                - generic [ref=e248]:
                  - paragraph [ref=e249]: Handle
                  - paragraph [ref=e250]: nova://katie_rogers
              - button "Copy" [ref=e251] [cursor=pointer]
            - generic [ref=e256]:
              - generic [ref=e261]:
                - paragraph [ref=e262]: Additional phone
                - paragraph [ref=e263]: ●●●●●●●●●●●●●●●●●
              - button "Edit" [ref=e265] [cursor=pointer]
          - generic [ref=e272]:
            - button "Media 256" [pressed] [ref=e273] [cursor=pointer]:
              - text: Media
              - generic [ref=e274]: "256"
            - button "Files 5" [ref=e275] [cursor=pointer]:
              - text: Files
              - generic [ref=e276]: "5"
            - button "Links 18" [ref=e277] [cursor=pointer]:
              - text: Links
              - generic [ref=e278]: "18"
            - button "Voice 42" [ref=e279] [cursor=pointer]:
              - text: Voice
              - generic [ref=e280]: "42"
          - generic [ref=e282]:
            - generic [ref=e283]:
              - generic [ref=e284]:
                - button "All (14)" [ref=e285] [cursor=pointer]
                - button "Photos (9)" [ref=e286] [cursor=pointer]
                - button "Videos (5)" [ref=e287] [cursor=pointer]
              - generic [ref=e290]: From chat history
            - generic [ref=e291]:
              - generic [ref=e292]:
                - heading "June 2024" [level=3] [ref=e293]
                - generic [ref=e294]: 6 items
              - generic [ref=e295]:
                - button "Friends reunion in the park" [ref=e296] [cursor=pointer]:
                  - generic: June 24
                - button "Summer fashion portrait" [ref=e297] [cursor=pointer]:
                  - generic: June 24
                - button "Live jazz session at Harry's bar" [ref=e298] [cursor=pointer]:
                  - generic [ref=e303]: 1:18
                - button "Hangout at the lake pier with John & Rebecca" [ref=e307] [cursor=pointer]:
                  - generic: June 20
                - button "Kyiv electronic music stage" [ref=e308] [cursor=pointer]:
                  - generic [ref=e313]: 0:42
                - button "Neon art exhibition opening" [ref=e317] [cursor=pointer]:
                  - generic: June 12
            - generic [ref=e318]:
              - generic [ref=e319]:
                - heading "May 2024" [level=3] [ref=e320]
                - generic [ref=e321]: 4 items
              - generic [ref=e322]:
                - button "Sunset over Dnipro hills" [ref=e323] [cursor=pointer]:
                  - generic: May 30
                - button "Dnipro speedboat waves" [ref=e324] [cursor=pointer]:
                  - generic [ref=e329]: 0:24
                - button "Podil street architecture and cafe terrace" [ref=e333] [cursor=pointer]:
                  - generic: May 18
                - button "Carpathian mountain road trip timelapse" [ref=e334] [cursor=pointer]:
                  - generic [ref=e339]: 2:04
            - generic [ref=e343]:
              - generic [ref=e344]:
                - heading "April 2024" [level=3] [ref=e345]
                - generic [ref=e346]: 2 items
              - generic [ref=e347]:
                - button "Katie coffee break portrait" [ref=e348] [cursor=pointer]:
                  - generic: April 28
                - button "Rebecca surprise birthday toast" [ref=e349] [cursor=pointer]:
                  - generic [ref=e354]: 0:36
            - generic [ref=e358]:
              - generic [ref=e359]:
                - heading "19:34" [level=3] [ref=e360]
                - generic [ref=e361]: 2 items
              - generic [ref=e362]:
                - button "Remember those days when we all did hang out together?" [ref=e363] [cursor=pointer]:
                  - generic: 19:34
                - button "Remember those days when we all did hang out together?" [ref=e364] [cursor=pointer]:
                  - generic: 19:34
    - status [ref=e365]
    - alert [ref=e366]
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | 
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
> 58  |     await expect(page.getByText('Katie Rogers')).toBeVisible({ timeout: 10000 });
      |                                                  ^ Error: expect(locator).toBeVisible() failed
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
  103 |     expect(criticalErrors).toHaveLength(0);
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
```