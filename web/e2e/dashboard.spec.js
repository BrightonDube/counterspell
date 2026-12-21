// Dashboard smoke path (dashboard-fsrs T10; DASH-1, DASH-7, DASH-8, DASH-9).
// Runs against `counterspell-testserver`: the production router, real Postgres and the built
// static site, with a SCRIPTED judge that passes every run. These tests check the dashboard
// read path and its states, not judging. Users are `Bearer test-user-N`.
import { expect, test } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:5198';

// The fixture seeds 4096 users. Slots of 2 users advance each second so a rerun inside the
// 600 s per-user run window never reuses a spent user (same scheme as run-session.axum.test.ts).
const SLOTS = 2000;
const firstUser = 9 + (Math.floor(Date.now() / 1000) % SLOTS) * 2;
const OWNER = firstUser;
const OTHER = firstUser + 1;

/** A browser context that signs in as one fixture user on every request. */
async function asUser(browser, number) {
  return browser.newContext({
    baseURL: BASE_URL,
    extraHTTPHeaders: { authorization: `Bearer test-user-${number}` }
  });
}

/** Submits through the real API and waits for the run to finish accepted. */
async function submitAccepted(context, code) {
  const created = await context.request.post('/api/runs', {
    headers: { 'Idempotency-Key': `e2e-${Date.now()}-${Math.random()}` },
    data: { problem: 'two-sum', lang: 'python', code, mode: 'submit' }
  });
  expect(created.status()).toBe(202);
  const { run_id: runId } = await created.json();
  await expect
    .poll(
      async () => {
        const response = await context.request.get(`/api/runs/${runId}`);
        const body = await response.json();
        return body.terminal ? body.verdict : 'running';
      },
      { timeout: 20_000 }
    )
    .toBe('accepted');
  return runId;
}

test('an owner sees real counts and no other user sees them or the code', async ({
  browser
}) => {
  const canary = `canary_${Math.random().toString(36).slice(2)}`;
  const owner = await asUser(browser, OWNER);
  await submitAccepted(
    owner,
    `# ${canary}\ndef two_sum(nums, target):\n    return [0, 1]\n`
  );

  const ownerPage = await owner.newPage();
  await ownerPage.goto('/dashboard');
  const summary = ownerPage.locator(
    'section[aria-label="Dashboard statistics"]'
  );
  await expect(summary).toBeVisible();
  // test-change: DSH-1 (v3 layout: the stats strip replaced the practice summary; labels follow it)
  await expect(summary).toContainText('Spells solved');
  await expect(summary.locator('p.stat-value').first()).toHaveText(
    /^1 \/ \d+$/
  );
  // test-change: DSH-1 (the one-year heatmap now carries a visually hidden "accepted solutions"
  // description, so a bare getByText matched that first; check the visible verdict in Recent submissions)
  await expect(
    ownerPage
      .getByRole('region', { name: 'Recent submissions' })
      .getByText('Accepted', { exact: true })
      .first()
  ).toBeVisible();
  await expect(ownerPage.getByText('No practice yet')).toHaveCount(0);
  // DR-5: recent submissions list outcomes, never source code.
  await expect(ownerPage.locator('body')).not.toContainText(canary);

  const other = await asUser(browser, OTHER);
  const otherPage = await other.newPage();
  await otherPage.goto('/dashboard');
  await expect(
    otherPage.getByRole('heading', { name: 'No practice yet' })
  ).toBeVisible();
  await expect(otherPage.locator('body')).not.toContainText(canary);

  await owner.close();
  await other.close();
});

test('a failed dashboard request shows the retry state and recovers', async ({
  browser
}) => {
  const context = await asUser(browser, OTHER);
  const page = await context.newPage();
  // The server-side 503 for a failed database read is covered by Rust tests. Here the
  // browser's reaction to that response is checked by answering the request at the network edge.
  await page.route('**/api/dashboard', (route) =>
    route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ code: 'unavailable', message: 'try later' })
    })
  );
  await page.goto('/dashboard');
  await expect(page.getByRole('alert')).toContainText('Try again in a moment');
  await page.unroute('**/api/dashboard');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(
    page.getByRole('heading', { name: 'No practice yet' })
  ).toBeVisible();
  await context.close();
});

