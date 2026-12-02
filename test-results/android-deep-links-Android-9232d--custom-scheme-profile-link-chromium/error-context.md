# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: android-deep-links.spec.ts >> Android Deep Links >> handles custom scheme profile link
- Location: e2e\android-deep-links.spec.ts:36:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Katie Rogers')
Expected: visible
Error: strict mode violation: getByText('Katie Rogers') resolved to 6 elements:
    1) <span class="font-semibold text-[13px] leading-tight text-[var(--nova-text-primary)] tracking-tight group-hover:text-[var(--nova-accent-color,#ff4e18)] transition truncate">Katie Rogers</span> aka locator('header').getByText('Katie Rogers')
    2) <p class="text-sm font-semibold text-[var(--nova-text-primary)]">First message from Katie Rogers</p> aka getByText('First message from Katie')
    3) <p class="text-[12px] text-[var(--nova-text-secondary)] mt-0.5">You haven't chatted with Katie Rogers before and …</p> aka getByText('You haven\'t chatted with')
    4) <span>It's Katie Rogers, hope you do remember me. A cou…</span> aka getByText('It\'s Katie Rogers, hope you')
    5) <span>Katie Rogers</span> aka getByTestId('bubble-m7').getByText('Katie Rogers')
    6) <h1 class="nova-display-md tracking-tight">Katie Rogers</h1> aka getByRole('heading', { name: 'Katie Rogers' })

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
      - main [ref=e38]:
        - generic [ref=e40]:
          - generic [ref=e41]:
            - button "Back" [ref=e42] [cursor=pointer]
            - generic [ref=e46]:
              - button "Edit contact" [ref=e47] [cursor=pointer]
              - button "Share" [ref=e52] [cursor=pointer]
          - generic [ref=e56]:
            - 'button "TODO: profile.viewAvatar" [ref=e59]':
              - img "Katie Rogers" [ref=e60]
            - heading "Katie Rogers" [level=1] [ref=e62]
            - paragraph [ref=e63]: Last seen 2 minutes ago
            - generic [ref=e64]:
              - button "Message" [ref=e65] [cursor=pointer]
              - button "Audio" [ref=e70] [cursor=pointer]
              - button "Video" [ref=e75] [cursor=pointer]
              - button "More" [ref=e81] [cursor=pointer]
          - generic [ref=e89]:
            - generic [ref=e91]:
              - generic [ref=e92]:
                - generic [ref=e93]: "@"
                - generic [ref=e94]:
                  - paragraph [ref=e95]: Nickname
                  - paragraph [ref=e96]: "@Katie_Rogers"
              - generic [ref=e97]:
                - button "Edit" [ref=e98] [cursor=pointer]
                - button "Contact" [ref=e103] [cursor=pointer]
            - generic [ref=e108]:
              - generic [ref=e109]:
                - generic [ref=e110]: "@"
                - generic [ref=e111]:
                  - paragraph [ref=e112]: Handle
                  - paragraph [ref=e113]: nova://katie_rogers
              - button "Copy" [ref=e114] [cursor=pointer]
            - generic [ref=e119]:
              - generic [ref=e124]:
                - paragraph [ref=e125]: Additional phone
                - paragraph [ref=e126]: ●●●●●●●●●●●●●●●●●
              - button "Edit" [ref=e128] [cursor=pointer]
          - generic [ref=e135]:
            - button "Media 256" [pressed] [ref=e136] [cursor=pointer]:
              - text: Media
              - generic [ref=e137]: "256"
            - button "Files 5" [ref=e138] [cursor=pointer]:
              - text: Files
              - generic [ref=e139]: "5"
            - button "Links 18" [ref=e140] [cursor=pointer]:
              - text: Links
              - generic [ref=e141]: "18"
            - button "Voice 42" [ref=e142] [cursor=pointer]:
              - text: Voice
              - generic [ref=e143]: "42"
          - generic [ref=e145]:
            - generic [ref=e146]:
              - generic [ref=e147]:
                - button "All (14)" [ref=e148] [cursor=pointer]
                - button "Photos (9)" [ref=e149] [cursor=pointer]
                - button "Videos (5)" [ref=e150] [cursor=pointer]
              - generic [ref=e153]: From chat history
            - generic [ref=e154]:
              - generic [ref=e155]:
                - heading "June 2024" [level=3] [ref=e156]
                - generic [ref=e157]: 6 items
              - generic [ref=e158]:
                - button "Friends reunion in the park" [ref=e159] [cursor=pointer]:
                  - generic: June 24
                - button "Summer fashion portrait" [ref=e160] [cursor=pointer]:
                  - generic: June 24
                - button "Live jazz session at Harry's bar" [ref=e161] [cursor=pointer]:
                  - generic [ref=e166]: 1:18
                - button "Hangout at the lake pier with John & Rebecca" [ref=e170] [cursor=pointer]:
                  - generic: June 20
                - button "Kyiv electronic music stage" [ref=e171] [cursor=pointer]:
                  - generic [ref=e176]: 0:42
                - button "Neon art exhibition opening" [ref=e180] [cursor=pointer]:
                  - generic: June 12
            - generic [ref=e181]:
              - generic [ref=e182]:
                - heading "May 2024" [level=3] [ref=e183]
                - generic [ref=e184]: 4 items
              - generic [ref=e185]:
                - button "Sunset over Dnipro hills" [ref=e186] [cursor=pointer]:
                  - generic: May 30
                - button "Dnipro speedboat waves" [ref=e187] [cursor=pointer]:
                  - generic [ref=e192]: 0:24
                - button "Podil street architecture and cafe terrace" [ref=e196] [cursor=pointer]:
                  - generic: May 18
                - button "Carpathian mountain road trip timelapse" [ref=e197] [cursor=pointer]:
                  - generic [ref=e202]: 2:04
            - generic [ref=e206]:
              - generic [ref=e207]:
                - heading "April 2024" [level=3] [ref=e208]
                - generic [ref=e209]: 2 items
              - generic [ref=e210]:
                - button "Katie coffee break portrait" [ref=e211] [cursor=pointer]:
                  - generic: April 28
                - button "Rebecca surprise birthday toast" [ref=e212] [cursor=pointer]:
                  - generic [ref=e217]: 0:36
            - generic [ref=e221]:
              - generic [ref=e222]:
                - heading "19:34" [level=3] [ref=e223]
                - generic [ref=e224]: 2 items
              - generic [ref=e225]:
                - button "Remember those days when we all did hang out together?" [ref=e226] [cursor=pointer]:
                  - generic: 19:34
                - button "Remember those days when we all did hang out together?" [ref=e227] [cursor=pointer]:
                  - generic: 19:34
    - status [ref=e228]
    - alert [ref=e229]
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
> 40  |     await expect(page.getByText('Katie Rogers')).toBeVisible({ timeout: 10000 });
      |                                                  ^ Error: expect(locator).toBeVisible() failed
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
```