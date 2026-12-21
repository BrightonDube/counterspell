#!/usr/bin/env node
// Captures reproducible dashboard-redesign browser evidence from counterspell-testserver.
// The testserver owns the deterministic database fixture; this script only reads pages and writes artifacts.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..'
);
const args = new Map();
for (let index = 2; index < process.argv.length; index += 2) {
  args.set(process.argv[index], process.argv[index + 1]);
}
const suite = args.get('--suite') ?? 'after';
const baseURL =
  args.get('--base-url') ?? process.env.BASE_URL ?? 'http://127.0.0.1:5198';
const outDir = path.resolve(
  root,
  args.get('--out') ?? path.join('verification/dashboard-redesign', suite)
);
const comparisonUser = Number(args.get('--comparison-user') ?? 4089);

if (!['before', 'after'].includes(suite)) {
  throw new Error('--suite must be before or after');
}

const sourceInputs = [
  'Cargo.toml',
  'Cargo.lock',
  'crates',
  'migrations',
  'packs',
  'languages',
  'scripts',
  'web/package.json',
  'web/package-lock.json',
  'web/vite.config.js',
  'web/jsconfig.json',
  'web/eslint.config.js',
  'web/prettier.config.js',
  'web/playwright.config.js',
  'web/src',
  'web/static',
  'web/scripts',
  'web/e2e',
  'web/tests'
];

function collectFiles(relativePath, files = []) {
  const absolutePath = path.join(root, relativePath);
  let stats;
  try {
    stats = statSync(absolutePath);
  } catch {
    return files;
  }
  if (stats.isFile()) {
    files.push(absolutePath);
    return files;
  }
  if (!stats.isDirectory()) return files;
  const entries = readdirSync(absolutePath, { withFileTypes: true }).sort(
    (left, right) => left.name.localeCompare(right.name)
  );
  for (const entry of entries) {
    collectFiles(path.join(relativePath, entry.name), files);
  }
  return files;
}

function fingerprintPaths(relativePaths) {
  const hash = createHash('sha256');
  const files = relativePaths
    .flatMap((relativePath) => collectFiles(relativePath))
    .sort((left, right) => left.localeCompare(right));
  for (const absolutePath of files) {
    const relativeName = path
      .relative(root, absolutePath)
      .split(path.sep)
      .join('/');
    const contents = readFileSync(absolutePath);
    hash.update(relativeName);
    hash.update('\0');
    hash.update(String(contents.length));
    hash.update('\0');
    hash.update(contents);
    hash.update('\0');
  }
  return {
    algorithm:
      'sha256 over sorted repository-relative file names, byte lengths and file bytes',
    fileCount: files.length,
    sha256: hash.digest('hex')
  };
}

const desktop = { width: 1440, height: 1000 };
const tablet = { width: 834, height: 1112 };
const mobile = { width: 390, height: 844 };

function dashboardScenario(name, user, viewport, actions = []) {
  return { name, user, path: '/dashboard', viewport, actions };
}

const scenarios =
  suite === 'before'
    ? [
        dashboardScenario('comparison-desktop', comparisonUser, desktop),
        dashboardScenario('comparison-tablet', comparisonUser, tablet),
        dashboardScenario('comparison-mobile', comparisonUser, mobile)
      ]
    : [
        dashboardScenario('comparison-desktop', comparisonUser, desktop, [
          'focus-today'
        ]),
        dashboardScenario('comparison-tablet', comparisonUser, tablet),
        dashboardScenario('comparison-mobile', comparisonUser, mobile),
        dashboardScenario('extensive-desktop', 4090, desktop),
        dashboardScenario('extensive-tablet', 4090, tablet),
        dashboardScenario('extensive-mobile', 4090, mobile),
        dashboardScenario('one-year-mobile', 4090, mobile, [
          'one-year',
          'open-details'
        ]),
        dashboardScenario('active-run-desktop', 4091, desktop),
        dashboardScenario('inactive-desktop', 4092, desktop),
        dashboardScenario('review-due-desktop', 4093, desktop),
        dashboardScenario('new-user-desktop', 4094, desktop),
        dashboardScenario('new-user-mobile', 4094, mobile),
        {
          name: 'history-desktop',
          user: 4090,
          path: '/dashboard/submissions',
          viewport: desktop,
          actions: []
        },
        {
          name: 'history-mobile',
          user: 4090,
          path: '/dashboard/submissions',
          viewport: mobile,
          actions: []
        },
        {
          name: 'signed-out-mobile',
          user: null,
          path: '/dashboard',
          viewport: mobile,
          actions: []
        }
      ];

async function healthcheck() {
  try {
    const response = await fetch(`${baseURL}/api/health`, {
      signal: AbortSignal.timeout(3000)
    });
    if (!response.ok) throw new Error(`health returned ${response.status}`);
  } catch (error) {
    throw new Error(
      `counterspell-testserver is not healthy at ${baseURL}. Start it with DATABASE_URL, CS_TEST_PORT=5198 and STATIC_DIR first.`,
      { cause: error }
    );
  }
}