test('both practice actions fit above the stats on an empty mobile dashboard', async ({
  browser
}) => {
  const context = await asUser(browser, OTHER);
  const page = await context.newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dashboard');
  await expect(
    page.getByRole('heading', { name: 'No practice yet' })
  ).toBeVisible();
  const hero = page.locator('.dashboard-hero');
  const stats = await page
    .getByRole('region', { name: 'Dashboard statistics' })
    .boundingBox();
  expect(stats).not.toBeNull();
  for (const action of [
    hero.locator('.hero-actions a'),
    hero.getByRole('button', { name: 'Random unsolved' })
  ]) {
    await expect(action).toBeVisible();
    const box = await action.boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(stats.y);
    expect(box.y + box.height).toBeLessThanOrEqual(844);
  }
  await context.close();
});

test('without a session the dashboard asks the visitor to sign in', async ({
  page
}) => {
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
});

test('the deterministic comparison fixture keeps stable baseline counts', async ({
  browser
}) => {
  const context = await asUser(browser, 4089);
  const page = await context.newPage();
  await page.goto('/dashboard');

  const summary = page.locator('section[aria-label="Dashboard statistics"]');
  await expect(summary.locator('p.stat-value').nth(0)).toHaveText(/^1 \/ \d+$/);
  await expect(summary.locator('p.stat-value').nth(1)).toContainText('2');
  await expect(summary.locator('p.stat-value').nth(2)).toHaveText('2');

  // DR-3/DR-7: vertical arrows move through weekdays in the visual Monday-Sunday grid.
  const today = page.locator('button[aria-label*="today"]').first();
  await today.focus();
  const todayLabel = await today.getAttribute('aria-label');
  const todayText = todayLabel.match(/^\d{4}-\d{2}-\d{2}/)[0];
  const previous = new Date(`${todayText}T00:00:00Z`);
  previous.setUTCDate(previous.getUTCDate() - 1);
  const previousText = previous.toISOString().slice(0, 10);
  await page.keyboard.press('ArrowUp');
  const focusedLabel = await page.locator(':focus').getAttribute('aria-label');
  expect(focusedLabel?.startsWith(previousText)).toBe(true);
  await context.close();
});

test('an in-progress run is visible without inventing a judged outcome', async ({
  browser
}) => {
  const context = await asUser(browser, 4091);
  const page = await context.newPage();
  await page.goto('/dashboard');

  const summary = page.locator('section[aria-label="Dashboard statistics"]');
  await expect(summary).toContainText('Spells solved');
  const recent = page.getByRole('region', { name: 'Recent submissions' });
  await expect(recent).toContainText('Running');
  await expect(recent).toContainText('Two Sum');
  await expect(recent).not.toContainText('Accepted');
  await context.close();
});

for (const width of [390, 1680]) {
  test(`a populated ledger lays out seven rows at ${width}px`, async ({
    browser
  }) => {
    const context = await asUser(browser, 4090);
    const page = await context.newPage();
    await page.setViewportSize({ width, height: 950 });
    await page.goto('/dashboard');
    const grid = page.getByRole('grid', { name: /Practice by day/ });
    await expect(grid).toBeVisible();

    for (const [range, size] of [
      ['3 months', 21],
      ['6 months', 21],
      ['1 year', 11]
    ]) {
      await page.getByRole('radio', { name: range }).click();
      const layout = await grid.evaluate((element) => {
        const cells = [...element.querySelectorAll('button.cell')].map((cell) =>
          cell.getBoundingClientRect()
        );
        return {
          rows: new Set(cells.map((cell) => cell.top)).size,
          first: cells[0].toJSON(),
          nextDay: cells[1].toJSON(),
          nextWeek: cells[7].toJSON()
        };
      });
      expect(layout.rows).toBe(7);
      expect(layout.first.width).toBe(size);
      expect(layout.first.height).toBe(size);
      expect(layout.first.x).toBe(layout.nextDay.x);
      expect(layout.first.y).toBe(layout.nextWeek.y);
      expect(layout.nextWeek.x).toBeGreaterThan(layout.first.x);
    }
    const art = await page.locator('.hero-art').boundingBox();
    // test-change: DSH-1 (the pumpkin left the dashboard hero by owner decision on 3 Dec 2026; the
    // wraith is the creature in the art zone now, and it must still sit inside the art box)
    const creature = await page.locator('.hero-art .wraith').boundingBox();
    expect(creature.y).toBeGreaterThanOrEqual(art.y);
    expect(creature.y + creature.height).toBeLessThanOrEqual(
      art.y + art.height
    );
    await context.close();
  });
}

