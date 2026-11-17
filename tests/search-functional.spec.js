const { test, expect } = require('@playwright/test');

// Search is read-only. Validates real search form submission and meaningful results.
test('Search for MEGALUG displays relevant page content', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const search = page.locator('input[type="search"]:visible, input[name="s"]:visible').first();
  expect(await search.count(), 'Site search field not visible').toBeGreaterThan(0);
  await search.fill('MEGALUG');
  await search.press('Enter');
  await page.waitForLoadState('domcontentloaded');
  await expect(page.locator('body')).toBeVisible();
  const url = new URL(page.url());
  const content = await page.locator('main, [role="main"], body').first().innerText();
  expect(url.searchParams.get('s')?.toLowerCase() === 'megalug' || /search/i.test(url.pathname + content.slice(0, 400)), 'Search did not navigate to a search response').toBeTruthy();
  expect(content.toLowerCase()).toContain('megalug');
  expect(content).not.toMatch(/page not found|fatal error|critical error/i);
});
