import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import { monacoLazyDiff } from './src/lib/editor/monaco-lazy-diff-plugin';

export default defineConfig({
  plugins: [
    monacoLazyDiff(),
    tailwindcss(),
    sveltekit({ adapter: adapter({ fallback: '200.html' }) })
  ],
  build: {
    // WP09 decision: production ships no source maps. Nothing consumes them —
    // there is no error-telemetry sink to deminify stacks — and public maps
    // would expose readable source for zero benefit. scripts/verify-artifact.mjs
    // fails the build if a map or sourceMappingURL ever slips back in. If a
    // telemetry sink arrives later, switch to 'hidden' and upload maps in CI —
    // never deploy them.
    sourcemap: false
  },
  // Vitest must resolve the client Svelte build, not the SSR one. `browser`
  // mainFields matter: cm-chessboard ships `main: null` and only exposes its
  // entry through the browser/module fields.
  resolve: process.env.VITEST
    ? {
        conditions: ['browser'],
        mainFields: ['browser', 'module', 'jsnext:main']
      }
    : undefined,
  test: {
    environment: 'happy-dom',
    setupFiles: ['src/test-setup.ts'],
    include: ['src/**/*.{test,spec}.{js,ts}']
  }
});