test('the one-year heatmap and extensive history remain usable on mobile', async ({
  browser
}) => {
  const context = await asUser(browser, 4090);
  const page = await context.newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dashboard');

  await page.getByRole('radio', { name: '1 year' }).click();
  await expect(page.getByRole('radio', { name: '1 year' })).toHaveAttribute(
    'data-state',
    'on'
  );
  await expect(
    page.getByText(
      /active days in the selected 12-month range\. Dates use UTC\./
    )
  ).toBeVisible();
  const intensityCounts = await page.evaluate(() => ({
    one: document.querySelectorAll('button.cell[data-intensity="1"]').length,
    two: document.querySelectorAll('button.cell[data-intensity="2"]').length,
    three: document.querySelectorAll('button.cell[data-intensity="3"]').length,
    four: document.querySelectorAll('button.cell[data-intensity="4"]').length
  }));
  // DR-3: browser evidence must exercise varied distinct-problem intensity, not one repeated problem.
  expect(intensityCounts.one).toBeGreaterThan(0);
  expect(intensityCounts.two).toBeGreaterThan(0);
  expect(intensityCounts.three).toBeGreaterThan(0);
  expect(intensityCounts.four).toBeGreaterThan(0);
  const pageWidth = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth
  }));
  expect(pageWidth.scrollWidth).toBeLessThanOrEqual(pageWidth.clientWidth + 1);

  const heatmapScroll = await page.evaluate(() => {
    const scroller = document.querySelector(
      'section[aria-labelledby="ledger-title"] .ledger-scroll'
    );
    const today = document.querySelector('button[aria-label*="today"]');
    const scrollerBox = scroller.getBoundingClientRect();
    const todayBox = today.getBoundingClientRect();
    return {
      scrollWidth: scroller.scrollWidth,
      clientWidth: scroller.clientWidth,
      scrollLeft: scroller.scrollLeft,
      scrollerRight: scrollerBox.right,
      todayRight: todayBox.right
    };
  });
  expect(heatmapScroll.scrollWidth).toBeGreaterThan(heatmapScroll.clientWidth);
  expect(
    heatmapScroll.scrollLeft + heatmapScroll.clientWidth
  ).toBeGreaterThanOrEqual(heatmapScroll.scrollWidth - 1);
  expect(heatmapScroll.todayRight).toBeLessThanOrEqual(
    heatmapScroll.scrollerRight + 1
  );

  await page.getByText('List active days').click();
  await expect(
    page.locator('details li', { hasText: 'distinct problem' }).first()
  ).toBeVisible();

  await page.goto('/dashboard/submissions');
  await expect(page.locator('ol li')).toHaveCount(25);
  await page.getByRole('button', { name: 'Load older submissions' }).click();
  await expect(page.locator('ol li')).toHaveCount(50);
  await expect(page.getByText(/Run · python/).first()).toBeVisible();
  await expect(page.getByText(/Submit · python/).first()).toBeVisible();
  await context.close();
});

test('the heatmap never widens the page on a mobile viewport', async ({
  browser
}) => {
  // test-change: DSH-1 (Requirement 20.7 is a page-level rule: no horizontal page scroll at 390 px.
  // Requirement 2.2 defaults the ledger to 3 months below 768 px, and at 21 px cells that range is wider than
  // a 390 px screen. The ledger's own scroller may therefore overflow; the page must not.)
  const context = await asUser(browser, 4090);
  const page = await context.newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dashboard');
  await page.waitForLoadState('networkidle');
  const scroller = page
    .locator('section[aria-labelledby="ledger-title"]')
    .locator('.ledger-scroll');
  const pageWidth = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth
  }));
  expect(pageWidth.scroll).toBeLessThanOrEqual(pageWidth.inner);
  await expect(scroller).toBeVisible();
  const alignment = await page.evaluate(() => {
    const section = document.querySelector(
      'section[aria-labelledby="ledger-title"]'
    );
    const firstVisibleLabel = [...section.querySelectorAll('.month')].find(
      (label) => label.getClientRects().length > 0
    );
    const firstCell = section.querySelector('button.cell');
    return {
      labelX: firstVisibleLabel.getBoundingClientRect().x,
      cellX: firstCell.getBoundingClientRect().x
    };
  });
  // DR-3: month labels sit over heatmap week columns, not over the weekday axis gutter.
  expect(alignment.labelX).toBeGreaterThanOrEqual(alignment.cellX - 1);
  await context.close();
});

