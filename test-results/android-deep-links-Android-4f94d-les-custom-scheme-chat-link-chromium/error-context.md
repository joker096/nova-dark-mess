# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: android-deep-links.spec.ts >> Android Deep Links >> handles custom scheme chat link
- Location: e2e\android-deep-links.spec.ts:21:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/katie/i)
Expected: visible
Error: strict mode violation: getByText(/katie/i) resolved to 11 elements:
    1) <h2 class="nova-title-md truncate tracking-tight group-hover:text-[var(--nova-accent-color)] transition-colors">Katie Rogers</h2> aka getByRole('button', { name: 'Chat with Katie Rogers' })
    2) <span class="font-semibold text-[13px] leading-tight text-[var(--nova-text-primary)] tracking-tight group-hover:text-[var(--nova-accent-color,#ff4e18)] transition truncate">Katie Rogers</span> aka getByRole('button', { name: 'Katie Rogers Last seen 2' })
    3) <p class="text-sm font-semibold text-[var(--nova-text-primary)]">First message from Katie Rogers</p> aka locator('#main-content').getByText('First message from Katie')
    4) <p class="text-[12px] text-[var(--nova-text-secondary)] mt-0.5">You haven't chatted with Katie Rogers before and …</p> aka locator('#main-content').getByText('You haven\'t chatted with')
    5) <h2 class="nova-title-md truncate tracking-tight group-hover:text-[var(--nova-accent-color)] transition-colors">Katie Rogers</h2> aka getByText('Katie Rogers').nth(4)
    6) <span class="font-semibold text-[13px] leading-tight text-[var(--nova-text-primary)] tracking-tight group-hover:text-[var(--nova-accent-color,#ff4e18)] transition truncate">Katie Rogers</span> aka getByText('Katie Rogers').nth(5)
    7) <p class="text-sm font-semibold text-[var(--nova-text-primary)]">First message from Katie Rogers</p> aka getByText('First message from Katie').nth(1)
    8) <p class="text-[12px] text-[var(--nova-text-secondary)] mt-0.5">You haven't chatted with Katie Rogers before and …</p> aka getByText('You haven\'t chatted with').nth(1)
    9) <span>It's Katie Rogers, hope you do remember me. A cou…</span> aka getByText('It\'s Katie Rogers, hope you')
    10) <span>Katie Rogers</span> aka getByTestId('bubble-m7').getByText('Katie Rogers', { exact: true })
    ...

Call log:
  - Expect "toBeVisible" getByText(/katie/i) with timeout 5000ms
  - waiting for getByText(/katie/i)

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
> 26  |     await expect(page.getByText(/katie/i)).toBeVisible({ timeout: 5000 });
      |                                            ^ Error: expect(locator).toBeVisible() failed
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
  66  |     await page.getByRole('button', { name: /chat\.joinAccept/i }).click();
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
```