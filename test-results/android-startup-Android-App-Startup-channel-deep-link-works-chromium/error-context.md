# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: android-startup.spec.ts >> Android App Startup >> channel deep link works
- Location: e2e\android-startup.spec.ts:45:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Kyiv')
Expected: visible
Error: strict mode violation: getByText('Kyiv') resolved to 21 elements:
    1) <h2 class="nova-title-md truncate tracking-tight group-hover:text-[var(--nova-accent-color)] transition-colors">Real Kyiv Life</h2> aka getByRole('button', { name: 'Chat with Real Kyiv Life' })
    2) <h3 class="nova-title-sm truncate text-[var(--nova-text-primary)]">Real Kyiv Life</h3> aka getByRole('button', { name: 'RK Real Kyiv Life Popular' })
    3) <span class="nova-caption truncate text-[var(--nova-text-muted)]">Daily stories, photos and city news from Kyiv.</span> aka getByRole('button', { name: 'RK Real Kyiv Life Popular' })
    4) <span>Kyiv Independent Digest - summer series https://k…</span> aka getByText('Kyiv Independent Digest -')
    5) <span class="truncate">Real Kyiv Life</span> aka getByRole('button', { name: 'Switch channel' })
    6) <span class="block truncate text-[10.5px] text-[var(--nova-text-muted)] mt-0.5">Daily stories, photos and city news from Kyiv.</span> aka getByRole('button', { name: 'Switch channel' })
    7) <h3 class="text-[14.5px] font-bold leading-snug text-[var(--nova-text-primary)]">Kyiv by Drone: Aerial Tour of the Capital</h3> aka getByRole('heading', { name: 'Kyiv by Drone: Aerial Tour of' })
    8) <p class="break-words text-[0.8125rem] font-normal leading-relaxed text-[var(--nova-text-secondary)] line-clamp-4">Watch our exclusive 4K aerial footage of Kyiv lan…</p> aka locator('#main-content').getByText('Watch our exclusive 4K aerial')
    9) <p class="break-words text-[0.8125rem] font-normal leading-relaxed text-[var(--nova-text-secondary)] line-clamp-4">Cast your vote for the best outdoor work and chil…</p> aka locator('#main-content').getByText('Cast your vote for the best')
    10) <h4 class="text-[13px] font-semibold text-[var(--nova-text-primary)] leading-snug mb-2.5">Which Kyiv park is your favorite for weekend walk…</h4> aka getByRole('heading', { name: 'Which Kyiv park is your' })
    ...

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
      - generic [ref=e36]:
        - generic [ref=e37]:
          - generic [ref=e38]:
            - heading "@nova_user" [level=1] [ref=e39]
            - generic [ref=e40]:
              - button "New Chat" [ref=e41] [cursor=pointer]
              - button "Menu" [ref=e47] [cursor=pointer]
          - generic:
            - generic:
              - textbox "Search chats..."
              - generic: ⌘K
          - generic [ref=e54]:
            - button "Add Story" [ref=e55] [cursor=pointer]
            - button "Story from Melinda" [ref=e59] [cursor=pointer]:
              - generic [ref=e62]: "4"
              - generic [ref=e63]: Melinda
            - button "Story from Sergey" [ref=e66] [cursor=pointer]:
              - generic [ref=e69]: "3"
              - generic [ref=e70]: Sergey
            - button "Story from Veronika" [ref=e73] [cursor=pointer]:
              - generic [ref=e76]: "5"
              - generic [ref=e77]: Veronika
            - button "Story from Miles" [ref=e80] [cursor=pointer]:
              - generic [ref=e83]: "8"
              - generic [ref=e84]: Miles
          - generic [ref=e87]:
            - button "Chat with Katie Rogers" [ref=e89] [cursor=pointer]:
              - generic [ref=e90]: KA
              - generic [ref=e93]:
                - generic [ref=e94]:
                  - heading "Katie Rogers" [level=2] [ref=e96]
                  - generic [ref=e97]: 17 mins
                - paragraph [ref=e99]: "Charlotte : Are they still open at sunday? We can give them a visit."
            - button "Chat with Thailand Trip" [ref=e108] [cursor=pointer]:
              - generic [ref=e114]:
                - generic [ref=e115]:
                  - heading "Thailand Trip" [level=2] [ref=e117]
                  - generic [ref=e118]: 24 mins
                - paragraph [ref=e120]: Any chance to fo that tomorrow? We going hard, haha
            - button "Chat with Kurt Williamson" [ref=e122] [cursor=pointer]:
              - generic [ref=e123]: KU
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
        - generic [ref=e176]:
          - generic [ref=e177]:
            - generic [ref=e178]:
              - heading "Channels" [level=3] [ref=e179]
              - generic [ref=e180]: "1"
            - generic [ref=e181]:
              - button "Search channels..." [ref=e182] [cursor=pointer]
              - button "Create channel" [ref=e187] [cursor=pointer]
              - button "Menu" [ref=e190] [cursor=pointer]
          - textbox "Search channels..." [ref=e198]
          - generic [ref=e200]:
            - heading "Recommended" [level=3] [ref=e201]
            - button "RK Real Kyiv Life Popular channels Daily stories, photos and city news from Kyiv. Remove from popular" [ref=e203]:
              - generic [ref=e204]: RK
              - generic [ref=e207]:
                - generic [ref=e208]:
                  - heading "Real Kyiv Life" [level=3] [ref=e209]
                  - img "Popular channels" [ref=e210]
                - text: Daily stories, photos and city news from Kyiv.
              - button "Remove from popular" [ref=e212]
          - button "Create channel" [ref=e217]
      - main [ref=e219]:
        - generic [ref=e221]:
          - generic [ref=e224]:
            - button "Switch channel" [ref=e225] [cursor=pointer]:
              - generic [ref=e226]: RK
              - generic [ref=e229]:
                - generic [ref=e230]: Real Kyiv Life
                - generic [ref=e232]: 3.5M subscribers
                - generic [ref=e233]: Daily stories, photos and city news from Kyiv.
            - button "Search" [ref=e234] [cursor=pointer]
            - button "Disable notifications" [ref=e239] [cursor=pointer]
            - button "More" [ref=e244] [cursor=pointer]
          - generic [ref=e250]:
            - generic [ref=e251]:
              - button "Previous month" [ref=e252] [cursor=pointer]
              - generic [ref=e256]:
                - button "Go to month (Premium)" [ref=e257]: December 2026
                - button "Today" [ref=e260]
              - button "Next month" [ref=e261] [cursor=pointer]
            - grid "December 2026" [ref=e265]:
              - button "Tue 1" [ref=e266]:
                - generic [ref=e267]: Tue
                - generic [ref=e268]: "1"
              - button "Wed 2" [ref=e273]:
                - generic [ref=e274]: Wed
                - generic [ref=e275]: "2"
              - button "Thu 3" [ref=e276]:
                - generic [ref=e277]: Thu
                - generic [ref=e278]: "3"
              - button "Fri 4" [ref=e279]:
                - generic [ref=e280]: Fri
                - generic [ref=e281]: "4"
              - button "Sat 5" [ref=e282]:
                - generic [ref=e283]: Sat
                - generic [ref=e284]: "5"
              - button "Sun 6" [ref=e285]:
                - generic [ref=e286]: Sun
                - generic [ref=e287]: "6"
              - button "Mon 7" [ref=e288]:
                - generic [ref=e289]: Mon
                - generic [ref=e290]: "7"
              - button "Tue 8" [ref=e291]:
                - generic [ref=e292]: Tue
                - generic [ref=e293]: "8"
              - button "Wed 9" [ref=e294]:
                - generic [ref=e295]: Wed
                - generic [ref=e296]: "9"
              - button "Thu 10" [ref=e297]:
                - generic [ref=e298]: Thu
                - generic [ref=e299]: "10"
              - button "Fri 11" [ref=e300]:
                - generic [ref=e301]: Fri
                - generic [ref=e302]: "11"
              - button "Sat 12" [ref=e303]:
                - generic [ref=e304]: Sat
                - generic [ref=e305]: "12"
              - button "Sun 13" [ref=e306]:
                - generic [ref=e307]: Sun
                - generic [ref=e308]: "13"
              - button "Mon 14" [ref=e309]:
                - generic [ref=e310]: Mon
                - generic [ref=e311]: "14"
              - button "Tue 15" [ref=e312]:
                - generic [ref=e313]: Tue
                - generic [ref=e314]: "15"
              - button "Wed 16" [ref=e315]:
                - generic [ref=e316]: Wed
                - generic [ref=e317]: "16"
              - button "Thu 17" [ref=e318]:
                - generic [ref=e319]: Thu
                - generic [ref=e320]: "17"
              - button "Fri 18" [ref=e321]:
                - generic [ref=e322]: Fri
                - generic [ref=e323]: "18"
              - button "Sat 19" [ref=e324]:
                - generic [ref=e325]: Sat
                - generic [ref=e326]: "19"
              - button "Sun 20" [ref=e327]:
                - generic [ref=e328]: Sun
                - generic [ref=e329]: "20"
              - button "Mon 21" [ref=e330]:
                - generic [ref=e331]: Mon
                - generic [ref=e332]: "21"
              - button "Tue 22" [ref=e333]:
                - generic [ref=e334]: Tue
                - generic [ref=e335]: "22"
              - button "Wed 23" [ref=e336]:
                - generic [ref=e337]: Wed
                - generic [ref=e338]: "23"
              - button "Thu 24" [ref=e339]:
                - generic [ref=e340]: Thu
                - generic [ref=e341]: "24"
              - button "Fri 25" [ref=e342]:
                - generic [ref=e343]: Fri
                - generic [ref=e344]: "25"
              - button "Sat 26" [ref=e345]:
                - generic [ref=e346]: Sat
                - generic [ref=e347]: "26"
              - button "Sun 27" [ref=e348]:
                - generic [ref=e349]: Sun
                - generic [ref=e350]: "27"
              - button "Mon 28" [ref=e351]:
                - generic [ref=e352]: Mon
                - generic [ref=e353]: "28"
              - button "Tue 29" [ref=e354]:
                - generic [ref=e355]: Tue
                - generic [ref=e356]: "29"
              - button "Wed 30" [ref=e357]:
                - generic [ref=e358]: Wed
                - generic [ref=e359]: "30"
              - button "Thu 31" [ref=e360]:
                - generic [ref=e361]: Thu
                - generic [ref=e362]: "31"
          - generic [ref=e363]:
            - generic [ref=e364]: Tuesday, December 1
            - generic [ref=e367]: 6 posts
            - generic [ref=e369]:
              - generic [ref=e370]: Tuesday, December 1
              - generic [ref=e371]:
                - generic [ref=e372]: 19:30
                - button "2:45" [ref=e374]
                - generic [ref=e377]:
                  - 'heading "Kyiv by Drone: Aerial Tour of the Capital" [level=3] [ref=e379]'
                  - button "More" [ref=e381]
                - paragraph [ref=e387]: Watch our exclusive 4K aerial footage of Kyiv landmarks — Maidan, St. Sophia, Lavra, and the Dnipro river bridges.
                - generic [ref=e388]:
                  - button "892" [ref=e389]:
                    - generic [aria-hidden] [ref=e390]: 😍
                  - button "456" [ref=e392]:
                    - generic [aria-hidden] [ref=e393]: 🔥
                  - button "234" [ref=e395]:
                    - generic [aria-hidden] [ref=e396]: 👏
                  - button "78" [ref=e398]:
                    - generic [aria-hidden] [ref=e399]: 🥶
                  - button "React" [ref=e401] [cursor=pointer]
                  - generic [ref=e406]:
                    - button "256 comments" [ref=e407]
                    - button "Share post" [ref=e411] [cursor=pointer]
              - generic [ref=e416]:
                - generic [ref=e417]: 18:15
                - generic [ref=e418]:
                  - button [ref=e419]:
                    - img "Evening Sunset Over St. Andrew’s Descent" [ref=e420]
                  - generic: 1 of 12
                - generic [ref=e421]:
                  - heading "Evening Sunset Over St. Andrew’s Descent" [level=3] [ref=e423]
                  - button "More" [ref=e425]
                - paragraph [ref=e431]: A panoramic photo taken during the quiet golden hour after the light rainfall.
                - generic [ref=e432]:
                  - button "114" [ref=e433]:
                    - generic [aria-hidden] [ref=e434]: 😍
                  - button "78" [ref=e436]:
                    - generic [aria-hidden] [ref=e437]: ❤️
                  - button "React" [ref=e439] [cursor=pointer]
                  - generic [ref=e444]:
                    - button "19 comments" [ref=e445]
                    - button "Share post" [ref=e449] [cursor=pointer]
              - generic [ref=e454]:
                - generic [ref=e455]: 15:40
                - generic [ref=e456]:
                  - 'heading "Community Poll: Preferred Weekend Spot?" [level=3] [ref=e458]'
                  - button "More" [ref=e460]
                - paragraph [ref=e466]: "Cast your vote for the best outdoor work and chill spot in central Kyiv:"
                - generic [ref=e468]:
                  - generic [ref=e469]: Anonymous Poll
                  - heading "Which Kyiv park is your favorite for weekend walks?" [level=4] [ref=e476]
                  - generic [ref=e477]:
                    - button "Mariinsky Park & Viewpoint 245 28%" [ref=e478] [cursor=pointer]:
                      - generic [ref=e479]:
                        - generic [ref=e480]: Mariinsky Park & Viewpoint
                        - generic [ref=e483]:
                          - generic [ref=e484]: "245"
                          - generic [ref=e485]: 28%
                    - button "Botanical Garden (Pechersk) 312 35%" [ref=e486] [cursor=pointer]:
                      - generic [ref=e487]:
                        - generic [ref=e488]: Botanical Garden (Pechersk)
                        - generic [ref=e493]:
                          - generic [ref=e494]: "312"
                          - generic [ref=e495]: 35%
                    - button "Taras Shevchenko Park 128 15%" [ref=e496] [cursor=pointer]:
                      - generic [ref=e497]:
                        - generic [ref=e498]: Taras Shevchenko Park
                        - generic [ref=e501]:
                          - generic [ref=e502]: "128"
                          - generic [ref=e503]: 15%
                    - button "Podil Waterfront & River Station 194 22%" [ref=e504] [cursor=pointer]:
                      - generic [ref=e505]:
                        - generic [ref=e506]: Podil Waterfront & River Station
                        - generic [ref=e509]:
                          - generic [ref=e510]: "194"
                          - generic [ref=e511]: 22%
                  - generic [ref=e512]:
                    - generic [ref=e513]: 879 votes
                    - button "Retract vote" [ref=e514] [cursor=pointer]
                - generic [ref=e518]:
                  - button "180" [ref=e519]:
                    - generic [aria-hidden] [ref=e520]: 🔥
                  - button "95" [ref=e522]:
                    - generic [aria-hidden] [ref=e523]: 😍
                  - button "React" [ref=e525] [cursor=pointer]
                  - generic [ref=e530]:
                    - button "142 comments" [ref=e531]
                    - button "Share post" [ref=e535] [cursor=pointer]
              - generic [ref=e540]:
                - generic [ref=e541]: 14:20
                - generic [ref=e542]:
                  - heading "New Metro Station Architecture Project Approved" [level=3] [ref=e544]
                  - button "More" [ref=e546]
                - paragraph [ref=e552]: Kyiv city administration unveiled the finalized blueprints for the underground extension connecting northern districts.
                - generic [ref=e553]:
                  - button "92" [ref=e554]:
                    - generic [aria-hidden] [ref=e555]: 🔥
                  - button "54" [ref=e557]:
                    - generic [aria-hidden] [ref=e558]: ❤️
                  - button "31" [ref=e560]:
                    - generic [aria-hidden] [ref=e561]: 👏
                  - button "React" [ref=e563] [cursor=pointer]
                  - generic [ref=e568]:
                    - button "86 comments" [ref=e569]
                    - button "Share post" [ref=e573] [cursor=pointer]
              - generic [ref=e578]:
                - generic [ref=e579]: 10:35
                - generic [ref=e580]:
                  - button [ref=e581]:
                    - 'img "Behind the Scenes: The Kyiv Independent''s June Digest" [ref=e582]'
                  - generic: 1 of 230
                - generic [ref=e583]:
                  - 'heading "Behind the Scenes: The Kyiv Independent''s June Digest" [level=3] [ref=e585]'
                  - button "More" [ref=e587]
                - paragraph [ref=e593]: Explore our users photos made on this day. We've received over 200 photos.
                - generic [ref=e594]:
                  - button "28" [ref=e595]:
                    - generic [aria-hidden] [ref=e596]: 😱
                  - button "4" [ref=e598]:
                    - generic [aria-hidden] [ref=e599]: 😡
                  - button "36" [ref=e601]:
                    - generic [aria-hidden] [ref=e602]: 😍
                  - button "10" [ref=e604]:
                    - generic [aria-hidden] [ref=e605]: 🥶
                  - button "React" [ref=e607] [cursor=pointer]
                  - generic [ref=e612]:
                    - button "63 comments" [ref=e613]
                    - button "Share post" [ref=e617] [cursor=pointer]
              - generic [ref=e622]:
                - generic [ref=e623]: 10:30
                - generic [ref=e624]:
                  - heading "Ukraine keeps changing defense ministers." [level=3] [ref=e626]
                  - button "More" [ref=e628]
                - paragraph [ref=e634]: President Volodymyr Zelensky's unexpected dismissal of Ukraine's defense minister triggered protests across the country.
                - generic [ref=e635]:
                  - button "28" [ref=e636]:
                    - generic [aria-hidden] [ref=e637]: 😱
                  - button "4" [ref=e639]:
                    - generic [aria-hidden] [ref=e640]: 😡
                  - button "36" [ref=e642]:
                    - generic [aria-hidden] [ref=e643]: 😍
                  - button "10" [ref=e645]:
                    - generic [aria-hidden] [ref=e646]: 🥶
                  - button "React" [ref=e648] [cursor=pointer]
                  - generic [ref=e653]:
                    - button "44 comments" [ref=e654]
                    - button "Share post" [ref=e658] [cursor=pointer]
    - status [ref=e663]
    - alert [ref=e664]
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
> 50  |     await expect(page.getByText('Kyiv')).toBeVisible({ timeout: 10000 });
      |                                          ^ Error: expect(locator).toBeVisible() failed
  51  |   });
  52  | 
  53  |   test('profile deep link works', async ({ page }) => {
  54  |     await page.goto('/#nova://profile/katie');
  55  |     await page.waitForTimeout(3000);
  56  |     
  57  |     // Profile screen should be visible
  58  |     await expect(page.getByText('Katie Rogers')).toBeVisible({ timeout: 10000 });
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
```