test('the default heatmap initializes at the latest end when a narrow mobile viewport overflows', async ({
  browser
}) => {
  const context = await asUser(browser, 4090);
  const page = await context.newPage();
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/dashboard');
  await page.waitForLoadState('networkidle');

  const heatmapScroll = await page.evaluate(() => {
    const scroller = document.querySelector(
      'section[aria-labelledby="ledger-title"] .ledger-scroll'
    );
    const today = document.querySelector('button[aria-label*="today"]');
    const scrollerBox = scroller.getBoundingClientRect();
    const todayBox = today.getBoundingClientRect();
    return {
      scrollWidth: scroller.scrollWidth,
      clientWidth: scroller.clientWidth,
      scrollLeft: scroller.scrollLeft,
      scrollerRight: scrollerBox.right,
      todayRight: todayBox.right
    };
  });
  // DR-3/DR-7: if a narrow mobile viewport cannot fit six months, the initial position
  // still prioritises current practice instead of stranding the learner at old history.
  expect(heatmapScroll.scrollWidth).toBeGreaterThan(heatmapScroll.clientWidth);
  expect(
    heatmapScroll.scrollLeft + heatmapScroll.clientWidth
  ).toBeGreaterThanOrEqual(heatmapScroll.scrollWidth - 1);
  expect(heatmapScroll.todayRight).toBeLessThanOrEqual(
    heatmapScroll.scrollerRight + 1
  );
  await context.close();
});

// dashboard-grimoire-v3 T72: no horizontal page scroll, keyboard order, arrow keys and reduced motion
// (requirements 20.7, 4.2, 23.3).
for (const width of [390, 1024, 1440]) {
  test(`dashboard has no horizontal page scroll at ${width} px`, async ({
    browser
  }) => {
    const context = await asUser(browser, OWNER);
    const page = await context.newPage();
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      inner: window.innerWidth
    }));
    expect(widths.scroll).toBeLessThanOrEqual(widths.inner);
    await context.close();
  });
}

test('keyboard tab order moves down the page', async ({ browser }) => {
  const context = await asUser(browser, OWNER);
  const page = await context.newPage();
  await page.goto('/dashboard');
  await page.waitForLoadState('networkidle');
  const tops = [];
  for (let step = 0; step < 12; step += 1) {
    await page.keyboard.press('Tab');
    // test-change: DSH-1 (compare document positions, not viewport positions: focusing a control scrolls the
    // page, so its viewport top can drop while its place in the reading order moves down.)
    const top = await page.evaluate(() => {
      const box = document.activeElement?.getBoundingClientRect();
      return box ? box.top + window.scrollY : 0;
    });
    tops.push(top);
  }
  // Focus never jumps back above the element it was on, so the top edge never decreases by more than a row.
  for (let i = 1; i < tops.length; i += 1) {
    expect(tops[i]).toBeGreaterThanOrEqual(tops[i - 1] - 80);
  }
  await context.close();
});

test('arrow keys move focus across the candle ledger cells', async ({
  browser
}) => {
  const context = await asUser(browser, OWNER);
  // The ledger only renders cells once the user has activity, so this test submits first.
  await submitAccepted(
    context,
    'def two_sum(nums, target):\n    return [0, 1]\n'
  );
  const page = await context.newPage();
  await page.goto('/dashboard');
  await page.waitForLoadState('networkidle');
  const cells = page.locator('button.cell');
  await cells.first().focus();
  await page.keyboard.press('ArrowRight');
  const after = await page.evaluate(() => document.activeElement?.className);
  expect(after).toContain('cell');
  expect(
    await page.evaluate(() =>
      document.activeElement?.getAttribute('aria-label')
    )
  ).not.toBeNull();
  await context.close();
});

test('reduced motion stops every running .scene animation on the dashboard', async ({
  browser
}) => {
  const context = await browser.newContext({
    baseURL: BASE_URL,
    reducedMotion: 'reduce',
    extraHTTPHeaders: { authorization: `Bearer test-user-${OWNER}` }
  });
  const page = await context.newPage();
  await page.goto('/dashboard');
  await page.waitForLoadState('networkidle');
  const running = await page.evaluate(() =>
    document
      .getAnimations()
      .filter((animation) => animation.effect?.target?.closest?.('.scene'))
      .map((animation) => animation.playState)
  );
  expect(running.filter((state) => state === 'running')).toEqual([]);
  await context.close();
});
