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

  test('the active board and both hands fit after resizing back to desktop', async ({
    page
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/break/bot');
    await page.locator('.break-board svg').first().waitFor();
    await page.getByRole('button', { name: 'Start game' }).click();

    for (const size of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
      { width: 844, height: 390 },
      { width: 1440, height: 900 }
    ]) {
      await page.setViewportSize(size);
      await expect
        .poll(() =>
          page.evaluate(() => {
            const border = document
              .querySelector('rect.border-inner')
              ?.getBoundingClientRect();
            const hands = [
              ...document.querySelectorAll('.sentinel-hands .hand')
            ];
            const host = document.querySelector('.break-board');
            const frame = host
              ?.querySelector('rect.border')
              ?.getBoundingClientRect();
            if (
              !border ||
              !frame ||
              Math.abs(frame.width - host.clientWidth) > 1 ||
              hands.length !== 2
            )
              return [];
            const square = border.width / 8;
            return hands.map((hand) => {
              const rect = hand.getBoundingClientRect();
              const [x, y] = getComputedStyle(hand)
                .transformOrigin.split(' ')
                .map(parseFloat);
              return [
                Math.round(((rect.left + x - border.left) / square) * 10) / 10,
                Math.round(((rect.top + y - border.top) / square) * 10) / 10
              ];
            });
          })
        )
        .toEqual([
          [2.4, -0.2],
          [5.6, -0.2]
        ]);
    }
  });
});
