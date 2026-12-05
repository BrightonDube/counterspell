// Breaks if the build plugin stops moving Monaco's `@vscode/diff` package off the pre-editor path (the
// workspace-performance script-byte ceiling), or if it silently does nothing after a Monaco upgrade.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  monacoLazyDiff,
  rewriteExternalDiffImport
} from './monaco-lazy-diff-plugin';

const TARGET_ID =
  '/app/node_modules/monaco-editor/esm/vs/editor/common/diff/externalLinesDiffComputer.js';

// The two statements of Monaco 0.58.0 that the rewrite must change, copied from the installed package.
const REAL_SOURCE = readFileSync(
  join(
    process.cwd(),
    'node_modules/monaco-editor/esm/vs/editor/common/diff/externalLinesDiffComputer.js'
  ),
  'utf8'
);

describe('monacoLazyDiff', () => {
  it('removes the static import of the diff package from the installed Monaco source', () => {
    const rewritten = rewriteExternalDiffImport(REAL_SOURCE);
    expect(rewritten).not.toMatch(
      /^import\s*\{[^}]*\}\s*from\s*'[^']*@vscode\/diff[^']*';?\s*$/m
    );
  });

  it('loads the diff package with a dynamic import and keeps the same factory shape', () => {
    const rewritten = rewriteExternalDiffImport(REAL_SOURCE);
    expect(rewritten).toContain(
      "import('../../../../external/@vscode/diff/dist/api.js')"
    );
    expect(rewritten).toContain('createDiffComputer: async () => m.e()');
    expect(rewritten).not.toContain('createTsDiffComputer');
  });

  it('only transforms the one Monaco module that imports the package', () => {
    const plugin = monacoLazyDiff();
    const transform = plugin.transform as (
      code: string,
      id: string
    ) => { code: string } | null;
    expect(transform.call({}, REAL_SOURCE, '/app/src/lib/other.ts')).toBeNull();
    const result = transform.call({}, REAL_SOURCE, `${TARGET_ID}?v=1`);
    expect(result?.code).toContain('m.e()');
  });

  it('fails loudly when the Monaco source no longer has the expected statements', () => {
    expect(() => rewriteExternalDiffImport('export const x = 1;')).toThrow(
      /@vscode\/diff/
    );
  });

  it('runs only for production builds, where the byte ceiling applies', () => {
    expect(monacoLazyDiff().apply).toBe('build');
  });
});
