const { test, expect } = require('@playwright/test');
for (const route of ['/', '/products/', '/contact/']) {
  test(`@safe Visible non-lazy images load on ${route}`, async ({page}, testInfo) => {
    await page.goto(route, {waitUntil:'domcontentloaded'});
    await page.waitForTimeout(700);
    const images = await page.locator('img').evaluateAll(imgs => imgs.filter(img => {
      const r = img.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && img.loading !== 'lazy' && r.top < innerHeight && r.bottom > 0;
    }).map(img => ({src:img.currentSrc || img.src, complete:img.complete, naturalWidth:img.naturalWidth})));
    await testInfo.attach('image-check.json', {body:JSON.stringify({route, images},null,2), contentType:'application/json'});
    expect(images.length, 'No above-the-fold images detected').toBeGreaterThan(0);
    const broken = images.filter(img => img.complete && img.naturalWidth === 0);
    expect(broken, 'Broken image(s) in initial viewport').toEqual([]);
  });
}
