import { test, expect } from '@playwright/test';

// Bootstrapped only by the isolated production lifecycle test. The shell is
// stubbed, while the studio, ledger, queue and file requests go through Go.
test('Studio uses the real Go workflow in simulation', async ({ page }) => {
  test.setTimeout(45000);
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
    if (/^\/api\/(generation|productions|series|exports)(\/|$)/.test(path))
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
  await expect(page.getByText(/Practice mode ·/)).toBeVisible();
  await page.getByText('Try an example').click();
  await page.getByLabel('Choose look for Mira').click();
  await page.getByRole('dialog').getByText('Customize').click();
  await page.getByLabel('Age group').selectOption('adult');
  await page.getByLabel('Hairstyle').selectOption('bun');
  await page.getByRole('dialog').getByText('Actors', { exact: true }).click();
  await page.getByText('Save this portrait as an actor').click();
  await page.getByLabel('Actor name').fill('Fern');
  await page.getByLabel(/I have the rights/).check();
  await page.getByText('Save and cast actor').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByLabel('Choose look for Eli').click();
  await page.getByRole('dialog').getByText('Actors', { exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Cast Fern Original design' }),
  ).toBeVisible();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({ path: 'test-results/actors' + width + '.png' });
  }
  await page.getByRole('button', { name: 'Cast Fern Original design' }).click();
  await expect(page.getByLabel('Character name').nth(1)).toHaveValue('Eli');
  await page.getByLabel(/Story notes/).fill('A cold night.');
  await page.getByLabel('Character name').first().fill('Míra Belle');
  await page.getByLabel('Location name').fill('The mountain pass');
  await page
    .locator('summary')
    .filter({ hasText: /^Story world/ })
    .first()
    .click();
  await page.getByLabel('Place', { exact: true }).first().fill('Buea');
  await page.getByLabel('Time period').first().fill('2026');
  await page
    .getByRole('combobox', { name: 'Visual style' })
    .selectOption('Anime');
  await page.getByText('Relationships', { exact: false }).first().click();
  await page.getByRole('button', { name: 'Add relationship' }).click();
  await page
    .getByRole('combobox', { name: 'Relationship', exact: true })
    .selectOption('twin');
  await page.getByText('Alternate looks', { exact: false }).first().click();
  await page.getByText('Add alternate look').click();
  await page.getByLabel('Alternate look name').fill('School days');
  await page
    .getByRole('combobox', { name: 'Age in this look' })
    .selectOption('child');
  await page.getByText('Outfits', { exact: false }).first().click();
  await page.getByText('Add outfit').click();
  await page.getByLabel('Outfit name').fill('Blue jacket');
  await page
    .locator('summary')
    .filter({ hasText: /^Objects/ })
    .click();
  await page.getByText('Add object').click();
  await page.getByLabel('Object name').fill('Lantern');
  await page.getByRole('button', { name: 'Add location' }).click();
  await page.getByLabel('Location name').nth(1).fill('School');
  await page.getByText('Location details and exceptions').click();
  await page.getByText('Change world for School').click();
  const local = page
    .locator('details')
    .filter({ has: page.getByText('Change world for School') })
    .last();
  await local.getByLabel('Place', { exact: true }).fill('Osaka');
  await local.getByLabel('Time period').fill('1998');
  await page.getByText('Use these characters').click();
  await page.getByText('Continue to scenes').click();
  await page
    .getByText(/^Scene details/)
    .first()
    .click();
  await page
    .getByRole('combobox', { name: 'Location', exact: true })
    .first()
    .selectOption({ label: 'School' });
  await page.getByText('Looks and objects').first().click();
  await page
    .getByRole('combobox', { name: /Míra Belle · Alternate look/ })
    .first()
    .selectOption({ label: 'School days' });
  await page
    .getByRole('combobox', { name: /Míra Belle · Outfit/ })
    .first()
    .selectOption({ label: 'Blue jacket' });
  await page
    .getByRole('combobox', { name: 'Who has Lantern?' })
    .first()
    .selectOption({ label: 'Míra Belle' });
  await page.getByText('Looks and objects').nth(1).click();
  await page
    .getByRole('combobox', { name: 'Who has Lantern?' })
    .nth(1)
    .selectOption({ label: 'Eli' });
  await page
    .getByText(/^Story time/)
    .nth(1)
    .click();
  await page.getByLabel('Day in the story').nth(1).fill('3');
  await page.getByRole('button', { name: 'Add a fact' }).click();
  await page.getByLabel('Fact', { exact: true }).fill('The pass is closed');
  await page.getByText(/^Story order/).click();
  await page.getByText('Confirm change').click();
  await page.getByText('Save scenes').click();
  page.on('dialog', (d) => d.accept());
  await page.getByText('Approve scenes').click({ timeout: 10000 });
  await page.getByText(/^Story order/).click();
  await expect(page.getByText(/Day 3 · Scene 2/)).toBeVisible();
  await expect(page.getByText(/knows The pass is closed/)).toBeVisible();
  await expect(page.locator('.cues')).toContainText('Osaka');
  await expect(page.locator('.cues')).toContainText('School days');
  await expect(page.locator('.cues')).toContainText('Míra Belle holds Lantern');
  await page.getByLabel('Next scene').click();
  await expect(page.locator('.cues')).toContainText('Buea');
  await expect(page.locator('.cues')).toContainText('Eli holds Lantern');
  await expect(page.locator('.cues')).not.toContainText('Blue jacket');
  await expect(page.getByLabel('Current scene')).toHaveValue('1');
  await expect(page.getByText(/Míra Belle —/)).toBeVisible();
  await page.getByText('Check price').click();
  await page
    .getByText('Approve picture for up to 8 credits')
    .click({ timeout: 5000 });
  await expect(page.getByText('Picture · Ready')).toBeVisible({
    timeout: 10000,
  });
  await page.reload();
  await expect(
    page.getByText('8 charged · 0 returned', { exact: false }),
  ).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByText('Download').click();
  expect((await download).suggestedFilename()).toMatch(/image\.png$/);
  await page.goto('/studio?board=' + process.env.TEST_STUDIO_BOARD);
  await page.getByText('Make movie').click();
  await page.getByLabel('Commercial use').uncheck();
  await page.getByText('Check price for all dialogue').click();
  await page.getByText('Approve up to 5 credits').click({ timeout: 5000 });
  await expect(
    page
      .getByRole('combobox', { name: 'Voice', exact: true })
      .locator('option'),
  ).toHaveCount(3, { timeout: 9000 });
  await page
    .getByRole('combobox', { name: 'Video', exact: true })
    .selectOption({ index: 1 });
  await page
    .getByRole('combobox', { name: 'Voice', exact: true })
    .selectOption({ index: 1 });
  await page.getByText('Check price to match speech').click();
  await page.getByText('Approve up to 4 credits').click({ timeout: 5000 });
  const synced = page.getByLabel('Matched speech version');
  await expect(synced.locator('option')).toHaveCount(2, { timeout: 9000 });
  await synced.selectOption({ index: 1 });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({
      path: 'test-results/assembly' + width + '.png',
      fullPage: true,
    });
  }
  await page.getByText('I approve this edit', { exact: false }).click();
  await page.getByText('Make movie with captions', { exact: false }).click();
  await page.getByText('Track and download').click();
  await expect(
    page.getByText('Ready · 1/1 scenes', { exact: false }),
  ).toBeVisible({ timeout: 9000 });
  for (const ext of ['MP4', 'SRT']) {
    const saving = page.waitForEvent('download');
    await page
      .locator('.record .wrap > div')
      .filter({ hasText: ext })
      .getByRole('button')
      .click({ timeout: 4000 });
    expect((await saving).suggestedFilename()).toContain(ext.toLowerCase());
  }
  await page.goto('/studio?new');
  await page
    .getByLabel('Your story', { exact: true })
    .fill(
      'Day 2\nLocation: Market\nMira: The key is here.\nDay 1\nLocation: Kitchen\nEli: Take it.',
    );
  await page.getByText('Set up my story · Free').click();
  await page.getByText('Use these characters').click();
  await page.getByText('Continue to scenes').click();
  await page.getByText('Save scenes').click();
  await expect(page.getByText('Approve scenes')).toBeVisible({
    timeout: 12000,
  });
  await page.reload();
  await page.getByText(/^Story order/).click();
  await expect(page.getByText(/Day 1 · Scene 2/)).toBeVisible();
  await expect(page.getByText(/Day 2 · Scene 1/)).toBeVisible();
  await page.getByText('Approve scenes').click();
  await expect(page.getByText(/Approved ·/)).toBeVisible();
});
