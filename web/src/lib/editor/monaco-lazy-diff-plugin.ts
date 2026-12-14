// Build-time plugin: keeps Monaco's `@vscode/diff` package off the pre-editor path.
//
// Since 0.58, Monaco's `externalLinesDiffComputer.js` imports `@vscode/diff` statically. The package is only used
// by the diff editor's optional `advanced-external` algorithm, which this app never selects, and Monaco already
// falls back to its built-in diff computer if the package fails to load. The static import still put about 100 kB
// of script ahead of `monaco-ready` and pushed the workspace past its script-byte ceiling
// (e2e/workspace-perf.spec.js). Turning it into a dynamic import moves that code into its own chunk, fetched only
// if a diff editor ever asks for the external algorithm. The editor, find, comment, tab-focus and the language
// tokenisers are unaffected.
//
// The rewrite is exact-match on purpose: if a future Monaco release changes these statements, the build fails
// loudly instead of quietly losing the split.
import type { Plugin } from 'vite';

const TARGET =
  'monaco-editor/esm/vs/editor/common/diff/externalLinesDiffComputer.js';

const STATIC_IMPORT =
  "import { e as createTsDiffComputer } from '../../../../external/@vscode/diff/dist/api.js';";
const EAGER_FACTORY =
  'Promise.resolve({ createDiffComputer: async () => createTsDiffComputer() })';
const LAZY_FACTORY =
  "import('../../../../external/@vscode/diff/dist/api.js').then((m) => ({ createDiffComputer: async () => m.e() }))";

/** Rewrites Monaco's external diff module so `@vscode/diff` loads on demand. Throws if the source changed. */
export function rewriteExternalDiffImport(source: string): string {
  if (!source.includes(STATIC_IMPORT) || !source.includes(EAGER_FACTORY)) {
    throw new Error(
      'monacoLazyDiff: externalLinesDiffComputer.js no longer matches the expected @vscode/diff import. ' +
        'Re-check how Monaco loads @vscode/diff and update src/lib/editor/monaco-lazy-diff-plugin.ts.'
    );
  }
  return source.replace(STATIC_IMPORT, '').replace(EAGER_FACTORY, LAZY_FACTORY);
}

export function monacoLazyDiff(): Plugin {
  return {
    name: 'counterspell:monaco-lazy-diff',
    enforce: 'pre',
    apply: 'build',
    transform(code, id) {
      const path = id.split('?')[0].replaceAll('\\', '/');
      if (!path.endsWith(TARGET)) return null;
      return { code: rewriteExternalDiffImport(code), map: null };
    }
  };
}
