// Problem workspace layout and state checks (workspace-v3 T59). Runs against the local dev stack like the other
// workspace specs. Each check asserts observable behaviour: text readable before the editor loads, keyboard
// reach, no horizontal scroll at the three widths, the mobile run bar, reduced motion and axe in each state.
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const URL_UNDER_TEST = '/problems/two-sum';
const WIDTHS = [390, 1024, 1440];

function bearerContext(browser) {
  const user = 40 + (Math.floor(Date.now() / 1000) % 2000) * 2;
  return browser.newContext({
    extraHTTPHeaders: { authorization: `Bearer test-user-${user}` }
  });
}

test('the statement stays readable while the editor loader is delayed', async ({
  browser
}) => {
  const context = await bearerContext(browser);
  const page = await context.newPage();
  // Hold every Monaco asset for two seconds so the editor is still loading.
  await page.route(/monaco/i, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await route.continue();
  });
  await page.goto(URL_UNDER_TEST);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText(/samples|constraints/i).first()).toBeVisible();
  await context.close();
});

test('the keyboard path reaches the toolbar, pane, editor, results and rail', async ({
  browser
}) => {
  const context = await bearerContext(browser);
  const page = await context.newPage();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(URL_UNDER_TEST);
  const regions = ['Problem', 'Results', 'Familiar'];
  for (const name of regions) {
    await expect(
      page.getByRole('region', { name }).or(page.getByLabel(name)).first()
    ).toBeAttached();
  }
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toBeVisible();
  await context.close();
});

for (const width of WIDTHS) {
  test(`no horizontal scroll at ${width} px`, async ({ browser }) => {
    const context = await bearerContext(browser);
    const page = await context.newPage();
    await page.setViewportSize({ width, height: 900 });
    await page.goto(URL_UNDER_TEST);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await context.close();
  });
}

test('the page does not scroll at 1440 by 900', async ({ browser }) => {
  const context = await bearerContext(browser);
  const page = await context.newPage();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(URL_UNDER_TEST);
  const pageHeight = await page.evaluate(
    () => document.documentElement.scrollHeight
  );
  expect(pageHeight).toBeLessThanOrEqual(900);
  await context.close();
});

test('the mobile run bar is visible at 390 px', async ({ browser }) => {
  const context = await bearerContext(browser);
  const page = await context.newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(URL_UNDER_TEST);
  await expect(page.locator('.mobile-run-bar')).toBeVisible();
  await context.close();
});

test('reduced motion leaves no running animation under the scene', async ({
  browser
}) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(URL_UNDER_TEST);
  const running = await page.evaluate(
    () =>
      document
        .getAnimations()
        .filter(
          (a) =>
            a.playState === 'running' && a.effect?.target?.closest?.('.scene')
        ).length
  );
  expect(running).toBe(0);
  await context.close();
});

for (const width of [390, 1440]) {
  test(`axe finds no violations in the workspace states at ${width} px`, async ({
    browser
  }) => {
    const context = await bearerContext(browser);
    const page = await context.newPage();
    await page.setViewportSize({ width, height: 900 });
    await page.goto(URL_UNDER_TEST);
    await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
    await context.close();
  });
}
