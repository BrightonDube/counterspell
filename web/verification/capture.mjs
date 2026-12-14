import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const out = resolve('..', 'verification', 'chess-bot-experience');
mkdirSync(out, { recursive: true });

const baseUrl = process.env.CHESS_URL ?? 'http://127.0.0.1:4173';
const widths = [320, 390, 768, 1024, 1440, 1920];
const levels = [
  'beginner',
  'easy',
  'intermediate',
  'advanced',
  'expert',
  'master'
];
const report = {
  url: `${baseUrl}/break/bot`,
  widths: [],
  engine: {},
  latencyMs: {},
  resources: [],
  consoleErrors: []
};

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  recordVideo: { dir: out, size: { width: 1280, height: 800 } }
});
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
await cdp.send('Performance.enable');
page.on('console', (message) => {
  if (message.type() === 'error') report.consoleErrors.push(message.text());
});
page.on('response', async (response) => {
  const url = response.url();
  if (!url.includes('/break/stockfish/')) return;
  let bodyBytes;
  try {
    bodyBytes = (await response.body()).length;
  } catch {
    bodyBytes = null;
  }
  report.resources.push({
    url,
    status: response.status(),
    bodyBytes,
    contentLength: Number(response.headers()['content-length'] ?? 0)
  });
});
await page.addInitScript(() => {
  window.__chessBotProbe = {
    workers: 0,
    terminated: 0,
    createdAt: [],
    readyAt: [],
    searches: []
  };
  const NativeWorker = window.Worker;
  window.Worker = function Worker(url, options) {
    const worker = new NativeWorker(url, options);
    if (!String(url).includes('stockfish')) return worker;
    window.__chessBotProbe.workers += 1;
    window.__chessBotProbe.createdAt.push(performance.now());
    worker.addEventListener('message', (event) => {
      if (event.data === 'uciok')
        window.__chessBotProbe.readyAt.push(performance.now());
      if (String(event.data).startsWith('bestmove')) {
        const search = window.__chessBotProbe.searches.at(-1);
        if (search && !search.bestmoveAt) search.bestmoveAt = performance.now();
      }
    });
    const postMessage = worker.postMessage.bind(worker);
    worker.postMessage = (message) => {
      if (String(message).startsWith('go ')) {
        window.__chessBotProbe.searches.push({
          goAt: performance.now(),
          bestmoveAt: null
        });
      }
      return postMessage(message);
    };
    const terminate = worker.terminate.bind(worker);
    worker.terminate = () => {
      window.__chessBotProbe.terminated += 1;
      sessionStorage.setItem(
        'chessBotWorkersTerminated',
        String(
          Number(sessionStorage.getItem('chessBotWorkersTerminated') ?? 0) + 1
        )
      );
      return terminate();
    };
    return worker;
  };
});

async function gotoBot(width) {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto(`${baseUrl}/break/bot`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.cm-chessboard .square');
  await page.waitForTimeout(650);
}

async function layoutMetrics() {
  return page.evaluate(() => {
    const board = document
      .querySelector('.break-board')
      ?.getBoundingClientRect();
    const layout = getComputedStyle(document.querySelector('.bot-layout'));
    const skull = document.querySelector('.skull-sentinel');
    const history = document
      .querySelector('.move-history')
      ?.getBoundingClientRect();
    const boardSvg = document.querySelector('.cm-chessboard svg');
    return {
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: innerWidth,
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
      board: board && {
        width: board.width,
        height: board.height,
        aspect: board.width / board.height
      },
      boardSvg: boardSvg?.getAttribute('viewBox'),
      gridColumns: layout.gridTemplateColumns,
      historyTop: history?.top,
      historyWidth: history?.width,
      skullState: skull?.getAttribute('data-state'),
      headTransform: skull
        ?.querySelector('[data-part="head"]')
        ?.getAttribute('transform'),
      pieces: document.querySelectorAll('[data-piece]').length,
      status: document.querySelector('.status-message')?.textContent
    };
  });
}

for (const width of widths) {
  await gotoBot(width);
  const metrics = await layoutMetrics();
  const path = resolve(out, `bot-${width}px.png`);
  await page.screenshot({ path, fullPage: false });
  report.widths.push({ width, screenshot: path, ...metrics });
}

await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(`${baseUrl}/break/bot`, { waitUntil: 'networkidle' });
await page.waitForSelector('.cm-chessboard .square');
await page.waitForTimeout(650);
const metricsBefore = await cdp.send('Performance.getMetrics');

for (const level of levels) {
  await page.locator('select').selectOption(level);
  await page
    .getByRole('button', {
      name: level === 'beginner' ? /start game/i : /restart/i
    })
    .click();
  await page.waitForTimeout(80);
  const started = performance.now();
  await page.locator('.square[data-square=e2]').click();
  await page.locator('.square[data-square=e4]').click();
  if (level === 'beginner') {
    await page.screenshot({
      path: resolve(out, 'bot-thinking.png'),
      fullPage: false
    });
  }
  await page.waitForFunction(
    () => document.querySelectorAll('.move-button').length >= 2,
    null,
    { timeout: 15000 }
  );
  report.latencyMs[level] = Math.round(performance.now() - started);
  await page.waitForTimeout(100);
}

const probe = await page.evaluate(() => window.__chessBotProbe);
const metricsAfter = await cdp.send('Performance.getMetrics');
const metricValue = (metrics, name) =>
  metrics.metrics.find((metric) => metric.name === name)?.value;
const searches = probe.searches.map((search) => ({
  ...search,
  engineMs:
    search.bestmoveAt == null
      ? null
      : Math.round(search.bestmoveAt - search.goAt)
}));
report.engine = {
  workersCreated: probe.workers,
  workersTerminated: probe.terminated,
  initializationMs:
    probe.readyAt[0] == null
      ? null
      : Math.round(probe.readyAt[0] - probe.createdAt[0]),
  searches,
  jsHeapBeforeMb: Math.round(
    metricValue(metricsBefore, 'JSHeapUsedSize') / 1048576
  ),
  jsHeapAfterMb: Math.round(
    metricValue(metricsAfter, 'JSHeapUsedSize') / 1048576
  ),
  jsHeapDeltaMb: Math.round(
    (metricValue(metricsAfter, 'JSHeapUsedSize') -
      metricValue(metricsBefore, 'JSHeapUsedSize')) /
      1048576
  ),
  processTimeDeltaSeconds: Number(
    (
      metricValue(metricsAfter, 'ProcessTime') -
      metricValue(metricsBefore, 'ProcessTime')
    ).toFixed(2)
  )
};
report.afterGame = await layoutMetrics();
await page.screenshot({
  path: resolve(out, 'bot-after-game.png'),
  fullPage: false
});

const stockfishBeforeNavigation = report.resources.length;
await page.getByRole('link', { name: /back to the break room/i }).click();
await page.waitForURL(`${baseUrl}/break`);
await page.waitForTimeout(500);
report.navigation = {
  stockfishResourcesOnUnrelatedPage:
    report.resources.length - stockfishBeforeNavigation,
  workersTerminatedAfterNavigation: await page.evaluate(() =>
    sessionStorage.getItem('chessBotWorkersTerminated')
  )
};

const videoPath = await page.video().path();
writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
await context.close();
await browser.close();
renameSync(videoPath, resolve(out, 'bot-interaction.webm'));
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
