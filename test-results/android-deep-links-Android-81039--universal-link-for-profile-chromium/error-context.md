# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: android-deep-links.spec.ts >> Android Deep Links >> handles universal link for profile
- Location: e2e\android-deep-links.spec.ts:50:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Katie Rogers')
Expected: visible
Error: strict mode violation: getByText('Katie Rogers') resolved to 9 elements:
    1) <h2 class="nova-title-md truncate tracking-tight group-hover:text-[var(--nova-accent-color)] transition-colors">Katie Rogers</h2> aka getByRole('button', { name: 'Chat with Katie Rogers' })
    2) <span class="font-semibold text-[13px] leading-tight text-[var(--nova-text-primary)] tracking-tight group-hover:text-[var(--nova-accent-color,#ff4e18)] transition truncate">Katie Rogers</span> aka getByText('Katie Rogers').nth(1)
    3) <p class="text-sm font-semibold text-[var(--nova-text-primary)]">First message from Katie Rogers</p> aka getByText('First message from Katie')
    4) <p class="text-[12px] text-[var(--nova-text-secondary)] mt-0.5">You haven't chatted with Katie Rogers before and …</p> aka getByText('You haven\'t chatted with')
    5) <span>It's Katie Rogers, hope you do remember me. A cou…</span> aka getByText('It\'s Katie Rogers, hope you')
    6) <span>Katie Rogers</span> aka getByTestId('bubble-m7').getByText('Katie Rogers')
    7) <h1 class="nova-display-md tracking-tight">Katie Rogers</h1> aka locator('#main-content').getByRole('heading', { name: 'Katie Rogers' })
    8) <h2 class="nova-title-md truncate tracking-tight group-hover:text-[var(--nova-accent-color)] transition-colors">Katie Rogers</h2> aka getByText('Katie Rogers', { exact: true }).nth(4)
    9) <h1 class="nova-display-md tracking-tight">Katie Rogers</h1> aka getByText('Katie Rogers', { exact: true }).nth(5)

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
            - generic [ref=e122]: KU
            - generic [ref=e125]:
              - generic [ref=e126]:
                - heading "Kurt Williamson" [level=2] [ref=e128]
                - generic [ref=e129]: 38 mins
              - generic [ref=e130]:
                - paragraph [ref=e131]: "Charlotte : Are they still open at sunday? We can give them a visit."
                - generic [ref=e132]: "3"
          - button "Chat with Stacy Roberts" [ref=e135] [cursor=pointer]:
            - generic [ref=e136]: ST
            - generic [ref=e139]:
              - generic [ref=e140]:
                - heading "Stacy Roberts" [level=2] [ref=e142]
                - generic [ref=e143]: 40 mins
              - paragraph [ref=e145]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Daniel Bowey" [ref=e147] [cursor=pointer]:
            - generic [ref=e148]: DA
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
            - button "Back" [ref=e177] [cursor=pointer]
            - generic [ref=e181]:
              - button "Edit contact" [ref=e182] [cursor=pointer]
              - button "Share" [ref=e187] [cursor=pointer]
          - generic [ref=e191]:
            - 'button "TODO: profile.viewAvatar" [ref=e194]':
              - img "Katie Rogers" [ref=e195]
            - heading "Katie Rogers" [level=1] [ref=e197]
            - paragraph [ref=e198]: Last seen 2 minutes ago
            - generic [ref=e199]:
              - button "Message" [ref=e200] [cursor=pointer]
              - button "Audio" [ref=e205] [cursor=pointer]
              - button "Video" [ref=e210] [cursor=pointer]
              - button "More" [ref=e216] [cursor=pointer]
          - generic [ref=e224]:
            - generic [ref=e226]:
              - generic [ref=e227]:
                - generic [ref=e228]: "@"
                - generic [ref=e229]:
                  - paragraph [ref=e230]: Nickname
                  - paragraph [ref=e231]: "@Katie_Rogers"
              - generic [ref=e232]:
                - button "Edit" [ref=e233] [cursor=pointer]
                - button "Contact" [ref=e238] [cursor=pointer]
            - generic [ref=e243]:
              - generic [ref=e244]:
                - generic [ref=e245]: "@"
                - generic [ref=e246]:
                  - paragraph [ref=e247]: Handle
                  - paragraph [ref=e248]: nova://katie_rogers
              - button "Copy" [ref=e249] [cursor=pointer]
            - generic [ref=e254]:
              - generic [ref=e259]:
                - paragraph [ref=e260]: Additional phone
                - paragraph [ref=e261]: ●●●●●●●●●●●●●●●●●
              - button "Edit" [ref=e263] [cursor=pointer]
          - generic [ref=e270]:
            - button "Media 256" [pressed] [ref=e271] [cursor=pointer]:
              - text: Media
              - generic [ref=e272]: "256"
            - button "Files 5" [ref=e273] [cursor=pointer]:
              - text: Files
              - generic [ref=e274]: "5"
            - button "Links 18" [ref=e275] [cursor=pointer]:
              - text: Links
              - generic [ref=e276]: "18"
            - button "Voice 42" [ref=e277] [cursor=pointer]:
              - text: Voice
              - generic [ref=e278]: "42"
          - generic [ref=e280]:
            - generic [ref=e281]:
              - generic [ref=e282]:
                - button "All (14)" [ref=e283] [cursor=pointer]
                - button "Photos (9)" [ref=e284] [cursor=pointer]
                - button "Videos (5)" [ref=e285] [cursor=pointer]
              - generic [ref=e288]: From chat history
            - generic [ref=e289]:
              - generic [ref=e290]:
                - heading "June 2024" [level=3] [ref=e291]
                - generic [ref=e292]: 6 items
              - generic [ref=e293]:
                - button "Friends reunion in the park" [ref=e294] [cursor=pointer]:
                  - generic: June 24
                - button "Summer fashion portrait" [ref=e295] [cursor=pointer]:
                  - generic: June 24
                - button "Live jazz session at Harry's bar" [ref=e296] [cursor=pointer]:
                  - generic [ref=e301]: 1:18
                - button "Hangout at the lake pier with John & Rebecca" [ref=e305] [cursor=pointer]:
                  - generic: June 20
                - button "Kyiv electronic music stage" [ref=e306] [cursor=pointer]:
                  - generic [ref=e311]: 0:42
                - button "Neon art exhibition opening" [ref=e315] [cursor=pointer]:
                  - generic: June 12
            - generic [ref=e316]:
              - generic [ref=e317]:
                - heading "May 2024" [level=3] [ref=e318]
                - generic [ref=e319]: 4 items
              - generic [ref=e320]:
                - button "Sunset over Dnipro hills" [ref=e321] [cursor=pointer]:
                  - generic: May 30
                - button "Dnipro speedboat waves" [ref=e322] [cursor=pointer]:
                  - generic [ref=e327]: 0:24
                - button "Podil street architecture and cafe terrace" [ref=e331] [cursor=pointer]:
                  - generic: May 18
                - button "Carpathian mountain road trip timelapse" [ref=e332] [cursor=pointer]:
                  - generic [ref=e337]: 2:04
            - generic [ref=e341]:
              - generic [ref=e342]:
                - heading "April 2024" [level=3] [ref=e343]
                - generic [ref=e344]: 2 items
              - generic [ref=e345]:
                - button "Katie coffee break portrait" [ref=e346] [cursor=pointer]:
                  - generic: April 28
                - button "Rebecca surprise birthday toast" [ref=e347] [cursor=pointer]:
                  - generic [ref=e352]: 0:36
            - generic [ref=e356]:
              - generic [ref=e357]:
                - heading "19:34" [level=3] [ref=e358]
                - generic [ref=e359]: 2 items
              - generic [ref=e360]:
                - button "Remember those days when we all did hang out together?" [ref=e361] [cursor=pointer]:
                  - generic: 19:34
                - button "Remember those days when we all did hang out together?" [ref=e362] [cursor=pointer]:
                  - generic: 19:34
    - status [ref=e363]
    - alert [ref=e364]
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
> 54  |     await expect(page.getByText('Katie Rogers')).toBeVisible({ timeout: 10000 });
      |                                                  ^ Error: expect(locator).toBeVisible() failed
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