async function performAction(page, action) {
  if (action === 'one-year') {
    await page.getByRole('button', { name: '1 year' }).click();
    return;
  }
  if (action === 'open-details') {
    await page.getByText('Daily activity details').click();
    return;
  }
  if (action === 'focus-today') {
    const today = page.locator('button[aria-label*="today"]').first();
    if ((await today.count()) === 0) {
      throw new Error('today heatmap cell is missing');
    }
    const todayDate = await today.getAttribute('data-heatmap-date');
    if (!todayDate) throw new Error('today heatmap cell has no date');
    await today.focus();
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(
      (date) =>
        document.activeElement instanceof HTMLElement &&
        document.activeElement.getAttribute('data-heatmap-date') !== date,
      todayDate
    );
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(
      (date) =>
        document.activeElement instanceof HTMLElement &&
        document.activeElement.getAttribute('data-heatmap-date') === date,
      todayDate
    );
    return;
  }
  throw new Error(`unknown capture action: ${action}`);
}

async function collectFacts(page) {
  const text = await page.locator('body').innerText();
  const dimensions = await page.evaluate(() => {
    const heatmapSection = document.querySelector(
      'section[aria-labelledby="practice-activity-title"]'
    );
    const heatmapScroller = heatmapSection?.querySelector('.overflow-x-auto');
    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      scrollHeight: document.documentElement.scrollHeight,
      clientHeight: document.documentElement.clientHeight,
      heatmapScrollWidth: heatmapScroller?.scrollWidth ?? null,
      heatmapClientWidth: heatmapScroller?.clientWidth ?? null,
      historyRows:
        document
          .querySelector('section[aria-labelledby="submissions-title"]')
          ?.querySelectorAll('ol li').length ?? 0
    };
  });
  return {
    title: await page.title(),
    text: text.slice(0, 6000),
    activeNow: text.includes('Active now'),
    reviewDue: /Reviews due\n\n[1-9]/.test(text),
    historyRows: dimensions.historyRows,
    heatmapButtons: await page.locator('.heatmap-cell').count(),
    dailyRows: await page.locator('details li').count(),
    dimensions,
    horizontalOverflow: dimensions.scrollWidth > dimensions.clientWidth + 1
  };
}

await healthcheck();
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.E2E_EXECUTABLE || undefined
});
const results = [];
const failures = [];
try {
  for (const scenario of scenarios) {
    const context = await browser.newContext({
      baseURL,
      viewport: scenario.viewport,
      extraHTTPHeaders: scenario.user
        ? { authorization: `Bearer test-user-${scenario.user}` }
        : {}
    });
    const page = await context.newPage();
    const consoleErrors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', (error) => consoleErrors.push(String(error)));
    await page.goto(scenario.path);
    await page.waitForLoadState('networkidle');
    await page
      .locator('text=Loading dashboard')
      .waitFor({ state: 'detached', timeout: 5000 })
      .catch(() => {});
    await page
      .locator('text=Loading submissions')
      .waitFor({ state: 'detached', timeout: 5000 })
      .catch(() => {});
    for (const action of scenario.actions) await performAction(page, action);
    const screenshot = `${scenario.name}.png`;
    await page.screenshot({
      path: path.join(outDir, screenshot),
      fullPage: true
    });
    const facts = await collectFacts(page);
    const result = {
      ...scenario,
      user: scenario.user,
      screenshot,
      facts,
      consoleErrors
    };
    results.push(result);
    if (facts.horizontalOverflow) {
      failures.push(
        `${scenario.name}: horizontal page overflow ${facts.dimensions.scrollWidth}>${facts.dimensions.clientWidth}`
      );
    }
    if (consoleErrors.length > 0) {
      failures.push(
        `${scenario.name}: browser console errors: ${consoleErrors.join(' | ')}`
      );
    }
    await context.close();
  }
} finally {
  await browser.close();
}

let gitHead;
let workingTreeDirty = null;
try {
  gitHead = execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: root,
    encoding: 'utf8'
  }).trim();
  workingTreeDirty =
    execFileSync('git', ['status', '--porcelain'], {
      cwd: root,
      encoding: 'utf8'
    }).trim().length > 0;
} catch {
  gitHead = null;
}
const sourceFingerprint = fingerprintPaths(sourceInputs);
const buildArtifactFingerprint = fingerprintPaths(['web/build']);
const report = {
  generatedAt: new Date().toISOString(),
  suite,
  baseURL,
  captureEvidence: {
    gitHead,
    workingTreeDirty,
    sourceInputs,
    sourceFingerprint,
    buildArtifact: {
      path: 'web/build',
      fingerprint: buildArtifactFingerprint
    },
    interpretation:
      suite === 'before'
        ? 'Before captures are archival baseline evidence. This capture command does not reconstruct the pre-redesign implementation or prove when those captures were originally taken.'
        : 'After captures were taken from the running build artifact and source-tree fingerprint recorded in this report. Rebuilding or editing covered inputs changes the relevant fingerprint.'
  },
  deterministicFixtureUsers: {
    comparison: 4089,
    extensive: 4090,
    activeRun: 4091,
    inactive: 4092,
    reviewDue: 4093,
    newUser: 4094
  },
  reproduction: {
    server:
      'DATABASE_URL=<throwaway-postgres> CS_TEST_PORT=5198 STATIC_DIR=web/build cargo run -q -p counterspell-testserver',
    capture: `node web/scripts/capture-dashboard-verification.mjs --suite ${suite}`
  },
  results
};
await writeFile(
  path.join(outDir, 'report.json'),
  `${JSON.stringify(report, null, 2)}\n`
);
process.stdout.write(
  `captured ${results.length} ${suite} scenarios in ${path.relative(root, outDir)}
`
);
if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}
