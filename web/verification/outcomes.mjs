import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const out = resolve('..', 'verification', 'chess-bot-experience');
mkdirSync(out, { recursive: true });
const baseUrl = process.env.CHESS_URL ?? 'http://127.0.0.1:4173';
const modes = {
  victory: ['e7e5', 'b8c6', 'd7d6'],
  defeat: ['e7e5', 'd8h4'],
  draw: ['b8c6', 'c6b8']
};

const workerSource = (moves) => `
  let searchCount = 0;
  const moves = ${JSON.stringify(moves)};
  onmessage = (event) => {
    const command = String(event.data);
    if (command === 'uci') postMessage('uciok');
    else if (command === 'isready') postMessage('readyok');
    else if (command.startsWith('go ')) {
      const move = moves[searchCount % moves.length] ?? 'a7a6';
      searchCount += 1;
      setTimeout(() => postMessage('bestmove ' + move), 5);
    }
  };
`;

async function move(page, from, to, expectedMoveCount = null) {
  await page.locator(`.square[data-square=${from}]`).click();
  await page.locator(`.square[data-square=${to}]`).click();
  if (expectedMoveCount != null) {
    await page.waitForFunction(
      (count) => document.querySelectorAll('.move-button').length >= count,
      expectedMoveCount,
      { timeout: 5000 }
    );
  }
}

async function runMode(browser, mode, moves, sequence) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    recordVideo: { dir: out, size: { width: 1280, height: 800 } }
  });
  const page = await context.newPage();
  await page.route('**/stockfish-19-lite-single.js', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: workerSource(moves)
    })
  );
  await page.goto(`${baseUrl}/break/bot`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.cm-chessboard .square');
  await page.locator('select').selectOption('beginner');
  await page.getByRole('button', { name: /start game/i }).click();
  for (const step of sequence) await move(page, step[0], step[1], step[2]);
  const terminalSelector = mode === 'victory' ? '.confetti' : '.result-scrim';
  try {
    await page.waitForSelector(terminalSelector, { timeout: 5000 });
  } catch (error) {
    const debug = await page.evaluate(() => ({
      status: document.querySelector('.status-message')?.textContent,
      moves: [...document.querySelectorAll('.move-button')].map(
        (button) => button.textContent
      ),
      html: document.querySelector('.result-scrim')?.outerHTML
    }));
    process.stderr.write(`${mode} ${JSON.stringify(debug)}\n`);
    await page.screenshot({
      path: resolve(out, `bot-${mode}-debug.png`),
      fullPage: false
    });
    throw error;
  }
  await page.screenshot({
    path: resolve(out, `bot-${mode}.png`),
    fullPage: false
  });
  const result = await page.evaluate(() => ({
    status:
      document.querySelector('.result-scrim h2')?.textContent ??
      document.querySelector('.status-message')?.textContent,
    detail: document.querySelector('.result-scrim p')?.textContent,
    skullState: document
      .querySelector(
        '.result-scrim .skull-sentinel, .board-column .skull-sentinel'
      )
      ?.getAttribute('data-state'),
    moves: [...document.querySelectorAll('.move-button')].map(
      (button) => button.textContent
    )
  }));
  const videoPath = await page.video().path();
  await context.close();
  const namedVideo = resolve(out, `bot-${mode}.webm`);
  renameSync(videoPath, namedVideo);
  return { mode, video: namedVideo, ...result };
}

const browser = await chromium.launch();
const results = [];
results.push(
  await runMode(browser, 'victory', modes.victory, [
    ['e2', 'e4', 2],
    ['f1', 'c4', 4],
    ['d1', 'h5', 6],
    ['h5', 'f7', null]
  ])
);
results.push(
  await runMode(browser, 'defeat', modes.defeat, [
    ['f2', 'f3', 2],
    ['g2', 'g4', null]
  ])
);
results.push(
  await runMode(browser, 'draw', modes.draw, [
    ['g1', 'f3', 2],
    ['f3', 'g1', 4],
    ['g1', 'f3', 6],
    ['f3', 'g1', null]
  ])
);
await browser.close();
writeFileSync(resolve(out, 'outcomes.json'), JSON.stringify(results, null, 2));
process.stdout.write(`${JSON.stringify(results, null, 2)}\n`);
