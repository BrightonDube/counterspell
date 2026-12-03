<script lang="ts">
  // The workspace layout. Desktop shows the problem beside the editor in a 420 px left column.
  // Tablet (768-1199px) and narrow layouts stack the problem, the editor and the results in
  // reading order with no drawers; every panel stays visible. A persistent status strip
  // shows the run phase. The results region shows the live run, or the last finished run
  // until its replacement finishes. The shell never invents a result.
  import { onDestroy, onMount, untrack } from 'svelte';
  import { createRunMarks, markWorkspace } from '../performance';
  import type { LanguageSummary, ProblemDetail } from '../api/types';
  import {
    createSpeechGuard,
    loadPreferences,
    savePreferences,
    type FamiliarDeps,
    type FamiliarPrefs,
    type SpeechResult
  } from '../api/familiar';
  import {
    applyComplexity,
    applyMeasuredFamiliar,
    applyTerminal,
    initialFamiliarState,
    type FamiliarState
  } from '../familiar/familiar-state';
  import { requestAuthoredHint, type AuthoredHint } from '../api/hints';
  import { requestSpeechOnce } from '../familiar/bubble/request';
  import FamiliarRail from '../familiar/FamiliarRail.svelte';
  import RailFamiliar from '../familiar/RailFamiliar.svelte';
  import {
    decideLiveReaction,
    localStorageMarkerStore,
    reactionKind,
    type ReactionKind
  } from '../familiar/seen-result';
  import { runOutcomeLabel, statusLabel } from './test-rows';
  import { session as authSession } from '../auth/session.svelte.js';
  import ConsolePanel from './ConsolePanel.svelte';
  import { buildConsoleEntries } from './console-view';
  import EfficiencyTab from './EfficiencyTab.svelte';
  import { efficiencyModel } from './efficiency-view';
  import ResultsTabs from './ResultsTabs.svelte';
  import EditorPanel from './EditorPanel.svelte';
  import GhostHuntTab from './GhostHuntTab.svelte';
  import GhostEngineCard from './GhostEngineCard.svelte';
  import { ghostCardModel } from './ghost-card';
  import MobileRunBar from './MobileRunBar.svelte';
  import { runGate } from './run-gate';
  import HintsTab from './HintsTab.svelte';
  import {
    failRung,
    initialLadder,
    receiveRung,
    requestNext,
    type LadderState
  } from './hint-ladder';
  import ProblemPane from './ProblemPane.svelte';
  import StatusAnnouncer from './StatusAnnouncer.svelte';
  import SubmissionsTab from './SubmissionsTab.svelte';
  import TestResultsTab from './TestResultsTab.svelte';
  import { resultRows } from './result-rows';
  import { outcomeModel } from './outcome';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { createMotion } from '../motion/motion.svelte';
  import {
    browserRunSessionDeps,
    createRunSession,
    type RunRequest,
    type RunSessionDeps,
    type RunSessionSnapshot
  } from './run-session';

  let {
    problem,
    languages,
    reducedMotion,
    atmosphere,
    sessionDeps = browserRunSessionDeps,
    familiarDeps = {
      loadPreferences,
      savePreferences,
      requestSpeech: requestSpeechOnce
    },
    requestHint = requestAuthoredHint
  }: {
    problem: ProblemDetail;
    languages: LanguageSummary[];
    /** Pins reduced motion for tests. Production reads the spec-1 motion helper. */
    reducedMotion?: boolean;
    /** Force the stage-4 atmosphere (Familiar, guess bubble) on. Tests inject
     * this; production derives it from the `monaco-ready` mark. */
    atmosphere?: boolean;
    sessionDeps?: RunSessionDeps;
    familiarDeps?: FamiliarDeps;
    /** Asks for one authored hint rung. Tests inject a fake. */
    requestHint?: (submissionId: string, rung: number) => Promise<AuthoredHint>;
  } = $props();

  // One markup tree for every width. CSS breakpoints on `.workspace-shell` set the columns (T55).
  let shellRoot = $state<HTMLElement | undefined>();
  const motion = createMotion(() => shellRoot);
  const motionValue = $derived(reducedMotion ?? motion.reducedMotion);

  let problemOpen = $state(true);

  let runs = $state<RunSessionSnapshot>({ phase: 'idle' });
  let consoleOpen = $state(false);
  let consoleRunId = $state<string | undefined>(undefined);
  let consoleAutoOpened = false;
  let consoleCollapsed = false;
  const consoleEntries = $derived(
    buildConsoleEntries({
      tests:
        runs.phase === 'finished' && runs.view
          ? runs.view.tests
          : (runs.stream?.tests ?? runs.view?.tests ?? []),
      terminal: runs.stream?.terminal
    })
  );
  // Session deps are injected once at mount; swapping them mid-run is not supported.
  const session = createRunSession(
    untrack(() => sessionDeps),
    (next) => {
      runs = next;
    }
  );
  const inProgress = $derived(
    runs.phase === 'starting' ||
      runs.phase === 'streaming' ||
      runs.phase === 'loading'
  );
  const statusStrip = $derived.by(() => {
    if (runs.phase === 'starting') return 'Starting the run…';
    if (runs.phase === 'failed') return 'Run could not start';
    if (inProgress) return statusLabel(runs.stream?.status ?? 'queued');
    if (runs.phase === 'finished' && runs.view)
      return statusLabel(runs.view.status);
    return 'No run yet';
  });

  $effect(() => {
    if (runs.runId !== consoleRunId) {
      consoleRunId = runs.runId;
      consoleOpen = false;
      consoleAutoOpened = false;
      consoleCollapsed = false;
    }
    if (
      runs.runId !== undefined &&
      runs.phase === 'finished' &&
      consoleEntries.length > 0 &&
      !consoleAutoOpened &&
      !consoleCollapsed
    ) {
      consoleOpen = true;
      consoleAutoOpened = true;
    }
  });

  function toggleConsole(): void {
    if (consoleOpen) {
      consoleOpen = false;
      consoleCollapsed = true;
    } else {
      consoleOpen = true;
    }
  }

  // Polite announcements for the phase changes a screen-reader user would miss.
  // Identical text never repeats, so only transitions speak.
  const announcement = $derived.by((): string => {
    switch (runs.phase) {
      case 'starting':
        return 'Starting the run.';
      case 'streaming':
        return statusLabel(runs.stream?.status ?? 'queued');
      case 'loading':
        return 'Fetching the result.';
      case 'finished':
        return runs.stream?.terminal
          ? `Finished: ${runOutcomeLabel(runs.stream.terminal)}.`
          : 'Finished.';
      case 'failed':
        return 'The run could not be started.';
      default:
        return '';
    }
  });

  onDestroy(() => session.cancel());

  // Stage-4 atmosphere waits for stage 2: the Familiar, its media and the
  // preference fetch mount only once the editor is usable. The performance mark
  // is the ordering signal so no props have to be drilled; a generous fallback
  // keeps the mascot reachable even if the editor never reports ready.
  let atmosphereReady = $state(false);
  const atmosphereOn = $derived(atmosphere ?? atmosphereReady);
  onMount(() => {
    if (atmosphere || typeof PerformanceObserver === 'undefined') {
      // Forced (tests) and environments without the API get the atmosphere eagerly.
      atmosphereReady = true;
      return;
    }
    // Marks survive for the document's life: only a monaco-ready created after
    // THIS shell mounted counts — an earlier editor's mark must not open the
    // atmosphere before the current editor is usable.
    const mountedAt = performance.now();
    const freshReady = () =>
      performance
        .getEntriesByName('monaco-ready')
        .some((e) => e.startTime >= mountedAt);
    if (freshReady()) {
      atmosphereReady = true;
      return;
    }
    const observer = new PerformanceObserver((list) => {
      if (list.getEntries().some((e) => e.name === 'monaco-ready')) {
        atmosphereReady = true;
        observer.disconnect();
      }
    });
    observer.observe({ type: 'mark' });
    const fallback = setTimeout(() => (atmosphereReady = true), 30_000);
    return () => {
      observer.disconnect();
      clearTimeout(fallback);
    };
  });

  // Timing marks for the browser performance check. Fixed names only; no run id or source.
  onMount(() => markWorkspace('workspace-shell-interactive'));
  const runMarks = createRunMarks();
  $effect(() => {
    const runId = runs.runId;
    if (runId === undefined) return;
    if ((runs.stream?.lastSeq ?? 0) > 0) runMarks.event(runId);
    if (runs.phase === 'finished') runMarks.terminal(runId);
  });

  const canRerunGhost = $derived(runs.stream?.ghost !== undefined);
  // The editor owns the source, so "Run with this input" asks it to post the stored ghost.
  let editorPanel = $state<{
    runStoredGhost(): void;
    runMode(mode: 'run' | 'submit'): void;
  }>();
  // The run gate lives in the shell (T54). The editor reports its load state and source size.
  let editorReport = $state({
    editorState: 'loading' as 'loading' | 'ready' | 'failed',
    sourceBytes: 0,
    limitBytes: 0
  });
  const gate = $derived(
    runGate({
      languagesOffered: languages.length,
      editorState: editorReport.editorState,
      inProgress,
      sourceBytes: editorReport.sourceBytes,
      maxSourceBytes: editorReport.limitBytes,
      retryAt: null,
      now: Date.now()
    })
  );
  function runStoredGhostInput(): void {
    editorPanel?.runStoredGhost();
  }
  // The Ghost Engine card opens the Ghost hunt tab. A forced tab is cleared when the learner picks a tab.
  let forcedTab = $state<'ghost' | null>(null);
  function openGhostTab(): void {
    forcedTab = 'ghost';
  }
  const ghostCard = $derived(
    ghostCardModel({
      stream: runs.stream,
      phase: runs.phase,
      entryPoint: problem.signature.functionName
    })
  );

  // The measured-only Familiar state. Only stream facts reach it; the mood can
  // never be guessed from edits or speech.
  const familiar = $derived.by((): FamiliarState => {
    const stream = runs.stream;
    let state = initialFamiliarState();
    if (!stream) return state;
    if (stream.complexity) state = applyComplexity(state, stream.complexity);
    if (stream.familiar) state = applyMeasuredFamiliar(state, stream.familiar);
    if (stream.terminal?.kind === 'done') {
      state = applyTerminal(state, {
        verdict: stream.terminal.verdict,
        hasBench: stream.benchSizes.length > 0
      });
    }
    return state;
  });

  // Mute/hide choices. Saved through the API; a failed save keeps the local choice.
  // Signed-out visits never ask — the 401 is expected noise, and the request is
  // not part of the shell anyway, so it waits for the atmosphere stage. A direct
  // workspace visit has no AppShell to resolve the store, so an `unknown` status
  // is asked once here — the probe endpoint answers 200 signed in or out.
  let prefs = $state<FamiliarPrefs>({ muted: false, hidden: false });
  // Per-field touches: a toggle that beats the pending read wins that field, and
  // the late read still applies the fields the learner never touched.
  const prefsTouched = { muted: false, hidden: false };
  $effect(() => {
    if (!atmosphereOn) return;
    if (authSession.status === 'unknown') {
      authSession.load().catch(() => {});
      return;
    }
    if (authSession.status !== 'signed_in') return;
    untrack(() => familiarDeps)
      .loadPreferences()
      .then((loaded) => {
        if (loaded === null) return;
        prefs = {
          ...loaded,
          muted: prefsTouched.muted ? prefs.muted : loaded.muted,
          hidden: prefsTouched.hidden ? prefs.hidden : loaded.hidden
        };
      })
      .catch(() => {});
  });

  function onPrefsChange(next: FamiliarPrefs): void {
    // The server merges every named field, so a toggle may only send the field
    // it changed — otherwise a pending read's default would clobber the saved
    // sibling preference.
    const changed: Partial<FamiliarPrefs> = {};
    if (next.muted !== prefs.muted) {
      changed.muted = next.muted;
      prefsTouched.muted = true;
    }
    if (next.hidden !== prefs.hidden) {
      changed.hidden = next.hidden;
      prefsTouched.hidden = true;
    }
    if (changed.muted === undefined && changed.hidden === undefined) return;
    prefs = { ...prefs, ...changed };
    // A signed-out toggle stays local — the save endpoint needs a session.
    if (authSession.status !== 'signed_in') return;
    familiarDeps.savePreferences(changed).catch(() => {});
  }

  // One reaction per live result (T51). The stored marker is the last run id that reacted, read and written
  // through the spec-1 marker store. A replayed or reloaded result has no live stream and never reacts.
  // Signed-out visits use the `anon` key. Muted and reduced-motion visitors still get the marker, without
  // the animation (RailFamiliar decides that).
  const markers = localStorageMarkerStore(
    typeof localStorage === 'undefined' ? undefined : localStorage
  );
  let reaction = $state<ReactionKind | null>(null);
  let reactionSeq = $state(0);
  $effect(() => {
    if (runs.phase !== 'finished' || runs.runId === undefined) return;
    if (runs.stream?.terminal === undefined) return;
    const runId = runs.runId;
    const terminal = runs.stream.terminal;
    const userKey =
      authSession.status === 'signed_in' && authSession.user
        ? authSession.user.id
        : 'anon';
    const decision = untrack(() => {
      const marker = markers.read(userKey);
      return decideLiveReaction(marker, { runId, live: true });
    });
    if (!decision.react) return;
    untrack(() => {
      markers.write(userKey, decision.nextMarker ?? runId);
      reaction = reactionKind({
        verdict: terminal.kind === 'done' ? terminal.verdict : null,
        mood: familiar.mood,
        errored: terminal.kind !== 'done'
      });
      reactionSeq += 1;
    });
  });

  function toggleMute(): void {
    onPrefsChange({ muted: !prefs.muted, hidden: prefs.hidden });
  }

  function toggleHide(): void {
    onPrefsChange({ muted: prefs.muted, hidden: !prefs.hidden });
  }

  // One speech request per finished run. The guard covers remounts and reconnects.
  const speechGuard = createSpeechGuard();
  let speech = $state<SpeechResult | null>(null);
  let speechPending = $state(false);
  let speechRunId = '';
  $effect(() => {
    if (runs.phase !== 'finished' || runs.runId === undefined) return;
    // The speech endpoint needs a session — a signed-out finish never asks.
    if (authSession.status !== 'signed_in') return;
    // Speech off means the page never asks, so the code is not sent anywhere.
    if (prefs.speech === 'off') return;
    const runId = runs.runId;
    if (runId === speechRunId) return;
    if (!speechGuard.claim(runId)) return;
    speech = null;
    speechRunId = runId;
    speechPending = true;
    untrack(() => familiarDeps)
      .requestSpeech(runId)
      .then((result) => {
        if (speechRunId === runId) speech = result;
      })
      .catch(() => {})
      .finally(() => {
        if (speechRunId === runId) speechPending = false;
      });
  });

  // The authored ladder belongs to one finished run. A new run starts a new ladder; the server
  // keeps what was already revealed, so asking again for a rung is safe.
  const HINT_RUNGS = 4;
  let ladder = $state<LadderState>(initialLadder(HINT_RUNGS));
  let ladderRunId = '';
  $effect(() => {
    const runId = runs.phase === 'finished' ? runs.runId : undefined;
    if (runId === undefined || runId === ladderRunId) return;
    ladderRunId = runId;
    ladder = initialLadder(HINT_RUNGS);
  });

  // The Hints tab shows the ladder of the finished run only. Before that it is locked.
  const hintsStatus = $derived<'locked' | 'loading' | 'error' | 'ready'>(
    runs.phase !== 'finished' || runs.runId === undefined
      ? 'locked'
      : ladder.error !== null
        ? 'error'
        : ladder.pending !== null
          ? 'loading'
          : 'ready'
  );
  const hintsNextRung = $derived<number | null>(
    ladder.complete === true ||
      ladder.capReached ||
      ladder.revealed.length >= ladder.total
      ? null
      : ladder.revealed.length + 1
  );
  const signInHref = $derived(
    resolve(`/login?return_to=${encodeURIComponent(page.url.pathname)}`)
  );

  // Test rows for the results region: the live stream, or the last finished run until a new one starts.
  const resultRowsModel = $derived(
    resultRows({
      phase: runs.phase,
      mode: runs.mode,
      stream: runs.stream,
      view: runs.view,
      previous: runs.view,
      samples: problem.samples
    })
  );
  const outcomeView = $derived(
    runs.stream?.terminal !== undefined
      ? outcomeModel(runs.stream.terminal, runs.stream.tests)
      : null
  );

  async function onNextHint(): Promise<void> {
    // Only ask for the ladder the page is showing. A click before the ladder has switched to a
    // newly finished run does nothing, so no rung is left pending without a request.
    const runId = runs.phase === 'finished' ? runs.runId : undefined;
    if (runId === undefined || runId !== ladderRunId) return;
    const next = requestNext(ladder);
    ladder = next.state;
    if (next.rung === null) return;
    const rung = next.rung;
    try {
      const hint = await requestHint(runId, rung);
      if (runId === ladderRunId) ladder = receiveRung(ladder, rung, hint.text);
    } catch {
      // A fixed line: the server's own message is never shown here.
      if (runId === ladderRunId) {
        ladder = failRung(
          ladder,
          rung,
          'This hint could not be loaded. Try again.'
        );
      }
    }
  }

  function requestRun(request: RunRequest): void {
    const ghost = request.ghost ? runs.stream?.ghost : undefined;
    session.start({
      problem: problem.slug,
      lang: request.lang,
      code: request.code,
      mode: request.mode,
      ghostInput: ghost?.input,
      ghostSourceId: ghost === undefined ? undefined : runs.stream?.runId
    });
  }
