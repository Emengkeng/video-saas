import { test, expect, type Page } from '@playwright/test';
import {
  sample,
  example,
  type Series,
  type Board,
  type Take,
} from '../src/pages/studio/studio';

const id = 'a'.repeat(24),
  board = 'b'.repeat(24);
async function setup(page: Page, role = 'owner', theme = 'dark') {
  const events = {
    confirmed: 0,
    quotes: 0,
    fail: false,
    deny: false,
    large: false,
    previous: false,
  };
  let series: Series = { ...sample, id };
  let job: Board = {
    id: board,
    approved: true,
    status: 'completed',
    revision: 'revision',
    story: { ...example, series },
    board: {
      seconds: 14,
      shots: example.shots.map((s, i) => ({
        ...s,
        start: [0, 4, 10][i],
        revision: 'b5708ab2',
      })),
    },
  };
  const takes: Take[] = [];
  await page.addInitScript(() =>
    localStorage.setItem('lastsaas_access_token', 'test'),
  );
  await page.route('https://fonts.googleapis.com/**', (r) => r.abort());
  await page.route(/\/\/localhost:4280\/api\//, async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname.slice(4);
    const send = (json: unknown, status = 200) =>
      route.fulfill({ json, status });
    if (path === '/bootstrap/status') return send({ initialized: true });
    if (path === '/auth/me')
      return send({
        user: {
          id: 'u',
          displayName: 'Mira',
          email: 'director@example.invalid',
          themePreference: theme,
        },
        memberships: [
          { tenantId: 'a', tenantName: 'Lantern House', role, isRoot: false },
        ],
      });
    if (path === '/branding')
      return send({
        appName: 'Lantern',
        navItems: [],
        logoMode: 'text',
        primaryColor: '#cc4400',
      });
    if (path === '/exports') return send([]);
    if (path === '/series') {
      expect(req.headers()['x-tenant-id']).toBe('a');
      if (events.deny) return send({}, 403);
      if (events.fail) return send({}, 503);
      if (req.method() === 'POST') {
        series = { ...req.postDataJSON(), id };
        return send(series, 201);
      }
      return send({
        environment: 'simulate',
        available: 10000 - events.confirmed * 8,
        series: events.previous
          ? [{ _id: id, title: 'Borrowed Light', created: '2026-12-21' }]
          : [],
        jobs: events.large
          ? Array.from({ length: 200 }, (_, i) => ({
              _id: i.toString(16).padStart(24, '0'),
              story: { series: { title: 'Lantern'.repeat(27) } },
              mode: 'storyboard',
              updated: '2026-12-20',
              status: 'completed',
            }))
          : [],
        takes,
      });
    }
    if (path === '/series/' + id) return send(series);
    if (path.endsWith('/storyboards')) {
      const body = req.postDataJSON();
      expect(body.shots).toEqual(example.shots);
      expect(series.cast[0].description).toContain('scarf');
      job = { ...job, story: { ...body, series }, approved: false };
      return send(job, 202);
    }
    if (path === '/productions/' + board) return send(job);
    if (path.endsWith('/approve')) {
      job.approved = true;
      return send(job);
    }
    if (path === '/generation/quotes') {
      const body = req.postDataJSON();
      expect(body.shot).toBe(1);
      expect(body.board).toBe(board);
      expect(body.commercial).toBe(true);
      expect(req.headers()['idempotency-key']).toBeTruthy();
      events.quotes++;
      return send({
        id: 'quote' + events.quotes,
        environment: 'simulate',
        status: 'quoted',
        reservationCredits: 15,
        expiresAt: new Date(Date.now() + 600000).toISOString(),
        routes: [
          { id: 'a', model: 'flux-schnell', credits: 8, quality: 60 },
          {
            id: 'b',
            model: 'gemini-3.1-flash-image',
            credits: 15,
            quality: 90,
          },
        ],
      });
    }
    if (path.endsWith('/confirm')) {
      expect(req.postDataJSON()).toEqual({ credits: 15 });
      events.confirmed++;
      takes.unshift({
        _id: 'take' + events.confirmed,
        request: { board, shot: 1, kind: 'image' },
        state: 'reserved',
        charged: 0,
        ceiling: 15,
        released: 0,
      });
      return send({ status: 'reserved' });
    }
    if (path.endsWith('/output'))
      return route.fulfill({
        path: 'src/pages/studio/lantern.svg',
        contentType: 'image/svg+xml',
      });
    return send({ plans: [], count: 0, bundles: [], announcements: [] });
  });
  return { events, takes };
}
const shotURL = '/studio?board=' + board + '&shot=1';
async function capture(page: Page, name: string) {
  await expect(page.locator('.studio h1')).toBeVisible();
  const violations = await page.locator('.studio').evaluate((root) => {
    const luminance = (css: string) =>
      css
        .match(/\d+/g)!
        .slice(0, 3)
        .map(Number)
        .map((x) => x / 255)
        .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
        .reduce((n, x, i) => n + x * [0.2126, 0.7152, 0.0722][i], 0);
    const issues: string[] = [];
    for (const el of root.querySelectorAll<HTMLElement>('*')) {
      if (!el.getClientRects().length || el.closest('svg')) continue;
      const style = getComputedStyle(el);
      let parent: HTMLElement | null = el;
      while (
        parent &&
        getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)'
      )
        parent = parent.parentElement;
      if (!parent) continue;
      const bg = getComputedStyle(parent).backgroundColor;
      const ratio = (color: string) => {
        const a = luminance(color),
          b = luminance(bg);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      };
      if (ratio(style.color) < 4.5)
        issues.push(el.tagName + ' ' + style.color + ' on ' + bg);
      if (
        el.matches(
          'button, a.btn, input:not([type=checkbox]), textarea, select',
        ) &&
        style.borderTopColor !== 'rgba(0, 0, 0, 0)' &&
        !el.classList.contains('primary') &&
        ratio(style.borderTopColor) < 3
      )
        issues.push('control contrast ' + el.tagName);
      if (
        el.matches(
          'button,a,select,input:not([type=checkbox]),textarea,summary,label.check',
        ) &&
        (el.offsetWidth < 44 || el.offsetHeight < 44)
      )
        issues.push(
          'target ' + el.tagName + ' ' + el.offsetWidth + 'x' + el.offsetHeight,
        );
    }
    return issues;
  });
  expect(violations).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.screenshot({
    path: 'test-results/' + name + '.png',
    fullPage: true,
  });
}
test('create, revise, quote, track, download and retake only the selected shot', async ({
  page,
}) => {
  const { events, takes } = await setup(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/dashboard');
  await page.getByRole('button', { name: /Borrowed Light/ }).click();
  await page.getByRole('button', { name: 'Start story' }).click();
  await page.getByText(/Describe the characters/).click();
  await page.getByLabel('Appearance').first().fill('Mira wears a wool scarf.');
  await page.getByText(/Describe the characters/).click();
  await page.getByText('Use these characters').click();
  await capture(page, 'quick1440');
  await page.getByText('Continue to scenes').click();
  await capture(page, 'scenes1440');
  await page.getByText('Save scenes').click();
  page.on('dialog', (dialog) => dialog.accept());
  await page.getByText('Approve scenes').click();
  await page.getByLabel('Next scene').click();
  await expect(page.getByLabel('Current scene')).toHaveValue('1');
  const review = page.getByRole('button', { name: 'Check price' });
  await review.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#price-title')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(review).toBeFocused();
  expect(events.confirmed).toBe(0);
  await review.click();
  await capture(page, 'quote1440');
  await expect(page.locator('.studio')).not.toContainText(
    /flux-schnell|provider|route|model/i,
  );
  await page.getByText('Approve picture for up to 15 credits').click();
  await expect(page.getByText('Picture · Starting')).toBeVisible();
  Object.assign(takes[0], {
    state: 'settled',
    charged: 8,
    released: 7,
    selected: { model: 'flux-schnell' },
    output: 'image.png',
  });
  await expect(page.getByText('Picture · Ready')).toBeVisible();
  await expect(
    page.getByRole('img', { name: 'Selected scene preview' }),
  ).toBeVisible();
  await capture(page, 'stage1440');
  const download = page.waitForEvent('download');
  await page.getByText('Download').click();
  expect((await download).suggestedFilename()).toBe('take1-image.png');
  await page.reload();
  await page.getByText('Check price').click();
  await page.getByText('Approve picture for up to 15 credits').click();
  await expect(page.getByText('Picture · Starting')).toBeVisible();
  expect(events.confirmed).toBe(2);
  await page.getByText('Edit story').click();
  await expect(page.getByLabel('Appearance').first()).toHaveValue(
    'Mira wears a wool scarf.',
  );
});
test('phone and intermediate widths, recovery and denied state', async ({
  page,
}) => {
  const { events, takes } = await setup(page, 'owner', 'light');
  takes.push({
    _id: 'take1',
    request: { board, shot: 1, kind: 'image' },
    state: 'settled',
    charged: 8,
    ceiling: 15,
    released: 7,
    output: 'image.png',
    selected: { model: 'flux-schnell' },
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(shotURL);
  await expect(
    page.getByRole('img', { name: 'Selected scene preview' }),
  ).toBeVisible();
  for (const width of [390, 768, 960, 720, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await capture(page, 'stage' + width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByText('Check price').click();
  await capture(page, 'quote390');
  await page.getByText('Cancel').click();
  events.fail = true;
  await page.getByLabel('Refresh studio').click();
  await expect(page.getByRole('alert')).toContainText('last verified');
  events.fail = false;
  await page.getByLabel('Refresh studio').click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  events.deny = true;
  await page.getByLabel('Refresh studio').click();
  await expect(page.getByRole('alert')).toContainText('access');
  await expect(page.getByText('Borrowed Light')).toHaveCount(0);
});
test('member can inspect without a price action', async ({ page }) => {
  const { events } = await setup(page, 'user');
  await page.goto(shotURL);
  await expect(page.getByText('Only an owner', { exact: false })).toBeVisible();
  await expect(page.getByText('Check price')).toHaveCount(0);
  events.large = true;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/studio');
  await expect(page.getByText('Open story')).toHaveCount(200);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test('reopen an existing plan for manual review', async ({ page }) => {
  const { takes } = await setup(page);
  takes.push({
    _id: 'plan',
    state: 'settled',
    request: { kind: 'plan', shot: 0, series: id },
    charged: 4,
    released: 0,
    ceiling: 4,
    output: 'plan.json',
  });
  await page.route('**/api/generation/plan/output', (route) =>
    route.fulfill({ json: { provider: 'manual', ...example } }),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/studio?series=' + id);
  await page.getByText('Review generated plan').click();
  await expect(
    page.getByRole('textbox', { name: 'Your story', exact: true }),
  ).toHaveValue(example.script);
  await expect(page.getByRole('textbox', { name: 'Dialogue' })).toHaveValue(
    'Keep it burning.',
  );
  await page.getByText('Edit characters and locations').click();
  await capture(page, 'quick390');
});
test('beginner can start from plain text on a phone without paying', async ({
  page,
}) => {
  const { events } = await setup(page);
  await page.goto('/dashboard');
  for (const width of [1440, 320, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(
      page.getByRole('button', { name: 'Start story' }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: 'test-results/home' + width + '.png' });
  }
  await page.getByLabel('Open menu').click();
  await expect(page.getByRole('dialog').getByText('My stories')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Script', exact: true }).click();
  await page
    .getByLabel('Your script')
    .fill('Nia wakes up.\n\nShe sees the sea.');
  await page.getByRole('button', { name: 'Start story' }).click();
  await page.getByText('Customize cast, world and objects').click();
  await page.getByLabel('Character name').fill('Nía Belle');
  await page.getByLabel('Location name').fill('La Côte');
  await expect(page.locator('.studio')).not.toContainText(
    /voice1| ID|model|provider|character_/,
  );
  await page.getByText('Use these characters').click();
  await page.getByText('Continue to scenes').click();
  await expect(page.getByLabel('What happens?').nth(1)).toHaveValue(
    'She sees the sea.',
  );
  await page
    .getByText(/^Scene details/)
    .first()
    .click();
  await expect(
    page.getByText('Nía Belle', { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page
      .getByRole('combobox', { name: 'Location', exact: true })
      .first()
      .locator('option:checked'),
  ).toHaveText('La Côte');
  expect(events.quotes + events.confirmed).toBe(0);
});

test('review cast, choose and customize a look, then save a group without a voice', async ({
  page,
}) => {
  const { events } = await setup(page);
  await page.goto('/dashboard');
  await page
    .getByLabel('Your story idea')
    .fill('Nía: Keep the lights on.\nEli: I will.\n\nThe guests arrive.');
  await page.getByRole('button', { name: 'Start story' }).click();
  await page.getByText('Customize cast, world and objects').click();
  await expect(page.getByLabel('Character name')).toHaveCount(3);
  const open = page.getByRole('button', { name: 'Choose look for Nía' });
  await open.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.getByRole('combobox', { name: 'Age group' }).selectOption('adult');
  await dialog.locator('.gallery button').nth(2).click();
  for (const width of [1440, 390, 320, 720]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(dialog).toBeVisible();
    expect(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBeTruthy();
    await page.screenshot({ path: 'test-results/portraits' + width + '.png' });
  }
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await open.click();
  await dialog.getByText('Customize').click();
  await dialog.getByLabel('Age group').selectOption('adult');
  await dialog.getByLabel('Hairstyle').selectOption('coils');
  await dialog.getByLabel('Clothing color').selectOption('rose');
  await dialog.getByLabel('Glasses').check();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({ path: 'test-results/custom' + width + '.png' });
  }
  await dialog.getByText('Use this look').click();
  await page.getByLabel(/Story notes/).fill('Rain until sunrise');
  await page.getByText('Use these characters').click();
  const save = page.waitForRequest(
    (r) => r.method() === 'POST' && r.url().endsWith('/api/series'),
  );
  await page.getByText('Continue to scenes').click();
  const body = (await save).postDataJSON();
  expect(body.notes).toBe('Rain until sunrise');
  expect(body.cast[0].look).toMatchObject({
    age: 'adult',
    hair: 'coils',
    outfit: 'rose',
    glasses: true,
  });
  expect(body.cast[2].role).toBe('crowd');
  expect(body.cast[2].voice).toBeUndefined();
  await expect(page.getByRole('textbox', { name: 'Dialogue' })).toHaveCount(2);
  expect(events.confirmed + events.quotes).toBe(0);
});

test('reuse an earlier character after a failed load and keep manual changes on rescan', async ({
  page,
}) => {
  const { events } = await setup(page);
  events.previous = true;
  await page.goto('/studio?new');
  await page.getByLabel('Your story', { exact: true }).fill('Nia walks home.');
  await page.getByRole('button', { name: 'Find characters' }).click();
  await expect(page.getByLabel('Character name')).toHaveValue('Nia');
  await page.getByRole('button', { name: 'Add character' }).click();
  await page.getByLabel('Choose look for new character').click();
  const dlg = page.getByRole('dialog');
  await dlg.getByText('My stories').click();
  await page.route(
    '**/api/series/' + id,
    (r) => r.fulfill({ status: 503, json: {} }),
    { times: 1 },
  );
  await dlg.getByRole('combobox').selectOption(id);
  await dlg.getByRole('button', { name: 'Try again' }).click();
  page.on('dialog', (d) => d.accept());
  await dlg.getByRole('button', { name: 'Copy Mira' }).click();
  await page.getByRole('button', { name: 'Find characters' }).click();
  await expect(page.getByLabel('Character name')).toHaveCount(2);
  await expect(page.getByLabel('Character name').last()).toHaveValue('Mira');
  expect(events.quotes).toBe(0);
});
test('set a world, connect family and carry a prop into another scene', async ({
  page,
}) => {
  const { events } = await setup(page);
  events.previous = true;
  await page.goto('/studio?new');
  await page.getByText('Try an example').click();
  const section = (name: string) =>
    page
      .locator('summary')
      .filter({ hasText: new RegExp('^' + name) })
      .first();
  await section('Story world').click();
  const world = page.locator('details.design').first();
  await world.getByLabel('Place', { exact: true }).fill('Buea, Cameroon');
  await world.getByLabel('Time period').fill('Present day');
  await world.getByLabel('Languages').fill('English and French');
  await world
    .getByLabel('Culture and everyday details')
    .fill('A market below the mountain. Rain on metal roofs.');
  await world.getByRole('combobox').selectOption('Watercolor');
  for (const width of [1440, 390, 320, 768]) {
    await page.setViewportSize({ width, height: 900 });
    await capture(page, 'world' + width);
  }
  await section('Story world').click();
  await section('Relationships').click();
  await page.getByText('Add relationship').click();
  await page
    .getByRole('combobox', { name: 'Relationship', exact: true })
    .selectOption('adoptive parent');
  await section('Objects').click();
  await page.getByText('Add object').click();
  await page.getByLabel('Object name').fill('Lantern');
  await section('Reuse from another story').click();
  await page.getByRole('combobox', { name: 'Source story' }).selectOption(id);
  await page.getByText('Copy location · Pass').click();
  await page.getByLabel('Location name').last().fill('Market');
  await page.getByText('Use these characters').click();
  await page.getByText('Continue to scenes').click();
  await page.getByText('Looks and objects').first().click();
  const holders = page.getByRole('combobox', { name: 'Who has Lantern?' });
  await holders.first().selectOption('Mira');
  await page.getByText('Looks and objects').nth(1).click();
  await page.getByText('Copy from previous scene').first().click();
  await expect(holders.nth(1)).toHaveValue('Mira');
  await holders.nth(1).selectOption('Eli');
  await expect(page.locator('.cues').nth(1)).toContainText('Eli holds Lantern');
  await expect(page.locator('.cues').first()).toContainText(
    'Mira is adoptive parent of Eli',
  );
  await expect(page.locator('.cues').first()).toContainText(
    'Mira holds Lantern',
  );
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await capture(page, 'choices' + width);
  }
  expect(events.quotes).toBe(0);
});
test('review a flashback without changing screen order', async ({ page }) => {
  await setup(page);
  await page.goto('/studio?new');
  await page.getByText('Try an example').click();
  await page.getByText('Use these characters').click();
  await page.getByText('Continue to scenes').click();
  await page
    .getByText(/^Story time/)
    .first()
    .click();
  await page.getByLabel('Day in the story').first().fill('2');
  await page.getByText('Add a fact').first().click();
  await page.getByLabel('What changes?').first().selectOption('use');
  await page
    .getByLabel('Fact', { exact: true })
    .fill('The lantern opens the gate');
  await page.getByText(/^Story order/).click();
  await expect(page.getByText(/before learning it/)).toBeVisible();
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await capture(page, 'review' + width);
  }
  await page.getByText('Mark as learned here').click();
  await expect(page.getByText('Checks passed')).toBeVisible();
  await expect(page.getByText(/knows The lantern opens/)).toBeVisible();
});

test('guided setup is editable and reversible before saving', async ({
  page,
}) => {
  const { events } = await setup(page);
  await page.goto('/studio?new');
  const script =
    'Day 2\nEXT. Market\nMira: The letter is gone.\nEli: Look under the lamp.\nDay 1\nINT. Kitchen\nMira opens the letter.';
  await page.getByLabel('Your story', { exact: true }).fill(script);
  await page.getByLabel('Character name').first().fill('Original');
  page.on('dialog', (d) => d.accept());
  const start = page.getByText('Set up my story · Free');
  await start.click();
  await page.getByText('Back to writing').click();
  await expect(page.getByLabel('Character name').first()).toHaveValue(
    'Original',
  );
  await start.click();
  await page.getByLabel('Main character').fill('Míra');
  await page.getByLabel('Story title').fill('The Missing Letter');
  await page.getByLabel('Visual style').selectOption('Watercolor');
  await expect(page.getByText(/Míra —/)).toBeVisible();
  for (const width of [390, 1440, 768, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await capture(page, 'guide' + width);
  }
  await page.getByText('Use these characters').click();
  const saved = page.waitForRequest(
    (r) => r.method() === 'POST' && r.url().endsWith('/api/series'),
  );
  await page.getByText('Continue to scenes').click();
  expect((await saved).postDataJSON().world.style).toBe('Watercolor');
  await expect(
    page.getByRole('textbox', { name: 'Dialogue', exact: true }).first(),
  ).toHaveValue('The letter is gone.');
  await expect(page.getByLabel('What happens?').first()).toHaveValue(
    'Míra speaks.',
  );
  expect(events.quotes).toBe(0);
});
