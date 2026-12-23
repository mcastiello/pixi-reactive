import { devices, expect, test } from '@playwright/test';

test.use(devices['Pixel 7']);

/** Checks that the mobile menu can open a canvas reference. */
test('opens the mobile menu and navigates to a canvas demo', async ({ page }) => {
  // Framework7 treats Android user agents on a Win32 host as desktop.
  await page.addInitScript(/** Sets an Android platform before Framework7 detects the simulated device. */ () => Object.defineProperty(navigator, 'platform', { value: 'Linux armv8l' }));
  await page.goto('./');
  await page.locator('.navbar').getByText('bars', { exact: true }).click();
  const panel = page.locator('.panel-left');
  await panel.getByRole('link', { name: /Components$/ }).click();
  await panel.getByRole('link', { name: /PixiCanvas$/ }).click();
  await expect(page).toHaveURL(/#\/index\/components\/pixicanvas\/$/);
  await expect(page.locator('.view-main canvas')).toBeVisible();
});
