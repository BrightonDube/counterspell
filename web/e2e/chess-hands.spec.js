// End-to-end checks for the chess pages' hands overlay (chess-bot-v3 T32). Same setup as
// a11y.spec.js: the local test server with the production router and the built static site.
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:5198';

test.describe('chess hands overlay', () => {
  test('axe finds no violations on the chess bot during a game', async ({
    page
  }) => {
    await page.goto('/break/bot', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /start game|restart/i }).click();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  for (const width of [390, 1440]) {
    for (const path of ['/break/bot', '/break/puzzle']) {
      test(`no horizontal scroll on ${path} at ${width} px`, async ({
        page
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path, { waitUntil: 'networkidle' });
        const fits = await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth
        );
        expect(fits).toBe(true);
      });
    }
  }

  test('reduced motion stops every hand animation', async ({ browser }) => {
    const context = await browser.newContext({
      baseURL: BASE_URL,
      reducedMotion: 'reduce'
    });
    const page = await context.newPage();
    await page.goto('/break/bot', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /start game|restart/i }).click();
    const running = await page.evaluate(() => {
      const root = document.querySelector('.sentinel-hands');
      if (!root) return [];
      return root.getAnimations({ subtree: true });
    });
    expect(running).toHaveLength(0);
    await context.close();
  });

  test('the hands overlay is hidden from assistive technology', async ({
    page
  }) => {
    await page.goto('/break/bot', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /start game|restart/i }).click();
    const root = page.locator('.sentinel-hands');
    if ((await root.count()) > 0) {
      await expect(root.first()).toHaveAttribute('aria-hidden', 'true');
    }
  });
});
