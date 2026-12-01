# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: swipe-gestures.spec.ts >> Swipe Gestures on Chat List Items >> left-to-right swipe on unread chat marks as read
- Location: e2e\swipe-gestures.spec.ts:58:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  getByTestId('unread-katie').first()
Expected: visible
Received: hidden
Timeout:  5000ms

Call log:
  - Expect "toBeVisible" getByTestId('unread-katie').first() with timeout 5000ms
  - waiting for getByTestId('unread-katie').first()
    12 × locator resolved to <div data-testid="unread-katie" class="min-w-[20px] h-5 px-1.5 rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-[11px] font-bold flex items-center justify-center shadow-md shadow-[var(--nova-accent-color)]/30 ">1</div>
       - unexpected value "hidden"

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
  - button "Nova user (Online)":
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
  16  | test.describe('Swipe Gestures on Chat List Items', () => {
  17  |   test.beforeEach(async ({ page }) => {
  18  |     await setupOnboardedApp(page);
  19  |     // Ensure chat list is visible - wait for first chat item
  20  |     await page.getByTestId('chat-item-katie').first().waitFor({ state: 'attached', timeout: 15000 });
  21  |   });
  22  | 
  23  |   test('right-to-left swipe reveals action buttons (pin, archive, mute, delete)', async ({ page }) => {
  24  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  25  | 
  26  |     // Find a chat item - use the actual chat ID from mock data
  27  |     const chatItem = page.getByTestId('chat-item-katie').first();
  28  |     await expect(chatItem).toBeVisible({ timeout: 10000 });
  29  | 
  30  |     // Get initial position
  31  |     const initialBox = await chatItem.boundingBox();
  32  |     expect(initialBox).not.toBeNull();
  33  | 
  34  |     // Perform right-to-left swipe (drag from right to left)
  35  |     await chatItem.dragTo(page.locator('body'), {
  36  |       sourcePosition: { x: initialBox!.width - 20, y: initialBox!.height / 2 },
  37  |       targetPosition: { x: 50, y: initialBox!.height / 2 },
  38  |     });
  39  | 
  40  |     // Wait for swipe animation
  41  |     await page.waitForTimeout(500);
  42  | 
  43  |     // Check if action buttons are visible
  44  |     const pinButton = page.getByRole('button', { name: /pin|unpin/i }).first();
  45  |     const archiveButton = page.getByRole('button', { name: /archive|unarchive/i }).first();
  46  |     const muteButton = page.getByRole('button', { name: /mute|unmute/i }).first();
  47  |     const deleteButton = page.getByRole('button', { name: /delete/i }).first();
  48  | 
  49  |     // At least one action button should be visible after swipe
  50  |     const actionVisible = await pinButton.isVisible().catch(() => false) ||
  51  |                           await archiveButton.isVisible().catch(() => false) ||
  52  |                           await muteButton.isVisible().catch(() => false) ||
  53  |                           await deleteButton.isVisible().catch(() => false);
  54  | 
  55  |     expect(actionVisible).toBeTruthy();
  56  |   });
  57  | 
  58  |   test('left-to-right swipe on unread chat marks as read', async ({ page }) => {
  59  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  60  | 
  61  |     // Find a chat item with unread badge - katie has unreadCount: 1
  62  |     const chatItem = page.getByTestId('chat-item-katie').first();
  63  |     await expect(chatItem).toBeVisible({ timeout: 10000 });
  64  |     
  65  |     // Verify unread badge exists before swipe (test ID is unread-{chatId})
  66  |     const unreadBadge = page.getByTestId('unread-katie').first();
> 67  |     await expect(unreadBadge).toBeVisible({ timeout: 5000 });
      |                               ^ Error: expect(locator).toBeVisible() failed
  68  |     
  69  |     const initialBox = await chatItem.boundingBox();
  70  |     expect(initialBox).not.toBeNull();
  71  | 
  72  |     // Perform left-to-right swipe (drag from left to right) - use mouse for better control
  73  |     await page.mouse.move(initialBox!.x + 20, initialBox!.y + initialBox!.height / 2);
  74  |     await page.mouse.down();
  75  |     await page.mouse.move(initialBox!.x + initialBox!.width - 50, initialBox!.y + initialBox!.height / 2, { steps: 10 });
  76  |     await page.mouse.up();
  77  | 
  78  |     await page.waitForTimeout(500);
  79  | 
  80  |     // Left swipe is a "quick action" - it immediately marks as read and hides the button
  81  |     // Verify the unread badge is gone (chat marked as read)
  82  |     await expect(unreadBadge).not.toBeVisible({ timeout: 3000 });
  83  |   });
  84  | 
  85  |   test('tap on chat item opens chat', async ({ page }) => {
  86  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  87  | 
  88  |     const chatItem = page.getByTestId('chat-item-katie').first();
  89  |     await expect(chatItem).toBeVisible({ timeout: 10000 });
  90  | 
  91  |     await chatItem.click();
  92  | 
  93  |     // Chat screen should open
  94  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  95  |   });
  96  | 
  97  |   test('long press on chat item opens context menu', async ({ page }) => {
  98  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  99  | 
  100 |     const chatItem = page.getByTestId('chat-item-katie').first();
  101 |     await expect(chatItem).toBeVisible({ timeout: 10000 });
  102 | 
  103 |     // Long press (hold click)
  104 |     await chatItem.click({ delay: 600 });
  105 | 
  106 |     // Context menu should appear
  107 |     await expect(page.getByRole('menu')).toBeVisible({ timeout: 3000 });
  108 |   });
  109 | });
  110 | 
  111 | test.describe('SwipeableListItem Component', () => {
  112 |   test.beforeEach(async ({ page }) => {
  113 |     await setupOnboardedApp(page);
  114 |   });
  115 | 
  116 |   test('swipe actions work on contact list items', async ({ page }) => {
  117 |     // Navigate to contacts or a screen using SwipeableListItem
  118 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  119 | 
  120 |     // Look for swipeable items with data-testid pattern
  121 |     const swipeableItem = page.locator('[data-testid^="swipeable-item-"]').first();
  122 |     
  123 |     if (await swipeableItem.isVisible({ timeout: 5000 }).catch(() => false)) {
  124 |       const initialBox = await swipeableItem.boundingBox();
  125 |       expect(initialBox).not.toBeNull();
  126 | 
  127 |       // Perform swipe
  128 |       await swipeableItem.dragTo(page.locator('body'), {
  129 |         sourcePosition: { x: initialBox!.width - 20, y: initialBox!.height / 2 },
  130 |         targetPosition: { x: 50, y: initialBox!.height / 2 },
  131 |       });
  132 | 
  133 |       await page.waitForTimeout(500);
  134 | 
  135 |       // Check for action buttons
  136 |       const actionButtons = page.locator('[data-testid^="swipeable-item-"] button');
  137 |       await expect(actionButtons.first()).toBeVisible({ timeout: 3000 });
  138 |     } else {
  139 |       test.skip('No SwipeableListItem found on current screen');
  140 |     }
  141 |   });
  142 | });
```