</script>

{#snippet problemContent()}
  <ProblemPane {problem} hints={hintsTab} submissions={submissionsTab} />
{/snippet}

{#snippet hintsTab()}
  <HintsTab
    status={hintsStatus}
    revealed={ladder.revealed}
    nextRung={hintsNextRung}
    pending={ladder.pending !== null}
    {signInHref}
    onNext={onNextHint}
  />
{/snippet}

{#snippet submissionsTab()}
  <SubmissionsTab problem={problem.slug} {languages} {signInHref} />
{/snippet}

{#snippet testResults()}
  <TestResultsTab
    model={resultRowsModel}
    outcome={outcomeView}
    onRunAgain={() => editorPanel?.runMode('run')}
  />
{/snippet}

{#snippet resultsContent()}
  <StatusAnnouncer message={announcement} label="Run announcements" srOnly />
  {#if runs.error}
    <p role="alert" class="text-sm text-danger">
      {#if runs.errorCode === 'unauthenticated'}
        <a
          class="underline underline-offset-4 hover:text-text"
          href={resolve(
            `/login?return_to=${encodeURIComponent(page.url.pathname)}`
          )}
        >
          {runs.error}
        </a>
      {:else}
        {runs.error}
      {/if}
    </p>
  {/if}
  {#if inProgress}
    <p role="status" class="text-sm text-text-muted">
      {statusStrip}
    </p>
  {/if}
  <ResultsTabs
    consoleCount={consoleEntries.length}
    hasGhost={runs.stream !== undefined}
    forceTab={forcedTab}
    onSelect={() => (forcedTab = null)}
  >
    {#snippet tests()}
      {@render testResults()}
    {/snippet}
    {#snippet consoleBody()}
      <ConsolePanel
        entries={consoleEntries}
        open={consoleOpen}
        onToggle={toggleConsole}
      />
    {/snippet}
    {#snippet efficiency()}
      <EfficiencyTab
        model={efficiencyModel({
          phase: runs.phase,
          stream: runs.stream,
          view: runs.view
        })}
      />
    {/snippet}
    {#snippet ghost()}
      {#if runs.stream}
        <GhostHuntTab
          status={runs.stream.status}
          ghost={runs.stream.ghost ?? null}
          shrinkSteps={runs.stream.shrinkSteps}
          reducedMotion={motionValue}
          onRunInput={runStoredGhostInput}
        />
      {/if}
    {/snippet}
  </ResultsTabs>
  {#if runs.stream}
    <GhostEngineCard
      model={ghostCard}
      reducedMotion={motionValue}
      onOpenHunt={openGhostTab}
      onRunInput={runStoredGhostInput}
    />
  {/if}
{/snippet}

{#snippet railColumn()}
  <section
    aria-label="Familiar rail"
    class="flex min-w-0 flex-col gap-3 rounded border border-border bg-surface p-4"
  >
    {#if atmosphereOn}
      <FamiliarRail
        muted={prefs.muted}
        hidden={prefs.hidden}
        onMute={toggleMute}
        onHide={toggleHide}
        runFinished={runs.phase === 'finished'}
        {speechPending}
        {speech}
      >
        <RailFamiliar
          stream={runs.stream}
          hidden={prefs.hidden}
          muted={prefs.muted}
          {reaction}
          {reactionSeq}
          onShow={toggleHide}
        />
      </FamiliarRail>
    {/if}
  </section>
{/snippet}

{#snippet editorColumn()}
  {@render editor()}
  <section
    aria-label="Results"
    class="flex flex-col gap-3 rounded border border-border bg-surface p-4"
  >
    {@render resultsContent()}
  </section>
{/snippet}

{#snippet problemAside()}
  <div class="flex flex-col gap-3">
    <button
      type="button"
      class="min-h-11 self-start rounded border border-border-strong px-4 text-text"
      aria-expanded={problemOpen}
      aria-controls="problem-region"
      onclick={() => (problemOpen = !problemOpen)}
    >
      {problemOpen ? 'Hide problem' : 'Show problem'}
    </button>
    <aside
      id="problem-region"
      aria-label="Problem"
      class="rounded border border-border bg-surface p-4"
      hidden={!problemOpen}
    >
      {@render problemContent()}
    </aside>
  </div>
{/snippet}

{#snippet editor()}
  <EditorPanel
    bind:this={editorPanel}
    {problem}
    {languages}
    busy={inProgress}
    {canRerunGhost}
    atmosphere={atmosphereOn}
    onRequest={requestRun}
    onGateReport={(report) => (editorReport = report)}
  />
{/snippet}

<div class="workspace-shell" bind:this={shellRoot}>
  <!-- Costume layer: one candle-glow hairline along the frame's top edge. Pure
       decoration: aria-hidden, pointer-events none, and no script ever queries
       it, so its absence can never produce a console warning. -->
  <div class="workspace-ember" aria-hidden="true"></div>
  <p
    role="status"
    aria-label="Run status"
    class="run-status rounded border border-border bg-surface px-4 py-3 text-sm text-text"
  >
    {statusStrip}
  </p>
  <div class="shell-problem">
    {@render problemAside()}
  </div>
  <div class="shell-editor flex min-w-0 flex-col gap-4">
    {@render editorColumn()}
  </div>
  <div class="shell-rail flex min-w-0 flex-col gap-4">
    {@render railColumn()}
  </div>
</div>

<!-- Below 768 px this bar is the run control (workspace-v3 T54). CSS hides it on wider layouts. -->
<MobileRunBar
  {gate}
  onRun={() => editorPanel?.runMode('run')}
  onSubmit={() => editorPanel?.runMode('submit')}
/>

<style>
  /* Breakpoints (viewport.ts): 1280 px and up is three columns, 1024 to 1279 px a compact rail,
     768 to 1023 px and narrower stacks the problem, editor and rail in reading order. */
  .workspace-shell {
    position: relative;
    display: grid;
    gap: 1rem;
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
  }
  .run-status {
    grid-column: 1 / -1;
    margin: 0;
  }
  @media (min-width: 1280px) {
    .workspace-shell {
      grid-template-columns: 420px minmax(0, 1fr) 300px;
    }
  }
  @media (min-width: 1024px) and (max-width: 1279px) {
    .workspace-shell {
      grid-template-columns: 360px minmax(0, 1fr) 240px;
    }
  }
</style>
