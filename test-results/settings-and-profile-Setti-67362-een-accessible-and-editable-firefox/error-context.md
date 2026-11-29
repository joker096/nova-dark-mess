# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings-and-profile.spec.ts >> Settings & Profile Workflows >> Profile screen accessible and editable
- Location: e2e\settings-and-profile.spec.ts:116:3

# Error details

```
Error: locator.isVisible: Page crashed
Call log:
    - checking visibility of getByRole('button', { name: /profile|Katie Rogers/i }).first()

```

# Test source

```ts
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
  89  |     await expect(page.getByText('Export Data')).toBeVisible({ timeout: 5000 });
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
> 120 |     if (await profileButton.isVisible({ timeout: 5000 })) {
      |                             ^ Error: locator.isVisible: Page crashed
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