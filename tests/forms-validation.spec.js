const { test, expect } = require('@playwright/test');
const routes = ['/contact/', '/webinar/', '/traceability-request/', '/about-us/careers/easy-application/'];

for (const route of routes) {
  test(`@safe Required-field validity on ${route} (no submission)`, async ({ page }, testInfo) => {
    const res = await page.goto(route, { waitUntil: 'domcontentloaded' });
    expect(res?.status()).toBeLessThan(400);
    // Restrict to non-search forms to avoid treating the common header search as business form.
    const assessment = await page.locator('form').evaluateAll(forms => forms.map((f, i) => {
      const fields = [...f.querySelectorAll('input,select,textarea')].filter(e => !['hidden','submit','button','search'].includes(e.type));
      const required = fields.filter(e => e.required || e.getAttribute('aria-required') === 'true');
      return {
        index:i, action:f.action, fieldCount: fields.length, requiredCount:required.length,
        invalidEmptyCount:required.filter(e => e.willValidate && !e.checkValidity()).length,
        fields:required.map(e => ({name:e.name, type:e.type, nativeValidation:e.willValidate, validEmpty:e.willValidate ? e.checkValidity() : null}))
      };
    }).filter(x => x.fieldCount >= 2));
    await testInfo.attach('form-validity.json', { body: JSON.stringify({ route, assessment }, null, 2), contentType:'application/json' });
    expect(assessment.length, `No business form with two or more fields on ${route}`).toBeGreaterThan(0);
    // A required field may use server-side/JS validation rather than HTML5 validity.
    // Check invalidity only if the site actually uses native required fields.
    const nativeRequired = assessment.reduce((n, x) => n + x.fields.filter(f => f.nativeValidation).length, 0);
    if (nativeRequired > 0) {
      const invalid = assessment.reduce((n, x) => n + x.invalidEmptyCount, 0);
      expect(invalid, `Native required fields do not reject an empty value at ${route}`).toBeGreaterThan(0);
    } else {
      testInfo.annotations.push({ type:'coverage-gap', description:'No native required validation detected; server-side validation requires staging submission or site-specific client-side test' });
    }
  });
}

test('Contact form rejects malformed email where HTML email validation is enabled', async ({ page }, testInfo) => {
  await page.goto('/contact/', { waitUntil: 'domcontentloaded' });
  const emailFields = page.locator('form input[type="email"]:visible');
  if (!(await emailFields.count())) test.skip(true, 'No native type=email input: configure specific custom validation');
  const email = emailFields.first();
  await email.fill('invalid-email');
  const result = await email.evaluate(el => ({ willValidate: el.willValidate, invalid: !el.checkValidity(), typeMismatch: el.validity.typeMismatch }));
  await testInfo.attach('email-validation.json', { body: JSON.stringify(result), contentType:'application/json' });
  expect(result.willValidate && result.invalid && result.typeMismatch, 'Malformed email was not rejected by HTML email validation').toBeTruthy();
});
