// dashboard-grimoire-v3 T65: Grimoire breakpoints (requirements 20.1 to 20.4). The stylesheet and the sidebar source
// are checked as text. Each test names the break it catches.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(
  join(process.cwd(), 'src/lib/grimoire/grimoire-layout.css'),
  'utf8'
);
const sidebarSource = readFileSync(
  join(process.cwd(), 'src/lib/grimoire/GrimoireSidebar.svelte'),
  'utf8'
);

/** Returns the text inside the first @media block whose query matches the given prefix. */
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

describe('Grimoire sidebar width (T65)', () => {
  it('uses a 228 px sidebar and a flexible list at 1280 px and wider', () => {
    expect(mediaBlock('(min-width: 1280px)')).toMatch(
      /\.grimoire \.layout\s*\{\s*grid-template-columns:\s*228px minmax\(0, 1fr\);/
    );
  });

  it('uses a 208 px sidebar, a flexible list and a gap from 1024 to 1279 px', () => {
    expect(css).toMatch(
      /\.grimoire \.layout\s*\{\s*grid-template-columns:\s*208px minmax\(0, 1fr\);\s*gap:\s*24px;/
    );
  });
});

describe('Grimoire sidebar disclosure (T65)', () => {
  it('wraps the schools and topics in a breakpoint-aware native disclosure', () => {
    expect(sidebarSource).toMatch(
      /<details class="sidebar-disclosure" bind:open>/
    );
    expect(sidebarSource).toMatch(/<\/details>\s*<\/aside>/);
  });

  it('shows the disclosure summary only below 1024 px', () => {
    expect(mediaBlock('(max-width: 1023px)')).toMatch(
      /\.grimoire \.sidebar-disclosure > \.sidebar-summary\s*\{\s*display:\s*flex/
    );
    expect(mediaBlock('(min-width: 1024px)')).toMatch(
      /\.sidebar-disclosure > \.sidebar-summary\s*\{\s*display:\s*none/
    );
  });

  it('stacks the sidebar above the list in one column below 1024 px', () => {
    expect(mediaBlock('(max-width: 1023px)')).toMatch(
      /\.grimoire \.layout\s*\{\s*grid-template-columns:\s*minmax\(0, 1fr\)/
    );
  });
});

describe('Grimoire phone layout (T65)', () => {
  it('gives phone filters two columns and search a full row', () => {
    expect(mediaBlock('(max-width: 767px)')).toMatch(
      /\.grimoire \.toolbar \.controls\s*\{[^}]*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/
    );
    expect(mediaBlock('(max-width: 767px)')).toMatch(
      /\.grimoire \.controls \.search\s*\{\s*grid-column:\s*1 \/ -1/
    );
  });

  it('turns each row into status plus title, with the difficulty under the title', () => {
    const phone = mediaBlock('(max-width: 767px)');
    expect(phone).toMatch(
      /\.grimoire \.list \.row\s*\{[^}]*grid-template-columns:\s*32px minmax\(0, 1fr\)/
    );
    expect(phone).toMatch(
      /\.grimoire \.list \.row-difficulty\s*\{[^}]*grid-column:\s*2/
    );
  });
});
