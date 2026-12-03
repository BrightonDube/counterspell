// Shared vitest setup. Testing Library cleans up rendered components automatically only when vitest globals are on,
// and this project keeps them off. Without this file, components rendered by one test stay in the document and
// later queries see duplicates.
import { cleanup } from '@testing-library/svelte';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
});
