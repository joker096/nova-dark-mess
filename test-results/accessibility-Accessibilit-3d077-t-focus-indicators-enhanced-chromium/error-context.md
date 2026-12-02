# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: accessibility.spec.ts >> Accessibility & Keyboard Navigation >> High contrast: focus indicators enhanced
- Location: e2e\accessibility.spec.ts:136:3

# Error details

```
Error: expect(received).toContain(expected) // indexOf

Expected substring: "255, 78, 24"
Received string:    "rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.1) 0px 10px 15px -3px, rgba(0, 0, 0, 0.1) 0px 4px 6px -4px"
```

# Page snapshot

```yaml
- generic [ref=f1e1]:
  - link "Skip to main content" [ref=f1e2] [cursor=pointer]:
    - /url: "#main-content"
  - generic [ref=f1e3]:
    - link "Skip to main content" [ref=f1e4] [cursor=pointer]:
      - /url: "#main-content"
    - generic [ref=f1e5]:
      - 'navigation "TODO: common.mainNavigation" [ref=f1e6]':
        - generic [ref=f1e7]:
          - generic [ref=f1e8]:
            - button "Chats" [active] [ref=f1e9] [cursor=pointer]:
              - generic [ref=f1e13]: "16"
            - tooltip "Chats"
          - button "Channels" [ref=f1e16] [cursor=pointer]
          - button "Folders" [ref=f1e19] [cursor=pointer]
        - button "Contacts" [ref=f1e23] [cursor=pointer]
        - generic [ref=f1e29]:
          - button "Settings" [ref=f1e30] [cursor=pointer]
          - button "Nova user (Online)" [ref=f1e34] [cursor=pointer]:
            - generic [ref=f1e35]: "NO"
            - generic "Premium active" [ref=f1e36]
      - generic [ref=f1e41]:
        - generic [ref=f1e42]:
          - heading "@nova_user" [level=1] [ref=f1e43]
          - generic [ref=f1e44]:
            - button "New Chat" [ref=f1e45] [cursor=pointer]
            - button "Menu" [ref=f1e51] [cursor=pointer]
        - generic:
          - generic:
            - textbox "Search chats..."
            - generic: ⌘K
        - generic [ref=f1e58]:
          - button "Add Story" [ref=f1e59] [cursor=pointer]
          - button "Story from Melinda" [ref=f1e63] [cursor=pointer]:
            - generic [ref=f1e66]: "4"
            - generic [ref=f1e67]: Melinda
          - button "Story from Sergey" [ref=f1e70] [cursor=pointer]:
            - generic [ref=f1e73]: "3"
            - generic [ref=f1e74]: Sergey
          - button "Story from Veronika" [ref=f1e77] [cursor=pointer]:
            - generic [ref=f1e80]: "5"
            - generic [ref=f1e81]: Veronika
          - button "Story from Miles" [ref=f1e84] [cursor=pointer]:
            - generic [ref=f1e87]: "8"
            - generic [ref=f1e88]: Miles
        - generic [ref=f1e91]:
          - button "Chat with Katie Rogers" [ref=f1e93] [cursor=pointer]:
            - generic [ref=f1e94]: KA
            - generic [ref=f1e97]:
              - generic [ref=f1e98]:
                - heading "Katie Rogers" [level=2] [ref=f1e100]
                - generic [ref=f1e101]: 17 mins
              - paragraph [ref=f1e103]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Thailand Trip" [ref=f1e112] [cursor=pointer]:
            - generic [ref=f1e118]:
              - generic [ref=f1e119]:
                - heading "Thailand Trip" [level=2] [ref=f1e121]
                - generic [ref=f1e122]: 24 mins
              - paragraph [ref=f1e124]: Any chance to fo that tomorrow? We going hard, haha
          - button "Chat with Kurt Williamson" [ref=f1e126] [cursor=pointer]:
            - generic [ref=f1e127]: KU
            - generic [ref=f1e130]:
              - generic [ref=f1e131]:
                - heading "Kurt Williamson" [level=2] [ref=f1e133]
                - generic [ref=f1e134]: 38 mins
              - generic [ref=f1e135]:
                - paragraph [ref=f1e136]: "Charlotte : Are they still open at sunday? We can give them a visit."
                - generic [ref=f1e137]: "3"
          - button "Chat with Stacy Roberts" [ref=f1e140] [cursor=pointer]:
            - generic [ref=f1e141]: ST
            - generic [ref=f1e144]:
              - generic [ref=f1e145]:
                - heading "Stacy Roberts" [level=2] [ref=f1e147]
                - generic [ref=f1e148]: 40 mins
              - paragraph [ref=f1e150]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Daniel Bowey" [ref=f1e152] [cursor=pointer]:
            - generic [ref=f1e153]: DA
            - generic [ref=f1e156]:
              - generic [ref=f1e157]:
                - heading "Daniel Bowey" [level=2] [ref=f1e159]
                - generic [ref=f1e160]: 2 hours
              - paragraph [ref=f1e162]: "Charlotte : Are they still open at sunday? We can give them a visit."
          - button "Chat with Real Kyiv Life" [ref=f1e164] [cursor=pointer]:
            - generic [ref=f1e169]:
              - generic [ref=f1e170]:
                - heading "Real Kyiv Life" [level=2] [ref=f1e172]
                - generic [ref=f1e173]: 10:35
              - generic [ref=f1e174]:
                - paragraph [ref=f1e175]: Ukraine keeps changing defense ministers. President Volodymyr Zelensky...
                - generic [ref=f1e176]: "12"
      - main [ref=f1e178]:
        - generic [ref=f1e180]:
          - generic [ref=f1e181]:
            - generic [ref=f1e182]:
              - button "Profile" [ref=f1e183] [cursor=pointer]:
                - img "Katie Rogers" [ref=f1e184]
              - generic [ref=f1e186]:
                - button "Katie Rogers Last seen 2 minutes ago" [ref=f1e187] [cursor=pointer]:
                  - generic [ref=f1e188]: Katie Rogers
                  - generic [ref=f1e190]: Last seen 2 minutes ago
                - 'tablist "TODO: chat.headerTabs" [ref=f1e191]':
                  - 'tab "TODO: chat.tabChat" [selected] [ref=f1e192] [cursor=pointer]': Chat
                  - tab "Gallery" [ref=f1e193] [cursor=pointer]:
                    - generic [ref=f1e199]: (11)
            - generic [ref=f1e200]:
              - button "Voice Call" [ref=f1e202] [cursor=pointer]
              - button "Video Call" [ref=f1e207] [cursor=pointer]
              - button "Search" [ref=f1e212] [cursor=pointer]
              - button "Pinned Messages" [ref=f1e217] [cursor=pointer]:
                - generic [aria-hidden] [ref=f1e223]: "3"
              - button "Reactions" [ref=f1e224] [cursor=pointer]
              - 'button "TODO: chat.moreActions" [ref=f1e230] [cursor=pointer]'
          - generic [ref=f1e236]: Today, 24 June
          - generic [ref=f1e239]:
            - generic [ref=f1e245]:
              - paragraph [ref=f1e246]: First message from Katie Rogers
              - paragraph [ref=f1e247]: You haven't chatted with Katie Rogers before and their encryption key isn't verified. Make sure this is the right person.
              - generic [ref=f1e248]:
                - button "Got it" [ref=f1e249] [cursor=pointer]
                - button "Verify contact" [ref=f1e250] [cursor=pointer]
            - log "Messages" [ref=f1e251]:
              - generic [ref=f1e253]:
                - generic [ref=f1e255]:
                  - generic [ref=f1e256]: NU
                  - generic [ref=f1e261] [cursor=pointer]:
                    - generic [ref=f1e262]:
                      - button "Reply to message" [ref=f1e263]
                      - button "Forward message" [ref=f1e267]
                      - button "Message actions" [ref=f1e270]
                    - generic [ref=f1e275]:
                      - generic [ref=f1e276]:
                        - paragraph [ref=f1e277]:
                          - generic [ref=f1e278]: Kyiv Independent Digest - summer series https://kyivindependent.com
                        - list "Link previews" [ref=f1e279]
                      - generic [ref=f1e287]:
                        - generic [ref=f1e288]:
                          - button "Reply" [ref=f1e289]
                          - button "Edit" [ref=f1e294]
                        - generic [ref=f1e299]:
                          - generic [ref=f1e300]: 3 days ago
                          - generic "Sent" [ref=f1e301]
                - generic [ref=f1e306]:
                  - generic [ref=f1e307]: KR
                  - generic [ref=f1e312] [cursor=pointer]:
                    - generic [ref=f1e313]:
                      - button "Reply to message" [ref=f1e314]
                      - button "Forward message" [ref=f1e318]
                      - button "Message actions" [ref=f1e321]
                    - generic [ref=f1e326]:
                      - generic [ref=f1e328]:
                        - 'button "TODO: a11y.playVoice" [ref=f1e329]'
                        - generic [ref=f1e333]:
                          - generic "Click to seek" [ref=f1e334]:
                            - button [ref=f1e335]
                            - button [ref=f1e337]
                            - button [ref=f1e339]
                            - button [ref=f1e341]
                            - button [ref=f1e343]
                            - button [ref=f1e345]
                            - button [ref=f1e347]
                            - button [ref=f1e349]
                            - button [ref=f1e351]
                            - button [ref=f1e353]
                            - button [ref=f1e355]
                            - button [ref=f1e357]
                            - button [ref=f1e359]
                            - button [ref=f1e361]
                            - button [ref=f1e363]
                            - button [ref=f1e365]
                            - button [ref=f1e367]
                            - button [ref=f1e369]
                            - button [ref=f1e371]
                            - button [ref=f1e373]
                          - generic [ref=f1e375]:
                            - generic [ref=f1e376]: 0:42
                            - generic [ref=f1e377]: 0:42
                      - generic [ref=f1e378]:
                        - generic [ref=f1e379]:
                          - button "Reply" [ref=f1e380]
                          - button "Add reaction" [ref=f1e385]
                        - generic [ref=f1e388]: Today at 18:20
                - generic [ref=f1e390]:
                  - generic [ref=f1e391]: NU
                  - generic [ref=f1e396] [cursor=pointer]:
                    - generic [ref=f1e397]:
                      - button "Reply to message" [ref=f1e398]
                      - button "Forward message" [ref=f1e402]
                      - button "Message actions" [ref=f1e405]
                    - generic [ref=f1e410]:
                      - generic [ref=f1e411]:
                        - 'button "TODO: a11y.playVoice" [ref=f1e412]'
                        - generic [ref=f1e416]:
                          - generic "Click to seek" [ref=f1e417]:
                            - button [ref=f1e418]
                            - button [ref=f1e420]
                            - button [ref=f1e422]
                            - button [ref=f1e424]
                            - button [ref=f1e426]
                            - button [ref=f1e428]
                            - button [ref=f1e430]
                            - button [ref=f1e432]
                            - button [ref=f1e434]
                            - button [ref=f1e436]
                            - button [ref=f1e438]
                            - button [ref=f1e440]
                            - button [ref=f1e442]
                            - button [ref=f1e444]
                            - button [ref=f1e446]
                            - button [ref=f1e448]
                            - button [ref=f1e450]
                            - button [ref=f1e452]
                            - button [ref=f1e454]
                            - button [ref=f1e456]
                          - generic [ref=f1e458]:
                            - generic [ref=f1e459]: 1:15
                            - generic [ref=f1e460]: 1:15
                      - generic [ref=f1e461]:
                        - button "Reply" [ref=f1e462]
                        - button "Voice Transcription" [ref=f1e467]
                        - generic [ref=f1e471]:
                          - generic [ref=f1e472]: Yesterday at 14:10
                          - generic "Sent" [ref=f1e473]
          - button "Scroll to 0 new messages" [ref=f1e477]
          - generic [ref=f1e481]:
            - button "Send options" [ref=f1e482] [cursor=pointer]
            - button "Attach" [ref=f1e486] [cursor=pointer]
            - generic [ref=f1e489]:
              - textbox "Type a message..." [ref=f1e490]
              - button "React" [ref=f1e491] [cursor=pointer]
            - button "Tap to record" [ref=f1e496] [cursor=pointer]
    - status [ref=f1e500]
    - alert [ref=f1e501]
```

