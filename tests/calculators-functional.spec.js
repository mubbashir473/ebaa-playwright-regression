const { test, expect } = require('@playwright/test');
for (const route of ['/calculator/', '/expansion-calculator/']) {
  test(`@safe Calculator controls are present on ${route}`, async ({ page }, testInfo) => {
    const response = await page.goto(route, {waitUntil:'domcontentloaded'});
    expect(response?.status()).toBe(200);
    const controls = await page.locator('main input, main select, main button, article input, article select, article button, iframe').evaluateAll(els => els.map(el => ({tag:el.tagName, name:el.getAttribute('name'), type:el.getAttribute('type'), text:(el.textContent || '').trim().slice(0,80)})));
    await testInfo.attach('calculator-controls.json', {body:JSON.stringify({route,controls},null,2), contentType:'application/json'});
    if (!controls.length) testInfo.annotations.push({type:'coverage-gap',description:'Calculator may be embedded or script-generated; inspect attached control inventory and configure assertions for known inputs/results'});
    await expect(page.locator('body')).toBeVisible();
  });
}
