// dashboard-grimoire-v3 T64 and T66: dashboard breakpoints and overflow (requirements 20.1 to 20.7).
// The stylesheet is checked as text. Each test names the break it catches.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(
  join(process.cwd(), 'src/lib/dashboard/dashboard-layout.css'),
  'utf8'
);

/** Returns the text of the first @media block whose query starts with the given prefix. */
function mediaBlock(query: string): string {
  const start = css.indexOf(`@media ${query}`);
  if (start < 0) throw new Error(`no media block for ${query}`);
  const open = css.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(open + 1, i);
    }
  }
  throw new Error(`unclosed media block for ${query}`);
}

describe('dashboard layout breakpoints (T64)', () => {
  it('keeps the content 1200 px wide from 1280 px and up', () => {
    expect(css).toMatch(/\.dash-page\s*\{[^}]*max-width:\s*1200px/);
    expect(mediaBlock('(min-width: 1280px)')).toMatch(
      /\.dash-split\s*\{[^}]*62fr 38fr/
    );
  });

  it('uses a 24 px margin and a 60:40 split from 1024 to 1279 px', () => {
    expect(mediaBlock('(min-width: 1024px)')).toMatch(
      /\.dash-split\s*\{[^}]*60fr 40fr/
    );
    expect(mediaBlock('(min-width: 768px)')).toMatch(
      /padding-inline:\s*1\.5rem/
    );
  });

  it('stacks the ledger and submissions below 1024 px (single column by default)', () => {
    expect(css).toMatch(
      /\.dash-split\s*\{\s*display:\s*grid;\s*grid-template-columns:\s*minmax\(0, 1fr\)/
    );
    expect(
      css.indexOf('grid-template-columns: minmax(0, 60fr)')
    ).toBeGreaterThan(css.indexOf('@media (min-width: 1024px)'));
  });

  it('uses one column with 16 px padding below 768 px', () => {
    const phone = mediaBlock('(max-width: 767px)');
    expect(phone).toMatch(/\.dash-page\s*\{\s*padding-inline:\s*1rem/);
  });

  it('puts the hero art above the text below 768 px', () => {
    const phone = mediaBlock('(max-width: 767px)');
    expect(phone).toMatch(/\.dashboard-hero\s*\{[^}]*flex-direction:\s*column/);
    expect(phone).toMatch(/\.dashboard-hero \.hero-art\s*\{\s*order:\s*-1/);
  });

  it('makes the stats strip two columns with the breakdown on its own row below 768 px', () => {
    const phone = mediaBlock('(max-width: 767px)');
    expect(phone).toMatch(
      /section\.stats-strip\s*\{[^}]*repeat\(2, minmax\(0, 1fr\)\)/
    );
    expect(phone).toMatch(
      /section\.difficulty\s*\{[^}]*grid-column:\s*1 \/ -1/
    );
  });

  it('gives interactive targets at least 44 px below 768 px', () => {
    const phone = mediaBlock('(max-width: 767px)');
    expect(phone).toMatch(/min-height:\s*44px/);
    expect(phone).toMatch(/min-width:\s*44px/);
  });
});

describe('dashboard horizontal overflow (T66)', () => {
  it('keeps the ledger scroll inside its own wrapper', () => {
    expect(css).toMatch(
      /\.dash-page \.ledger-scroll\s*\{[^}]*overflow-x:\s*auto/
    );
  });

  it('lets grid children shrink so no column forces the page wider', () => {
    expect(css).toMatch(/\.dash-split > \*\s*\{\s*min-width:\s*0/);
  });
});
