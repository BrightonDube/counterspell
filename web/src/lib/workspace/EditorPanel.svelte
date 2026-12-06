<script lang="ts">
  // Editor region: a language picker limited to the languages the server enables, the lazy Monaco editor,
  // and a calm draft status line. Drafts live in the editor session, not in the component.
  import { SvelteMap } from 'svelte/reactivity';
  import { byteLength } from '../contract';
  import MonacoEditor from '../editor/MonacoEditor.svelte';
  import { editorRecovery } from '../editor/editor-recovery';
  import type { RunMode } from '../runs/api';
  import type { RunRequest } from './run-session';
  import type { LanguageSummary, ProblemDetail } from '../api/types';
  import {
    createEditorSession,
    type EditorSession,
    type SessionStatus
  } from './editor-session';
  import RunControls from './RunControls.svelte';
  import EditorSkeleton from './EditorSkeleton.svelte';

  let {
    problem,
    languages,
    busy = false,
    canRerunGhost = false,
    atmosphere = true,
    retryKey = 0,
    onready,
    onfailed,
    onRequest,
    onGateReport
  }: {
    problem: ProblemDetail;
    languages: LanguageSummary[];
    /** True while a run is in progress. It disables Run and Submit. */
    busy?: boolean;
    /** Whether the last finished run produced a stored ghost that can be rerun. */
    canRerunGhost?: boolean;
    /** Stage-4 atmosphere gate: the guess bubble mounts only after the editor is usable. */
    atmosphere?: boolean;
    /** Parent-driven remount of the Monaco editor. Bumping it retries the load. */
    retryKey?: number;
    /** Reports that Monaco is ready. */
    onready?: () => void;
    /** Reports that Monaco failed to load. */
    onfailed?: () => void;
    onRequest?: (request: RunRequest) => void;
    /** Reports the editor load state and source size, so the shell can build the run gate. */
    onGateReport?: (report: {
      editorState: 'loading' | 'ready' | 'failed';
      sourceBytes: number;
      limitBytes: number;
    }) => void;
  } = $props();

  $effect(() => {
    onGateReport?.({ editorState, sourceBytes, limitBytes });
  });

  // Monaco load state. The skeleton holds the editor's shape until `ready`; a failure shows a box with
  // Try again. Neither path touches the draft in the editor session.
  let editorState = $state<'loading' | 'ready' | 'failed'>('loading');
  let localRetry = $state(0);
  const attemptKey = $derived(retryKey + localRetry);
  // True when a failed retry could not reload the page by itself (one automatic reload per minute).
  let reloadOffered = $state(false);
  function retryEditor(): void {
    editorState = 'loading';
    localRetry += 1;
  }
  /** Writes every pending draft now, so a reload never loses the learner's code. */
  function saveDrafts(): void {
    session?.dispose();
  }
  // Failures are counted page-wide: a second one in a row reloads the page once, after the drafts are written.
  function editorFailed(): void {
    editorState = 'failed';
    reloadOffered = editorRecovery.failed(saveDrafts) === 'blocked';
    onfailed?.();
  }
  function reloadPage(): void {
    editorRecovery.reloadNow(saveDrafts);
  }

  // The catalogue only ever lists enabled languages, so the list is used as is.
  const offered = $derived(languages);
  let chosen = $state('');
  const current = $derived(
    offered.some((language) => language.id === chosen)
      ? chosen
      : (offered[0]?.id ?? '')
  );
  const currentName = $derived(
    offered.find((language) => language.id === current)?.displayName ?? ''
  );
  const limitBytes = $derived(
    offered.find((language) => language.id === current)?.maxSourceBytes ?? 0
  );

  function request(mode: RunMode): void {
    if (!session || !current || !onRequest) return;
    onRequest({ lang: current, code: session.source(current), mode });
  }

  function requestGhost(): void {
    if (!session || !current || !onRequest) return;
    onRequest({
      lang: current,
      code: session.source(current),
      mode: 'run',
      ghost: true
    });
  }

  /** Runs the current source on the stored ghost input. The shell calls this from the Ghost card. */
  export function runStoredGhost(): void {
    requestGhost();
  }

  /** Runs or submits the current source. The shell's mobile run bar calls this. */
  export function runMode(mode: RunMode): void {
    request(mode);
  }

  const statuses = new SvelteMap<string, SessionStatus>();
  // A raw state so the session object is not wrapped in a proxy.
  let session = $state.raw<EditorSession | null>(null);

  // One session per problem. Its drafts are written when the learner pauses and when the panel is left.
  $effect(() => {
    const created = createEditorSession({
      storage: browserStorage(),
      slug: problem.slug,
      languages: offered.map((language) => ({
        id: language.id,
        maxSourceBytes: language.maxSourceBytes
      })),
      starters: problem.starters,
      debounceMs: 400,
      onStatus: (language, status) => statuses.set(language, status)
    });
    session = created;
    return () => {
      created.dispose();
      session = null;
    };
  });

  const source = $derived(session && current ? session.source(current) : '');
  // The session is not reactive, so the byte count follows a copy of the text kept here.
  let liveSource = $derived(source);
  const sourceBytes = $derived(byteLength(liveSource));

  const statusText = $derived.by(() => {
    switch (statuses.get(current)) {
      case 'pending':
        return 'Saving draft…';
      case 'saved':
        return 'Draft saved in this browser.';
      case 'failed':
        return 'Draft not saved. Your source stays on this page until you leave.';
      default:
        return '';
    }
  });

  /** Reads local storage safely. A browser that blocks storage gets a session that reports failed saves. */
  function browserStorage() {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }
</script>

<section aria-label="Editor" class="flex flex-col gap-3">
  <div class="flex flex-wrap items-center gap-3">
    <label class="flex items-center gap-2 text-sm">
      <span class="text-text-muted">Language</span>
      <select
        value={current}
        onchange={(event) => (chosen = event.currentTarget.value)}
        class="min-h-11 rounded border border-border-strong bg-surface px-2 text-text"
      >
        {#each offered as language (language.id)}
          <option value={language.id}>{language.displayName}</option>
        {/each}
      </select>
    </label>
    <p aria-live="polite" class="text-sm text-text-muted">{statusText}</p>
  </div>

  {#if current && session}
    {#if editorState === 'loading'}
      <EditorSkeleton />
    {:else if editorState === 'failed'}
      <div
        class="flex flex-col items-start gap-2 rounded border border-danger bg-danger-bg p-4"
        role="alert"
      >
        <p class="text-sm text-text">The editor could not load.</p>
        <p class="text-sm text-text-muted">
          Your code is still saved in this browser.
        </p>
        <button
          type="button"
          class="min-h-11 rounded border border-border-strong px-4 text-text"
          onclick={reloadOffered ? reloadPage : retryEditor}
        >
          {reloadOffered ? 'Reload page' : 'Try again'}
        </button>
      </div>
    {/if}
    <div style:display={editorState === 'ready' ? 'block' : 'none'}>
      {#key attemptKey}
        <MonacoEditor
          value={source}
          language={current}
          label={`${currentName} solution editor`}
          onready={() => {
            editorState = 'ready';
            reloadOffered = false;
            editorRecovery.ready();
            onready?.();
          }}
          onfailed={editorFailed}
          onChange={(next) => {
            session?.setSource(current, next);
            liveSource = next;
          }}
        />
      {/key}
    </div>
    <p class="sr-only">Press Ctrl+M to move focus out of the editor.</p>
    <RunControls
      {busy}
      {sourceBytes}
      {limitBytes}
      {canRerunGhost}
      onRun={() => request('run')}
      onSubmit={() => request('submit')}
      onRerunGhost={requestGhost}
    />
    {#if atmosphere}
      {#await import('../familiar/guess/GuessBubble.svelte') then { default: GuessBubble }}
        <GuessBubble source={liveSource} language={current} />
      {/await}
    {/if}
  {:else}
    <p class="text-sm text-text-muted">
      No language is enabled for this problem.
    </p>
  {/if}
</section>
