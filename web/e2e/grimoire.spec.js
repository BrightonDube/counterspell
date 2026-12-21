// Grimoire page checks (dashboard-grimoire-v3 T72; requirements 20.7, 4.2, 23.3).
// Runs against `counterspell-testserver` like the other e2e specs: the production router, real Postgres,
// the built static site and a scripted judge. Users are `Bearer test-user-N`.
import { expect, test } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:5198';
const SLOTS = 2000;
const firstUser = 9 + (Math.floor(Date.now() / 1000) % SLOTS) * 2;

/** A browser context that signs in as one fixture user on every request. */
function asUser(browser, number, reducedMotion = 'no-preference') {
  return browser.newContext({
    baseURL: BASE_URL,
    reducedMotion,
    extraHTTPHeaders: { authorization: `Bearer test-user-${number}` }
  });
}

for (const width of [390, 1024, 1440]) {
  test(`Grimoire has no horizontal page scroll at ${width} px`, async ({
    browser
  }) => {
    const context = await asUser(browser, firstUser);
    const page = await context.newPage();
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/problems');
    await page.waitForLoadState('networkidle');
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      inner: window.innerWidth
    }));
    expect(widths.scroll).toBeLessThanOrEqual(widths.inner);
    await context.close();
  });
}

test('the slash key focuses the search box', async ({ browser }) => {
  const context = await asUser(browser, firstUser);
  const page = await context.newPage();
  await page.goto('/problems');
  await page.waitForLoadState('networkidle');
  // test-change: PRB-1 — the redesigned toolbar sits at the centre of the page, so clicking the
  // body centre landed on the Difficulty select (where "/" is correctly ignored). Click the page
  // heading instead: a neutral, non-field target.
  await page.getByRole('heading', { name: 'Grimoire', level: 1 }).click();
  await page.keyboard.press('/');
  const focused = await page.evaluate(() =>
    document.activeElement?.getAttribute('type')
  );
  expect(focused).toBe('search');
  await context.close();
});

test('spell rows use the main column and are reachable above the mobile fold', async ({
  browser
}) => {
  const context = await asUser(browser, firstUser);
  const page = await context.newPage();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/problems');
  const row = page.locator('[data-row]').first();
  await expect(row).toBeVisible();
  const desktop = await row.boundingBox();
  expect(desktop?.width).toBeGreaterThan(600);
  expect(desktop?.y).toBeLessThan(900);

  await page.setViewportSize({ width: 390, height: 844 });
  const sidebar = page.locator('.sidebar-disclosure');
  await expect(sidebar).not.toHaveAttribute('open', '');
  const mobile = await row.boundingBox();
  expect(mobile?.y).toBeLessThan(844);
  await sidebar.getByText('Schools and topics', { exact: true }).click();
  await expect(sidebar).toHaveAttribute('open', '');
  await context.close();
});

test('reduced motion stops every running .scene animation on the Grimoire', async ({
  browser
}) => {
  const context = await asUser(browser, firstUser, 'reduce');
  const page = await context.newPage();
  await page.goto('/problems');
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