# Test source

```ts
  59  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  60  |     
  61  |     await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
  62  |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  63  |     
  64  |     // Wait for chat screen to fully load (composer at bottom)
  65  |     await page.waitForTimeout(5000);
  66  |     
  67  |     // Focus the message input directly (composer is at bottom after many messages)
  68  |     const input = page.getByRole('textbox', { name: 'Type a message...' });
  69  |     await input.waitFor({ state: 'visible', timeout: 20000 });
  70  |     await input.click();
  71  |     await expect(input).toBeFocused({ timeout: 3000 });
  72  |     
  73  |     await input.fill('Test message');
  74  |     await page.keyboard.press('Enter');
  75  |     
  76  |     await expect(page.getByText('Test message').first()).toBeVisible({ timeout: 5000 });
  77  |   });
  78  | 
  79  |   test('Escape closes modals and dialogs', async ({ page }) => {
  80  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  81  |     
  82  |     // Test Settings modal
  83  |     await page.getByRole('button', { name: 'Settings' }).first().click();
  84  |     await expect(page.getByRole('dialog')).toBeVisible({ timeout: 10000 });
  85  |     
  86  |     await page.keyboard.press('Escape');
  87  |     await expect(page.getByRole('dialog')).not.toBeVisible({ timeout: 2000 });
  88  |   });
  89  | 
  90  |   test('Focus visible on all interactive elements', async ({ page }) => {
  91  |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  92  |     
  93  |     const sidebarButtons = page.getByRole('navigation').getByRole('button');
  94  |     const count = await sidebarButtons.count();
  95  |     
  96  |     // Tab 1: skip link, Tab 2: another sr-only link, Tab 3: first sidebar button
  97  |     await page.keyboard.press('Tab');
  98  |     await page.keyboard.press('Tab');
  99  |     await page.keyboard.press('Tab');
  100 |     
  101 |     for (let i = 0; i < count; i++) {
  102 |       if (i > 0) {
  103 |         await page.keyboard.press('Tab');
  104 |       }
  105 |       const btn = sidebarButtons.nth(i);
  106 |       await expect(btn).toBeFocused({ timeout: 3000 });
  107 |       
  108 |       const focusRing = await btn.evaluate(el => 
  109 |         window.getComputedStyle(el).boxShadow
  110 |       );
  111 |       expect(focusRing).not.toBe('none');
  112 |     }
  113 |   });
  114 | 
  115 |   test('Reduced motion: animations disabled', async ({ page }) => {
  116 |     await page.addInitScript(() => {
  117 |       const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  118 |       Object.defineProperty(mediaQuery, 'matches', { value: true, writable: true });
  119 |       mediaQuery.addEventListener = () => {};
  120 |       mediaQuery.removeEventListener = () => {};
  121 |     });
  122 |     
  123 |     await setupOnboardedApp(page);
  124 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  125 |     
  126 |     await page.getByRole('button', { name: 'Settings' }).first().click();
  127 |     await expect(page.getByRole('dialog')).toBeVisible({ timeout: 1000 });
  128 |     
  129 |     const modal = page.getByRole('dialog');
  130 |     const transition = await modal.evaluate(el => 
  131 |       window.getComputedStyle(el).transitionDuration
  132 |     );
  133 |     expect(transition).toBe('0s');
  134 |   });
  135 | 
  136 |   test('High contrast: focus indicators enhanced', async ({ page }) => {
  137 |     await page.addInitScript(() => {
  138 |       const mediaQuery = window.matchMedia('(prefers-contrast: more)');
  139 |       Object.defineProperty(mediaQuery, 'matches', { value: true, writable: true });
  140 |       mediaQuery.addEventListener = () => {};
  141 |       mediaQuery.removeEventListener = () => {};
  142 |     });
  143 |     
  144 |     await setupOnboardedApp(page);
  145 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  146 |     
  147 |     // Tab 1: skip link, Tab 2: another sr-only link, Tab 3: first sidebar button
  148 |     await page.keyboard.press('Tab');
  149 |     await page.keyboard.press('Tab');
  150 |     await page.keyboard.press('Tab');
  151 |     const sidebarButtons = page.getByRole('navigation').getByRole('button');
  152 |     const btn = sidebarButtons.first();
  153 |     await expect(btn).toBeFocused({ timeout: 3000 });
  154 |     
  155 |     const boxShadow = await btn.evaluate(el => 
  156 |       window.getComputedStyle(el).boxShadow
  157 |     );
  158 |     // High contrast mode uses rgba with accent color (255, 78, 24)
> 159 |     expect(boxShadow).toContain('255, 78, 24');
      |                       ^ Error: expect(received).toContain(expected) // indexOf
  160 |   });
  161 | 
  162 |   test('Screen reader: ARIA labels present', async ({ page }) => {
  163 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  164 |     
  165 |     const sidebarButtons = page.getByRole('navigation').getByRole('button');
  166 |     const chatsBtn = sidebarButtons.first();
  167 |     await expect(chatsBtn).toHaveAttribute('aria-label', 'Chats');
  168 |     
  169 |     const settingsBtn = page.getByRole('button', { name: 'Settings' });
  170 |     await expect(settingsBtn).toHaveAttribute('aria-label', 'Settings');
  171 |     
  172 |     const main = page.getByRole('main');
  173 |     await expect(main).toBeVisible();
  174 |     
  175 |     await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
  176 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  177 |     
  178 |     // Wait for chat screen to fully load
  179 |     await page.waitForTimeout(5000);
  180 |     
  181 |     // Fill input to make send button visible
  182 |     const input = page.getByRole('textbox', { name: 'Type a message...' });
  183 |     await input.waitFor({ state: 'visible', timeout: 20000 });
  184 |     await input.click();
  185 |     await input.fill('Test');
  186 |     
  187 |     // Use exact match for "Send" button (not "Send options")
  188 |     const sendBtn = page.getByRole('button', { name: 'Send', exact: true });
  189 |     await expect(sendBtn).toHaveAttribute('aria-label', 'Send');
  190 |   });
  191 | 
  192 |   test('Live regions: toast notifications announced', async ({ page }) => {
  193 |     await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30000 });
  194 |     
  195 |     // Open a chat and send a message to trigger toast
  196 |     await page.getByRole('button', { name: 'Katie Rogers' }).first().click();
  197 |     await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
  198 |     await page.waitForTimeout(3000);
  199 |     
  200 |     const input = page.getByRole('textbox', { name: 'Type a message...' });
  201 |     await input.waitFor({ state: 'visible', timeout: 20000 });
  202 |     await input.click();
  203 |     await input.fill('Test message for toast');
  204 |     await page.keyboard.press('Enter');
  205 |     
  206 |     // Toast (live region with role="status") should appear
  207 |     await expect(page.getByRole('status')).toBeVisible({ timeout: 5000 });
  208 |   });
  209 | });
```