# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: android-deep-links.spec.ts >> Android Deep Links >> handles invite link with confirmation dialog
- Location: e2e\android-deep-links.spec.ts:57:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: /chat\.joinAccept/i })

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
            - generic [ref=e139]:
              - generic [ref=e140]: ST
              - 'generic "TODO: chats.online" [ref=e141]'
            - generic [ref=e142]:
              - generic [ref=e143]:
                - heading "Stacy Roberts" [level=2] [ref=e145]
                - generic [ref=e146]: 40 mins
              - paragraph [ref=e148]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Daniel Bowey" [ref=e150] [cursor=pointer]:
            - generic [ref=e151]: DA
            - generic [ref=e154]:
              - generic [ref=e155]:
                - heading "Daniel Bowey" [level=2] [ref=e157]
                - generic [ref=e158]: 2 hours
              - paragraph [ref=e160]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Real Kyiv Life" [ref=e162] [cursor=pointer]:
            - generic [ref=e167]:
              - generic [ref=e168]:
                - heading "Real Kyiv Life" [level=2] [ref=e170]
                - generic [ref=e171]: 10:35
              - generic [ref=e172]:
                - paragraph [ref=e173]: Ukraine keeps changing defense ministers. President Volodymyr Zelensky...
                - generic [ref=e174]: "12"
      - main [ref=e176]:
        - generic [ref=e178]:
          - generic [ref=e179]:
            - generic [ref=e180]:
              - button "Profile" [ref=e181] [cursor=pointer]:
                - img "Katie Rogers" [ref=e182]
              - generic [ref=e184]:
                - button "Katie Rogers Last seen 2 minutes ago" [ref=e185] [cursor=pointer]:
                  - generic [ref=e186]: Katie Rogers
                  - generic [ref=e188]: Last seen 2 minutes ago
                - 'tablist "TODO: chat.headerTabs" [ref=e189]':
                  - 'tab "TODO: chat.tabChat" [selected] [ref=e190] [cursor=pointer]': Chat
                  - tab "Gallery" [ref=e191] [cursor=pointer]:
                    - generic [ref=e197]: (11)
            - generic [ref=e198]:
              - button "Voice Call" [ref=e200] [cursor=pointer]
              - button "Video Call" [ref=e205] [cursor=pointer]
              - button "Search" [ref=e210] [cursor=pointer]
              - button "Pinned Messages" [ref=e215] [cursor=pointer]:
                - generic [aria-hidden] [ref=e221]: "3"
              - button "Reactions" [ref=e222] [cursor=pointer]
              - 'button "TODO: chat.moreActions" [ref=e228] [cursor=pointer]'
          - generic [ref=e234]: Today, 24 June
          - generic [ref=e237]:
            - generic [ref=e243]:
              - paragraph [ref=e244]: First message from Katie Rogers
              - paragraph [ref=e245]: You haven't chatted with Katie Rogers before and their encryption key isn't verified. Make sure this is the right person.
              - generic [ref=e246]:
                - button "Got it" [ref=e247] [cursor=pointer]
                - button "Verify contact" [ref=e248] [cursor=pointer]
            - log "Messages" [ref=e249]:
              - generic [ref=e251]:
                - generic [ref=e253]:
                  - generic [ref=e254]: NU
                  - generic [ref=e259] [cursor=pointer]:
                    - generic [ref=e260]:
                      - button "Reply to message" [ref=e261]
                      - button "Forward message" [ref=e265]
                      - button "Message actions" [ref=e268]
                    - generic [ref=e273]:
                      - generic [ref=e274]:
                        - paragraph [ref=e275]:
                          - generic [ref=e276]: Kyiv Independent Digest - summer series https://kyivindependent.com
                        - list "Link previews" [ref=e277]:
                          - generic [ref=e279]:
                            - generic [ref=e280]: kyivindependent.com
                            - heading "https://kyivindependent.com" [level=4] [ref=e286]
                            - generic [ref=e287]: https://kyivindependent.com
                      - generic [ref=e288]:
                        - generic [ref=e289]:
                          - button "Reply" [ref=e290]
                          - button "Edit" [ref=e295]
                        - generic [ref=e300]:
                          - generic [ref=e301]: 3 days ago
                          - generic "Sent" [ref=e302]
                - generic [ref=e307]:
                  - generic [ref=e308]: KR
                  - generic [ref=e313] [cursor=pointer]:
                    - generic [ref=e314]:
                      - button "Reply to message" [ref=e315]
                      - button "Forward message" [ref=e319]
                      - button "Message actions" [ref=e322]
                    - generic [ref=e327]:
                      - generic [ref=e329]:
                        - 'button "TODO: a11y.playVoice" [ref=e330]'
                        - generic [ref=e334]:
                          - generic "Click to seek" [ref=e335]:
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
                            - button [ref=e374]
                          - generic [ref=e376]:
                            - generic [ref=e377]: 0:42
                            - generic [ref=e378]: 0:42
                      - generic [ref=e379]:
                        - generic [ref=e380]:
                          - button "Reply" [ref=e381]
                          - button "Add reaction" [ref=e386]
                        - generic [ref=e389]: Today at 18:20
                - generic [ref=e391]:
                  - generic [ref=e392]: NU
                  - generic [ref=e397] [cursor=pointer]:
                    - generic [ref=e398]:
                      - button "Reply to message" [ref=e399]
                      - button "Forward message" [ref=e403]
                      - button "Message actions" [ref=e406]
                    - generic [ref=e411]:
                      - generic [ref=e412]:
                        - 'button "TODO: a11y.playVoice" [ref=e413]'
                        - generic [ref=e417]:
                          - generic "Click to seek" [ref=e418]:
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
                            - button [ref=e451]
                            - button [ref=e453]
                            - button [ref=e455]
                            - button [ref=e457]
                          - generic [ref=e459]:
                            - generic [ref=e460]: 1:15
                            - generic [ref=e461]: 1:15
                      - generic [ref=e462]:
                        - button "Reply" [ref=e463]
                        - button "Voice Transcription" [ref=e468]
                        - generic [ref=e472]:
                          - generic [ref=e473]: Yesterday at 14:10
                          - generic "Sent" [ref=e474]
          - button "Scroll to 0 new messages" [ref=e478]
          - generic [ref=e482]:
            - button "Send options" [ref=e483] [cursor=pointer]
            - button "Attach" [ref=e487] [cursor=pointer]
            - generic [ref=e490]:
              - textbox "Type a message..." [ref=e491]
              - button "React" [ref=e492] [cursor=pointer]
            - button "Tap to record" [ref=e497] [cursor=pointer]
      - dialog "Join group" [ref=e502]:
        - generic [ref=e510]:
          - heading "Thailand Trip" [level=3] [ref=e511]
          - text: Join group
        - paragraph [ref=e512]: You were invited to Thailand Trip. Join this group on this device?
        - generic [ref=e513]:
          - button "Not now" [active] [ref=e514] [cursor=pointer]
          - button "Join" [ref=e515] [cursor=pointer]
    - status [ref=e516]
    - alert [ref=e517]
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | 
  3   | /**
  4   |  * Android deep link handling tests.
  5   |  * These tests verify that the app correctly handles various deep link formats
  6   |  * including universal links, custom scheme links, and invite links.
  7   |  */
  8   | 
  9   | test.describe('Android Deep Links', () => {
  10  |   test.beforeEach(async ({ page }) => {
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
  21  |   test('handles custom scheme chat link', async ({ page }) => {
  22  |     await page.goto('/#nova://chat/katie');
  23  |     await page.waitForTimeout(2000);
  24  |     
  25  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  26  |     await expect(page.getByText(/katie/i)).toBeVisible({ timeout: 5000 });
  27  |   });
  28  | 
  29  |   test('handles custom scheme channel link', async ({ page }) => {
  30  |     await page.goto('/#nova://channel/kyiv-channel');
  31  |     await page.waitForTimeout(2000);
  32  |     
  33  |     await expect(page.getByText('Kyiv')).toBeVisible({ timeout: 10000 });
  34  |   });
  35  | 
  36  |   test('handles custom scheme profile link', async ({ page }) => {
  37  |     await page.goto('/#nova://profile/katie');
  38  |     await page.waitForTimeout(2000);
  39  |     
  40  |     await expect(page.getByText('Katie Rogers')).toBeVisible({ timeout: 10000 });
  41  |   });
  42  | 
  43  |   test('handles universal link for chat', async ({ page }) => {
  44  |     await page.goto('/#https://nova.app/chat/katie');
  45  |     await page.waitForTimeout(2000);
  46  |     
  47  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  48  |   });
  49  | 
  50  |   test('handles universal link for profile', async ({ page }) => {
  51  |     await page.goto('/#https://nova.app/profile/katie');
  52  |     await page.waitForTimeout(2000);
  53  |     
  54  |     await expect(page.getByText('Katie Rogers')).toBeVisible({ timeout: 10000 });
  55  |   });
  56  | 
  57  |   test('handles invite link with confirmation dialog', async ({ page }) => {
  58  |     await page.goto('/#nova://chat/thailand?invite=abcdef123456');
  59  |     await page.waitForTimeout(2000);
  60  |     
  61  |     const dialog = page.getByTestId('join-group-dialog');
  62  |     await expect(dialog).toBeVisible({ timeout: 5000 });
  63  |     await expect(dialog).toContainText('Thailand Trip');
  64  |     
  65  |     // Accept invite
> 66  |     await page.getByRole('button', { name: /chat\.joinAccept/i }).click();
      |                                                                   ^ Error: locator.click: Test timeout of 30000ms exceeded.
  67  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  68  |   });
  69  | 
  70  |   test('handles invite link decline', async ({ page }) => {
  71  |     await page.goto('/#nova://chat/thailand?invite=abcdef123456');
  72  |     await page.waitForTimeout(2000);
  73  |     
  74  |     const dialog = page.getByTestId('join-group-dialog');
  75  |     await expect(dialog).toBeVisible({ timeout: 5000 });
  76  |     
  77  |     // Decline invite
  78  |     await page.getByRole('button', { name: /chat\.joinDecline/i }).click();
  79  |     await expect(dialog).not.toBeVisible({ timeout: 3000 });
  80  |   });
  81  | 
  82  |   test('handles bot deep link', async ({ page }) => {
  83  |     await page.goto('/#nova://bot/echo_bot');
  84  |     await page.waitForTimeout(2000);
  85  |     
  86  |     // Should open settings with bot install prompt
  87  |     await expect(page.getByTestId('settings-modal')).toBeVisible({ timeout: 10000 });
  88  |   });
  89  | 
  90  |   test('handles site handoff link', async ({ page }) => {
  91  |     await page.goto('/#nova://site-handoff/test-token');
  92  |     await page.waitForTimeout(2000);
  93  |     
  94  |     // Should navigate to sites screen
  95  |     await expect(page.getByText(/site|handoff/i)).toBeVisible({ timeout: 10000 });
  96  |   });
  97  | 
  98  |   test('handles referral link', async ({ page }) => {
  99  |     await page.goto('/#nova://referral/REF123');
  100 |     await page.waitForTimeout(1000);
  101 |     
  102 |     // Should store referral code in localStorage
  103 |     const referrerCode = await page.evaluate(() => localStorage.getItem('nova_referrer_code'));
  104 |     expect(referrerCode).toBe('REF123');
  105 |   });
  106 | 
  107 |   test('ignores unknown channel deep link', async ({ page }) => {
  108 |     await page.goto('/#nova://channel/does-not-exist');
  109 |     await page.waitForTimeout(2000);
  110 |     
  111 |     // Should not navigate to channel screen
  112 |     await expect(page.getByTestId('channel-screen')).not.toBeVisible({ timeout: 3000 });
  113 |   });
  114 | 
  115 |   test('handles contact invite link', async ({ page }) => {
  116 |     await page.goto('/#nova://contact-invite/abc123');
  117 |     await page.waitForTimeout(2000);
  118 |     
  119 |     // Should navigate to anonymous/contact screen
  120 |     await expect(page.getByTestId('anonymous-screen')).toBeVisible({ timeout: 10000 });
  121 |   });
  122 | 
  123 |   test('deep link survives page reload', async ({ page }) => {
  124 |     await page.goto('/#nova://chat/katie');
  125 |     await page.waitForTimeout(2000);
  126 |     
  127 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  128 |     
  129 |     // Reload page
  130 |     await page.reload();
  131 |     await page.waitForTimeout(2000);
  132 |     
  133 |     // Should still be on chat screen
  134 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  135 |   });
  136 | 
  137 |   test('multiple deep links in sequence', async ({ page }) => {
  138 |     // First deep link
  139 |     await page.goto('/#nova://chat/katie');
  140 |     await page.waitForTimeout(1000);
  141 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  142 |     
  143 |     // Second deep link via hash change
  144 |     await page.evaluate(() => {
  145 |       window.location.hash = '#nova://channel/kyiv-channel';
  146 |       window.dispatchEvent(new HashChangeEvent('hashchange'));
  147 |     });
  148 |     await page.waitForTimeout(1000);
  149 |     
  150 |     await expect(page.getByText('Kyiv')).toBeVisible({ timeout: 10000 });
  151 |   });
  152 | });
```