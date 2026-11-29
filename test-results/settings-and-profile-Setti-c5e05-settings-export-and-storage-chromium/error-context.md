# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings-and-profile.spec.ts >> Settings & Profile Workflows >> Data settings: export and storage
- Location: e2e\settings-and-profile.spec.ts:83:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Export Data')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('Export Data') with timeout 5000ms
  - waiting for getByText('Export Data')

```

```yaml
- link "Skip to main content":
  - /url: "#main-content"
- link "Skip to main content":
  - /url: "#main-content"
- complementary:
  - navigation:
    - button "16":
      - img
      - text: "16"
    - button "Channels":
      - img
    - button "Folders":
      - img
  - button "Settings":
    - img
  - button "NO Premium active":
    - text: "NO"
    - img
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
  - tablist "Chat view":
    - tab "Chat" [selected]
    - tab "Gallery":
      - img
      - text: chat.tabGallery (11)
  - button "Voice Call":
    - img
  - button "Video Call":
    - img
  - button "Search":
    - img
  - button "Pinned Messages":
    - img
  - button "chat.moreActions":
    - img
  - text: Today, 24 June
  - img
  - paragraph: security.firstContactTitle
  - paragraph: security.firstContactDesc
  - button "security.gotIt"
  - button "security.verifyContact"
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
    - button "Play voice message":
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
    - button "1x"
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
    - button "Play voice message":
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
    - button "1x"
    - button "Reply":
      - img
      - text: Reply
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
- dialog "Settings":
  - img
  - heading "Settings" [level=2]
  - paragraph: settings.subtitle
  - button "Close"
  - tablist:
    - tab "General Ctrl+1"
    - tab "Notifications Ctrl+2"
    - tab "Privacy Ctrl+3"
    - tab "Data Ctrl+4" [selected]
    - tab "Advanced Ctrl+5"
    - tab "About Ctrl+6"
  - tabpanel "Data Ctrl+4":
    - heading "settings.dataExport" [level=3]
    - button "Export My DataDownload a copy of your profile, settings and stored messages as JSON.":
      - text: Export My DataDownload a copy of your profile, settings and stored messages as JSON.
      - img
    - heading "Storage Breakdown" [level=3]
    - paragraph: "Storage Usage: 16.4 KB"
    - img
    - heading "Messages" [level=3]
    - text: 4.9 KB (30%)
    - img
    - heading "Media" [level=3]
    - text: 6.0 KB (37%)
    - img
    - heading "Database" [level=3]
    - text: 3.3 KB (20%)
    - img
    - heading "Cache" [level=3]
    - text: 1.6 KB (10%)
    - img
    - heading "Other" [level=3]
    - text: 616 B (4%)
    - heading "settings.autoDownload" [level=3]
    - text: Configure when media is automatically downloaded based on network type. Disable to save data or enable for instant media access.
    - img
    - text: Mobile data
    - img
    - text: Photos
    - checkbox "Photos" [checked]
    - text: ≤
    - spinbutton "Max size (MB)": "10"
    - text: MB
    - img
    - text: Videos
    - checkbox "Videos"
    - text: Disabled
    - img
    - text: Files
    - checkbox "Files"
    - text: Disabled
    - img
    - text: Voice messages
    - checkbox "Voice messages" [checked]
    - text: ≤
    - spinbutton "Max size (MB)": "5"
    - text: MB
    - img
    - text: Video messages
    - checkbox "Video messages"
    - text: Disabled
    - img
    - text: Wi-Fi
    - img
    - text: Photos
    - checkbox "Photos" [checked]
    - img
    - text: Videos
    - checkbox "Videos" [checked]
    - text: ≤
    - spinbutton "Max size (MB)": "50"
    - text: MB
    - img
    - text: Files
    - checkbox "Files" [checked]
    - text: ≤
    - spinbutton "Max size (MB)": "100"
    - text: MB
    - img
    - text: Voice messages
    - checkbox "Voice messages" [checked]
    - img
    - text: Video messages
    - checkbox "Video messages" [checked]
    - text: ≤
    - spinbutton "Max size (MB)": "20"
    - text: MB
    - img
    - text: Roaming
    - img
    - text: Photos
    - checkbox "Photos"
    - text: Disabled
    - img
    - text: Videos
    - checkbox "Videos"
    - text: Disabled
    - img
    - text: Files
    - checkbox "Files"
    - text: Disabled
    - img
    - text: Voice messages
    - checkbox "Voice messages"
    - text: Disabled
    - img
    - text: Video messages
    - checkbox "Video messages"
    - text: Disabled
    - heading "Backup & Restore" [level=3]
    - button "settings.backupNowsettings.backupNowDesc":
      - text: settings.backupNowsettings.backupNowDesc
      - img
    - button "settings.restoreBackupsettings.restoreBackupDesc":
      - text: settings.restoreBackupsettings.restoreBackupDesc
      - img
    - heading "settings.googleDrive" [level=3]
    - button "Google Drive SyncSync settings & backups to Google Drive":
      - text: Google Drive SyncSync settings & backups to Google Drive
      - img
    - heading "Danger Zone" [level=3]
    - button "Clear All DataDelete identity, chats, and backups. Irreversible.":
      - text: Clear All DataDelete identity, chats, and backups. Irreversible.
      - img
    - button "Show Recovery Phrasesettings.showSeedPhraseDesc":
      - text: Show Recovery Phrasesettings.showSeedPhraseDesc
      - img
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
> 89  |     await expect(page.getByText('Export Data')).toBeVisible({ timeout: 5000 });
      |                                                 ^ Error: expect(locator).toBeVisible() failed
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