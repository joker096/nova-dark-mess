# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: android-deep-links.spec.ts >> Android Deep Links >> multiple deep links in sequence
- Location: e2e\android-deep-links.spec.ts:137:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Kyiv')
Expected: visible
Error: strict mode violation: getByText('Kyiv') resolved to 10 elements:
    1) <h2 class="nova-title-md truncate tracking-tight group-hover:text-[var(--nova-accent-color)] transition-colors">Real Kyiv Life</h2> aka getByRole('button', { name: 'Chat with Real Kyiv Life' })
    2) <h3 class="nova-title-sm truncate text-[var(--nova-text-primary)]">Real Kyiv Life</h3> aka getByRole('button', { name: 'RK Real Kyiv Life Popular' })
    3) <span class="nova-caption truncate text-[var(--nova-text-muted)]">Daily stories, photos and city news from Kyiv.</span> aka getByRole('button', { name: 'RK Real Kyiv Life Popular' })
    4) <span>Kyiv Independent Digest - summer series https://k…</span> aka locator('#main-content').getByText('Kyiv Independent Digest -')
    5) <h2 class="nova-title-md truncate tracking-tight group-hover:text-[var(--nova-accent-color)] transition-colors">Real Kyiv Life</h2> aka getByText('Real Kyiv Life').nth(2)
    6) <p class="text-[10.5px] text-[var(--nova-text-secondary)]/80 truncate mt-0.5">12 Khreshchatyk Street, Kyiv</p> aka getByText('Khreshchatyk Street, Kyiv')
    7) <span>Kyiv Independent Digest - summer series https://k…</span> aka getByText('Kyiv Independent Digest -').nth(1)
    8) <span class="font-medium truncate">kyivindependent.com</span> aka getByText('kyivindependent.com', { exact: true })
    9) <h4 class="font-semibold text-white text-[13px] line-clamp-2 mb-1">https://kyivindependent.com</h4> aka locator('h4').filter({ hasText: 'https://kyivindependent.com' })
    10) <div class="mt-2 text-[10px] text-white/40 font-mono truncate">https://kyivindependent.com</div> aka locator('div').filter({ hasText: /^https:\/\/kyivindependent\.com$/ })

Call log:
  - Expect "toBeVisible" getByText('Kyiv') with timeout 10000ms
  - waiting for getByText('Kyiv')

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
          - button "Folders" [ref=e18] [cursor=pointer]
        - button "Contacts" [ref=e22] [cursor=pointer]
        - generic [ref=e28]:
          - button "Settings" [ref=e29] [cursor=pointer]
          - button "Nova user (Online)" [ref=e33] [cursor=pointer]:
            - generic [ref=e34]: "NO"
            - generic "Premium active" [ref=e35]
      - generic [ref=e39]:
        - generic [ref=e40]:
          - generic [ref=e41]:
            - heading "@nova_user" [level=1] [ref=e42]
            - generic [ref=e43]:
              - button "New Chat" [ref=e44] [cursor=pointer]
              - button "Menu" [ref=e50] [cursor=pointer]
          - generic:
            - generic:
              - textbox "Search chats..."
              - generic: ⌘K
          - generic [ref=e57]:
            - button "Add Story" [ref=e58] [cursor=pointer]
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
                - 'generic "TODO: chats.online" [ref=e143]'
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
        - generic [ref=e179]:
          - generic [ref=e180]:
            - generic [ref=e181]:
              - heading "Channels" [level=3] [ref=e182]
              - generic [ref=e183]: "1"
            - generic [ref=e184]:
              - button "Search channels..." [ref=e185] [cursor=pointer]
              - button "Create channel" [ref=e190] [cursor=pointer]
              - button "Menu" [ref=e193] [cursor=pointer]
          - textbox "Search channels..." [ref=e201]
          - generic [ref=e203]:
            - heading "Recommended" [level=3] [ref=e204]
            - button "RK Real Kyiv Life Popular channels Daily stories, photos and city news from Kyiv. Remove from popular" [ref=e206]:
              - generic [ref=e207]: RK
              - generic [ref=e210]:
                - generic [ref=e211]:
                  - heading "Real Kyiv Life" [level=3] [ref=e212]
                  - img "Popular channels" [ref=e213]
                - text: Daily stories, photos and city news from Kyiv.
              - button "Remove from popular" [ref=e215]
          - button "Create channel" [ref=e220]
      - main [ref=e222]
    - status [ref=e225]
    - alert [ref=e226]
```

# Test source

```ts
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
  141 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  142 |     
  143 |     // Second deep link via hash change
  144 |     await page.evaluate(() => {
  145 |       window.location.hash = '#nova://channel/kyiv-channel';
  146 |       window.dispatchEvent(new HashChangeEvent('hashchange'));
  147 |     });
  148 |     await page.waitForTimeout(1000);
  149 |     
> 150 |     await expect(page.getByText('Kyiv')).toBeVisible({ timeout: 10000 });
      |                                          ^ Error: expect(locator).toBeVisible() failed
  151 |   });
  152 | });
```