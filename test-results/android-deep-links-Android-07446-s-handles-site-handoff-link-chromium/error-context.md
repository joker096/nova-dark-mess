# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: android-deep-links.spec.ts >> Android Deep Links >> handles site handoff link
- Location: e2e\android-deep-links.spec.ts:90:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/site|handoff/i)
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText(/site|handoff/i) with timeout 10000ms
  - waiting for getByText(/site|handoff/i)

```

```yaml
- link "Skip to main content":
  - /url: "#main-content"
- link "Skip to main content":
  - /url: "#main-content"
- 'navigation "TODO: common.mainNavigation"':
  - button "Chats":
    - img
    - text: "16"
  - button "Channels":
    - img
  - button "Folders":
    - img
  - button "Contacts":
    - img
  - button "Settings":
    - img
  - button "Nova user (Online)": "NO"
- heading "@nova_user" [level=1]
- button "New Chat":
  - img
- button "Menu":
  - img
- img
- textbox "Search chats..."
- text: ⌘K
- button "Add Story":
  - img
  - text: Add Story
- button "Story from Melinda": 4 Melinda
- button "Story from Sergey": 3 Sergey
- button "Story from Veronika": 5 Veronika
- button "Story from Miles": 8 Miles
- button "Chat with Katie Rogers":
  - text: KA
  - heading "Katie Rogers" [level=2]
  - text: 17 mins
  - paragraph: "Charlotte : Are they still open at sunday? We can give them a visit."
- button "Chat with Thailand Trip":
  - heading "Thailand Trip" [level=2]
  - text: 24 mins
  - paragraph: Any chance to fo that tomorrow? We going hard, haha
- button "Chat with Kurt Williamson":
  - text: KU
  - heading "Kurt Williamson" [level=2]
  - text: 38 mins
  - paragraph: "Charlotte : Are they still open at sunday? We can give them a visit."
  - text: "3"
- button "Chat with Stacy Roberts":
  - text: ST
  - heading "Stacy Roberts" [level=2]
  - text: 40 mins
  - paragraph: "Charlotte : Are they still open at sunday? We can give them a visit."
- button "Chat with Daniel Bowey":
  - text: DA
  - heading "Daniel Bowey" [level=2]
  - text: 2 hours
  - paragraph: "Charlotte : Are they still open at sunday? We can give them a visit."
- button "Chat with Real Kyiv Life":
  - img
  - heading "Real Kyiv Life" [level=2]
  - text: 10:35
  - paragraph: Ukraine keeps changing defense ministers. President Volodymyr Zelensky...
  - text: "12"
- main:
  - button "Profile":
    - img "Katie Rogers"
  - button "Katie Rogers Last seen 2 minutes ago"
  - 'tablist "TODO: chat.headerTabs"':
    - 'tab "TODO: chat.tabChat" [selected]': Chat
    - tab "Gallery":
      - img
      - text: Gallery (11)
  - button "Voice Call":
    - img
  - button "Video Call":
    - img
  - button "Search":
    - img
  - button "Pinned Messages":
    - img
  - button "Reactions":
    - img
  - 'button "TODO: chat.moreActions"':
    - img
  - text: Today, 24 June
  - img
  - paragraph: First message from Katie Rogers
  - paragraph: You haven't chatted with Katie Rogers before and their encryption key isn't verified. Make sure this is the right person.
  - button "Got it"
  - button "Verify contact"
  - log "Messages":
    - text: NU
    - button "Reply to message":
      - img
    - button "Forward message":
      - img
    - button "Message actions":
      - img
    - paragraph: Kyiv Independent Digest - summer series https://kyivindependent.com
    - list "Link previews":
      - text: kyivindependent.com
      - img
      - heading "https://kyivindependent.com" [level=4]
      - text: https://kyivindependent.com
    - button "Reply":
      - img
      - text: Reply
    - button "Edit":
      - img
      - text: Edit
    - text: 3 days ago
    - img
    - text: KR
    - button "Reply to message":
      - img
    - button "Forward message":
      - img
    - button "Message actions":
      - img
    - 'button "TODO: a11y.playVoice"':
      - img
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - text: 0:42 0:42
    - button "Reply":
      - img
      - text: Reply
    - button "Add reaction":
      - img
    - text: Today at 18:20 NU
    - button "Reply to message":
      - img
    - button "Forward message":
      - img
    - button "Message actions":
      - img
    - 'button "TODO: a11y.playVoice"':
      - img
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - button
    - text: 1:15 1:15
    - button "Reply":
      - img
      - text: Reply
    - button "Voice Transcription":
      - img
      - text: Voice Transcription
    - text: Yesterday at 14:10
    - img
  - button "Scroll to 0 new messages":
    - img
  - button "Send options":
    - img
  - button "Attach":
    - img
  - textbox "Type a message..."
  - button "React":
    - img
  - button "Tap to record":
    - img
- status
- alert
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
> 95  |     await expect(page.getByText(/site|handoff/i)).toBeVisible({ timeout: 10000 });
      |                                                   ^ Error: expect(locator).toBeVisible() failed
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