// Editor recovery after a failed stylesheet download, against the production build served by
// `counterspell-testserver`. Vite's preload helper remembers every stylesheet URL it has tried, so a
// second load on the same page used to import Monaco's JS without its CSS and show an unstyled editor.
// Each check reads real computed styles; `monaco-ready` alone is not trusted.
import { expect, test } from '@playwright/test';

const EDITOR_CSS = /\/_app\/immutable\/assets\/editor\.[^/]+\.css$/;

function bearerContext(browser) {
  const user = 40 + (Math.floor(Date.now() / 1000) % 2000) * 2;
  return browser.newContext({
    extraHTTPHeaders: { authorization: `Bearer test-user-${user}` }
  });
}

/** Aborts the first `failures` requests for the editor stylesheet and counts every request for it. */
async function failEditorStylesheet(page, failures) {
  const seen = { requests: 0 };
  await page.route(EDITOR_CSS, async (route) => {
    seen.requests += 1;
    if (seen.requests <= failures) await route.abort('failed');
    else await route.continue();
  });
  return seen;
}

/** The first non-blank line of a problem's starter code in the page's default language. */
async function starterFirstLine(page, slug) {
  const response = await page.request.get(`/api/problems/${slug}`);
  expect(response.ok()).toBe(true);
  const problem = await response.json();
  const language = await page
    .getByRole('combobox', { name: /language/i })
    .inputValue();
  const starter = problem.starters?.[language] ?? '';
  const line = starter.split('\n').find((text) => text.trim() !== '');
  expect(line, `starter code for ${slug} in ${language}`).toBeTruthy();
  return line.trim();
}

/** Monaco's own CSS applies, the code is laid out in view lines, and no raw input box shows. */
async function expectStyledEditor(page, firstLine) {
  const lines = page.locator('.monaco-editor .view-lines').first();
  await expect(lines).toBeVisible();
  await expect
    .poll(() => lines.evaluate((el) => getComputedStyle(el).whiteSpace))
    .toBe('nowrap');
  // Monaco renders spaces as non-breaking spaces.
  await expect
    .poll(() =>
      lines.evaluate((el) => (el.textContent ?? '').replace(/\u00a0/g, ' '))
    )
    .toContain(firstLine);
  const input = page
    .locator('.monaco-editor .inputarea, .monaco-editor .native-edit-context')
    .first();
  await expect(input).toBeAttached();
  const box = await input.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return {
      width: rect.width,
      height: rect.height,
      opacity: Number(style.opacity),
      color: style.color,
      background: style.backgroundColor,
      border: style.borderTopWidth
    };
  });
  const transparent = (value) =>
    value === 'transparent' || /rgba\(.*,\s*0\)$/.test(value);
  const hidden =
    box.width <= 2 ||
    box.height <= 2 ||
    box.opacity === 0 ||
    (transparent(box.color) &&
      transparent(box.background) &&
      box.border === '0px');
  expect(hidden, `editor input box ${JSON.stringify(box)}`).toBe(true);
}

test('Try again after a failed editor stylesheet gives a styled editor', async ({
  browser
}) => {
  const context = await bearerContext(browser);
  const page = await context.newPage();
  const seen = await failEditorStylesheet(page, 1);
  await page.goto('/problems/two-sum');
  const failure = page.getByRole('alert').filter({
    hasText: 'The editor could not load.'
  });
  await expect(failure).toBeVisible();
  await failure.getByRole('button', { name: 'Try again' }).click();
  await expectStyledEditor(page, await starterFirstLine(page, 'two-sum'));
  expect(seen.requests).toBe(2);
  await context.close();
});

test('moving to another problem after a failed stylesheet gives a styled editor', async ({
  browser
}) => {
  const context = await bearerContext(browser);
  const page = await context.newPage();
  await failEditorStylesheet(page, 1);
  await page.goto('/problems/two-sum');
  await expect(
    page.getByRole('alert').filter({ hasText: 'The editor could not load.' })
  ).toBeVisible();
  // A marker on window survives only a client-side navigation, never a full page load.
  await page.evaluate(() => {
    window.__editorRecoveryMarker = true;
    const link = document.createElement('a');
    link.href = '/problems/arrays-two';
    link.textContent = 'next problem';
    document.body.appendChild(link);
    link.click();
  });
  await expect(page).toHaveURL(/\/problems\/arrays-two$/);
  expect(await page.evaluate(() => window.__editorRecoveryMarker)).toBe(true);
  await expectStyledEditor(page, await starterFirstLine(page, 'arrays-two'));
  await context.close();
});

test('a retry that fails again reloads the page once and keeps the draft', async ({
  browser
}) => {
  const context = await bearerContext(browser);
  const page = await context.newPage();
  const seen = await failEditorStylesheet(page, 2);
  // A saved draft for Two Sum, written before the workspace opens.
  const marker = '# recovery-marker-draft';
  await page.goto('/problems/two-sum');
  const language = await page
    .getByRole('combobox', { name: /language/i })
    .inputValue();
  await page.evaluate(
    ([key, source]) =>
      localStorage.setItem(key, JSON.stringify({ v: 1, source })),
    [`counterspell:draft:v1:two-sum:${language}`, `${marker}\n`]
  );
  const failure = page.getByRole('alert').filter({
    hasText: 'The editor could not load.'
  });
  await expect(failure).toBeVisible();
  await page.evaluate(() => {
    window.__editorRecoveryMarker = true;
  });
  const reloaded = page.waitForEvent('load');
  await failure.getByRole('button', { name: 'Try again' }).click();
  await reloaded;
  expect(await page.evaluate(() => window.__editorRecoveryMarker)).toBe(
    undefined
  );
  await expectStyledEditor(page, marker);
  expect(seen.requests).toBe(3);
  const stored = await page.evaluate(
    (key) => localStorage.getItem(key),
    `counterspell:draft:v1:two-sum:${language}`
  );
  expect(JSON.parse(stored ?? '{}').source).toBe(`${marker}\n`);
  await context.close();
});
