// @vitest-environment node
// Page type scale and focus classes for the dashboard and Grimoire pages (T01).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(import.meta.dirname, 'page-type.css'), 'utf8');

// Returns the declarations of the first rule whose selector is exactly `selector`.
function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp -- selector is regex-escaped inline; test-only CSS read
  const match = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(css);
  if (!match) throw new Error(`missing rule for ${selector}`);
  return match[1];
}

describe('page type scale', () => {
  it('sets the page title to 32/40 Geist 600', () => {
    const body = ruleBody('.type-page-title');
    expect(body).toMatch(/font-size:\s*32px/);
    expect(body).toMatch(/line-height:\s*40px/);
    expect(body).toMatch(/font-family:\s*var\(--font-sans\)/);
    expect(body).toMatch(/font-weight:\s*600/);
  });

  it('sets the featured title to 28/36', () => {
    const body = ruleBody('.type-featured-title');
    expect(body).toMatch(/font-size:\s*28px/);
    expect(body).toMatch(/line-height:\s*36px/);
  });

  it('sets section headings to 18/26 weight 600', () => {
    const body = ruleBody('.type-section');
    expect(body).toMatch(/font-size:\s*18px/);
    expect(body).toMatch(/line-height:\s*26px/);
    expect(body).toMatch(/font-weight:\s*600/);
  });

  it('sets body text to 15/24', () => {
    const body = ruleBody('.type-body');
    expect(body).toMatch(/font-size:\s*15px/);
    expect(body).toMatch(/line-height:\s*24px/);
  });

  it('sets supporting text to 13/20', () => {
    const body = ruleBody('.type-supporting');
    expect(body).toMatch(/font-size:\s*13px/);
    expect(body).toMatch(/line-height:\s*20px/);
  });

  it('sets code to 14/22 in JetBrains Mono', () => {
    const body = ruleBody('.type-code');
    expect(body).toMatch(/font-size:\s*14px/);
    expect(body).toMatch(/line-height:\s*22px/);
    expect(body).toMatch(/font-family:\s*var\(--font-mono\)/);
  });
});

describe('focus ring', () => {
  it('draws a 2px solid candle-amber ring offset 3px', () => {
    const body = ruleBody('.focus-candle:focus-visible');
    expect(body).toMatch(/outline:\s*2px solid var\(--focus\)/);
    expect(body).toMatch(/outline-offset:\s*3px/);
  });
});

describe('palette discipline', () => {
  it('uses tokens, never raw hex colours', () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
