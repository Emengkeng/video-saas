import { test, expect } from '@playwright/test';

// Bootstrapped only by the isolated production lifecycle test. The shell is
// stubbed, while the studio, ledger, queue and file requests go through Go.
test('Studio uses the real Go workflow in simulation', async ({ page }) => {
  const tenantId = process.env.TEST_STUDIO_TENANT,
    token = process.env.TEST_STUDIO_TOKEN;
  test.skip(
    !tenantId ||
      !token ||
      !process.env.VITE_API_URL?.startsWith('http://127.0.0.1:'),
    'Run STUDIO_BROWSER_TEST=1 make production-test',
  );
  await page.addInitScript(
    (value) => localStorage.setItem('lastsaas_access_token', value),
    token!,
  );
  await page.route('https://fonts.googleapis.com/**', (r) => r.abort());
  await page.route(/\/\/localhost:4280\/api\//, async (r) => {
    const path = new URL(r.request().url()).pathname;
    if (/^\/api\/(generation|productions|series)(\/|$)/.test(path))
      return r.continue();
    if (path === '/api/auth/me')
      return r.fulfill({
        json: {
          user: { id: 'test', displayName: 'Mira' },
          memberships: [{ tenantId, role: 'owner', tenantName: 'Lamp' }],
        },
      });
    return r.fulfill({
      json: {
        initialized: true,
        appName: 'Lamp',
        navItems: [],
        plans: [],
        announcements: [],
        bundles: [],
      },
    });
  });
  await page.goto('/studio?new');
  await expect(page.getByText(/Simulation ·/)).toBeVisible();
  await page.getByText('Try an example').click();
  await page.getByText('I approve these').click();
  await page.getByText('Save references and continue').click();
  await page.getByText('Build storyboard').click();
  page.on('dialog', (d) => d.accept());
  await page.getByText('Approve storyboard').click({ timeout: 10000 });
  await page.getByLabel('Next shot').click();
  await expect(page.getByLabel('Current shot')).toHaveValue('1');
  await page.getByText('Review quote').click();
  await page
    .getByText('Approve image for up to 8 credits')
    .click({ timeout: 5000 });
  await expect(page.getByText('image · settled')).toBeVisible({
    timeout: 10000,
  });
  await page.reload();
  await expect(
    page.getByText('8 charged · 0 returned', { exact: false }),
  ).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByText('Download').click();
  expect((await download).suggestedFilename()).toMatch(/image\.png$/);
});
