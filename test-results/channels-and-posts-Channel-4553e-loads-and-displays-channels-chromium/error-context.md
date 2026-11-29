# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: channels-and-posts.spec.ts >> Channel Workflows >> Channel list loads and displays channels
- Location: e2e\channels-and-posts.spec.ts:21:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Kiev Tech News').first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('Kiev Tech News').first() with timeout 5000ms
  - waiting for getByText('Kiev Tech News').first()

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
    - tooltip "Channels"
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
- heading "Channels" [level=3]
- text: "1"
- button "Search channels...":
  - img
- button "Create channel":
  - img
- button "Menu":
  - img
- img
- textbox "Search channels..."
- heading "Recommended" [level=3]
- button "RK Real Kyiv Life Popular channels Daily stories, photos and city news from Kyiv. Remove from popular":
  - text: RK
  - heading "Real Kyiv Life" [level=3]
  - img "Popular channels"
  - text: Daily stories, photos and city news from Kyiv.
  - button "Remove from popular":
    - img
- button "Create channel":
  - img
  - text: Create channel
- main:
  - button "Switch channel": RK Real Kyiv Life 3.5M subscribers Daily stories, photos and city news from Kyiv.
  - button "Search":
    - img
  - button "Disable notifications":
    - img
  - button "More":
    - img
  - button "Previous month":
    - img
  - button "Go to month (Premium)":
    - text: November 2026
    - img
  - button "Today"
  - button "Next month":
    - img
  - grid "November 2026":
    - button "Sun 1"
    - button "Mon 2"
    - button "Tue 3"
    - button "Wed 4"
    - button "Thu 5"
    - button "Fri 6"
    - button "Sat 7"
    - button "Sun 8"
    - button "Mon 9"
    - button "Tue 10"
    - button "Wed 11"
    - button "Thu 12"
    - button "Fri 13"
    - button "Sat 14"
    - button "Sun 15"
    - button "Mon 16"
    - button "Tue 17"
    - button "Wed 18"
    - button "Thu 19"
    - button "Fri 20"
    - button "Sat 21"
    - button "Sun 22"
    - button "Mon 23"
    - button "Tue 24"
    - button "Wed 25"
    - button "Thu 26"
    - button "Fri 27"
    - button "Sat 28"
    - button "Sun 29"
    - button "Mon 30"
  - text: Saturday, November 28 6 posts Saturday, November 28 19:30
  - button "2:45"
  - 'heading "Kyiv by Drone: Aerial Tour of the Capital" [level=3]'
  - button "More":
    - img
  - paragraph: Watch our exclusive 4K aerial footage of Kyiv landmarks — Maidan, St. Sophia, Lavra, and the Dnipro river bridges.
  - button "892"
  - button "456"
  - button "234"
  - button "78"
  - button "React":
    - img
  - button "256 comments":
    - img
    - text: 256 comments
  - button "Share post":
    - img
  - text: 18:15
  - button "Evening Sunset Over St. Andrew’s Descent":
    - img "Evening Sunset Over St. Andrew’s Descent"
  - text: 1 of 12
  - heading "Evening Sunset Over St. Andrew’s Descent" [level=3]
  - button "More":
    - img
  - paragraph: A panoramic photo taken during the quiet golden hour after the light rainfall.
  - button "114"
  - button "78"
  - button "React":
    - img
  - button "19 comments":
    - img
    - text: 19 comments
  - button "Share post":
    - img
  - text: 15:40
  - 'heading "Community Poll: Preferred Weekend Spot?" [level=3]'
  - button "More":
    - img
  - paragraph: "Cast your vote for the best outdoor work and chill spot in central Kyiv:"
  - img
  - text: Anonymous Poll
  - heading "Which Kyiv park is your favorite for weekend walks?" [level=4]
  - button "Mariinsky Park & Viewpoint 245 28%"
  - button "Botanical Garden (Pechersk) 312 35%":
    - img
    - text: Botanical Garden (Pechersk) 312 35%
  - button "Taras Shevchenko Park 128 15%"
  - button "Podil Waterfront & River Station 194 22%"
  - text: 879 votes
  - button "Retract vote":
    - img
    - text: Retract vote
  - button "180"
  - button "95"
  - button "React":
    - img
  - button "142 comments":
    - img
    - text: 142 comments
  - button "Share post":
    - img
  - text: 14:20
  - heading "New Metro Station Architecture Project Approved" [level=3]
  - button "More":
    - img
  - paragraph: Kyiv city administration unveiled the finalized blueprints for the underground extension connecting northern districts.
  - button "92"
  - button "54"
  - button "31"
  - button "React":
    - img
  - button "86 comments":
    - img
    - text: 86 comments
  - button "Share post":
    - img
  - text: 10:35
  - 'button "Behind the Scenes: The Kyiv Independent''s June Digest"':
    - 'img "Behind the Scenes: The Kyiv Independent''s June Digest"'
  - text: 1 of 230
  - 'heading "Behind the Scenes: The Kyiv Independent''s June Digest" [level=3]'
  - button "More":
    - img
  - paragraph: Explore our users photos made on this day. We've received over 200 photos.
  - button "28"
  - button "4"
  - button "36"
  - button "10"
  - button "React":
    - img
  - button "63 comments":
    - img
    - text: 63 comments
  - button "Share post":
    - img
  - text: 10:30
  - heading "Ukraine keeps changing defense ministers." [level=3]
  - button "More":
    - img
  - paragraph: President Volodymyr Zelensky's unexpected dismissal of Ukraine's defense minister triggered protests across the country.
  - button "28"
  - button "4"
  - button "36"
  - button "10"
  - button "React":
    - img
  - button "44 comments":
    - img
    - text: 44 comments
  - button "Share post":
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
  16  | test.describe('Channel Workflows', () => {
  17  |   test.beforeEach(async ({ page }) => {
  18  |     await setupOnboardedApp(page);
  19  |   });
  20  | 
  21  |   test('Channel list loads and displays channels', async ({ page }) => {
  22  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  23  |     
  24  |     await page.getByRole('button', { name: 'Channels' }).click();
  25  |     
  26  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
> 27  |     await expect(page.getByText('Kiev Tech News').first()).toBeVisible({ timeout: 5000 });
      |                                                            ^ Error: expect(locator).toBeVisible() failed
  28  |   });
  29  | 
  30  |   test('Open channel and view posts', async ({ page }) => {
  31  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  32  |     
  33  |     await page.getByRole('button', { name: 'Channels' }).click();
  34  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
  35  |     
  36  |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
  37  |     
  38  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  39  |     
  40  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 5000 });
  41  |     
  42  |     await expect(page.getByText('Welcome to Real Kyiv Life!')).toBeVisible({ timeout: 5000 });
  43  |   });
  44  | 
  45  |   test('Channel post reactions work', async ({ page }) => {
  46  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  47  |     await page.getByRole('button', { name: 'Channels' }).click();
  48  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
  49  |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
  50  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  51  |     
  52  |     const firstPost = page.getByText('Welcome to Real Kyiv Life!').first();
  53  |     const postContainer = firstPost.locator('..').locator('..');
  54  |     
  55  |     const reactionButton = postContainer.getByRole('button', { name: /👍|like|heart/i }).first();
  56  |     if (await reactionButton.isVisible({ timeout: 2000 })) {
  57  |       await reactionButton.click();
  58  |       await expect(page.getByText('1').first()).toBeVisible({ timeout: 3000 });
  59  |     }
  60  |   });
  61  | 
  62  |   test('Channel comments open and close', async ({ page }) => {
  63  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  64  |     await page.getByRole('button', { name: 'Channels' }).click();
  65  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
  66  |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
  67  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  68  |     
  69  |     const firstPost = page.getByText('Welcome to Real Kyiv Life!').first();
  70  |     const postContainer = firstPost.locator('..').locator('..');
  71  |     const commentsButton = postContainer.getByRole('button', { name: /comment|💬/i }).first();
  72  |     
  73  |     if (await commentsButton.isVisible({ timeout: 2000 })) {
  74  |       await commentsButton.click();
  75  |       
  76  |       await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3000 });
  77  |       
  78  |       await page.keyboard.press('Escape');
  79  |       await expect(page.getByRole('dialog')).not.toBeVisible({ timeout: 2000 });
  80  |     }
  81  |   });
  82  | 
  83  |   test('Channel post menu actions accessible', async ({ page }) => {
  84  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  85  |     await page.getByRole('button', { name: 'Channels' }).click();
  86  |     await expect(page.getByText('Real Kyiv Life').first()).toBeVisible({ timeout: 10000 });
  87  |     await page.getByRole('button', { name: /Real Kyiv Life/i }).first().click();
  88  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  89  |     
  90  |     const firstPost = page.getByText('Welcome to Real Kyiv Life!').first();
  91  |     const postContainer = firstPost.locator('..').locator('..');
  92  |     const menuButton = postContainer.getByRole('button', { name: /more|menu|⋮/i }).first();
  93  |     
  94  |     if (await menuButton.isVisible({ timeout: 2000 })) {
  95  |       await menuButton.click();
  96  |       
  97  |       await expect(page.getByRole('menuitem', { name: /copy|share|save|report/i })).toBeVisible({ timeout: 3000 });
  98  |       
  99  |       await page.keyboard.press('Escape');
  100 |     }
  101 |   });
  102 | });
```