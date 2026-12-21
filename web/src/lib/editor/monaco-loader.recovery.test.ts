// Recovery contract for the Monaco loader: a stylesheet that failed once is re-inserted and awaited before the
// next import attempt, because Vite's preload helper remembers the URL and would skip it on a retry.
// Each test gets a fresh loader module, since the loader keeps its promise and its failure list at module level.
// Happy-dom never fetches CSS: it answers each stylesheet link at once with `error`, or with `load` when
// `handleDisabledFileLoadingAsSuccess` is on, so each test sets the outcome the browser would see.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('monaco-editor/editor/editor.api.js', () => ({
  editor: { defineTheme() {} },
  languages: {
    register() {},
    registerTokensProviderFactory() {},
    onLanguageEncountered() {}
  }
}));
vi.mock('monaco-editor/languages/definitions/python/register.js', () => ({}));
vi.mock(
  'monaco-editor/languages/definitions/javascript/register.js',
  () => ({})
);
vi.mock('monaco-editor/languages/definitions/java/register.js', () => ({}));
vi.mock('monaco-editor/languages/definitions/cpp/register.js', () => ({}));
vi.mock(
  'monaco-editor/editor/contrib/find/browser/findController.js',
  () => ({})
);
vi.mock('monaco-editor/editor/contrib/comment/browser/comment.js', () => ({}));
vi.mock(
  'monaco-editor/editor/contrib/toggleTabFocusMode/browser/toggleTabFocusMode.js',
  () => ({})
);

const HREF = '/_app/immutable/assets/editor.TEST.css';

type HappyWindow = Window & {
  happyDOM: { settings: { handleDisabledFileLoadingAsSuccess: boolean } };
};

/** Sets what every stylesheet link inserted from now on will report. */
function stylesheetsWill(outcome: 'load' | 'fail'): void {
  (
    window as unknown as HappyWindow
  ).happyDOM.settings.handleDisabledFileLoadingAsSuccess = outcome === 'load';
}

async function freshLoader(): Promise<typeof import('./monaco-loader')> {
  vi.resetModules();
  return import('./monaco-loader');
}

/** Appends a stylesheet link the way Vite's preload helper does. */
function viteLink(): HTMLLinkElement {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.crossOrigin = '';
  link.href = HREF;
  document.head.appendChild(link);
  return link;
}

function stylesheetLinks(): HTMLLinkElement[] {
  return [...document.head.querySelectorAll<HTMLLinkElement>('link')].filter(
    (link) => link.getAttribute('href') === HREF
  );
}

/** A first attempt whose stylesheet fails, as on the live site. */
async function failedFirstAttempt(
  loadMonaco: (language?: string) => Promise<unknown>
): Promise<void> {
  stylesheetsWill('fail');
  const first = loadMonaco();
  viteLink();
  await expect(first).rejects.toThrow(/stylesheet/i);
}

beforeEach(() => {
  document.head.innerHTML = '';
});
afterEach(() => {
  stylesheetsWill('fail');
  document.head.innerHTML = '';
});

describe('loadMonaco stylesheet recovery', () => {
  // Breaks if a failed stylesheet stays in the page, or the attempt it broke still reports success.
  it('fails the attempt and removes the link when a stylesheet fails during it', async () => {
    const { loadMonaco } = await freshLoader();
    await failedFirstAttempt(loadMonaco);
    expect(stylesheetLinks()).toHaveLength(0);
  });

  // Breaks if the loader swallows Vite's preload error: the first attempt must still fail visibly.
  it('never cancels vite:preloadError', async () => {
    const { loadMonaco } = await freshLoader();
    await loadMonaco();
    const event = new Event('vite:preloadError', { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  // Breaks if a retry imports Monaco without putting the stylesheet back the way Vite inserts it.
  it('re-inserts a failed stylesheet with crossorigin before the retry resolves', async () => {
    const { loadMonaco } = await freshLoader();
    await failedFirstAttempt(loadMonaco);
    stylesheetsWill('load');
    await expect(loadMonaco()).resolves.toBeTruthy();
    const [fresh] = stylesheetLinks();
    expect(stylesheetLinks()).toHaveLength(1);
    expect(fresh.rel).toBe('stylesheet');
    expect(fresh.getAttribute('crossorigin')).toBe('');
  });

  // Breaks if the retry does not wait for the stylesheet, letting the editor start unstyled, or if the
  // failure is forgotten so the next call skips the stylesheet again.
  it('rejects while the stylesheet still fails and tries it again on the next call', async () => {
    const { loadMonaco } = await freshLoader();
    await failedFirstAttempt(loadMonaco);
    await expect(loadMonaco()).rejects.toThrow(/stylesheet/i);
    expect(stylesheetLinks()).toHaveLength(0);
    stylesheetsWill('load');
    await expect(loadMonaco()).resolves.toBeTruthy();
    expect(stylesheetLinks()).toHaveLength(1);
  });

  // Breaks if a stale link for the same URL is left beside the fresh one.
  it('replaces an existing link for the failed stylesheet instead of adding a second one', async () => {
    const { loadMonaco } = await freshLoader();
    await failedFirstAttempt(loadMonaco);
    stylesheetsWill('load');
    viteLink();
    expect(stylesheetLinks()).toHaveLength(1);
    await loadMonaco();
    expect(stylesheetLinks()).toHaveLength(1);
  });
});
