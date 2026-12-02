<script lang="ts">
  import { markWorkspace } from '../performance';
  // Loads the problem and its languages for one slug. A new slug or a leave cancels the older request,
  // so a slow response can never replace the page the learner is looking at.
  import { loadLanguages } from '../api/languages';
  import { ApiRequestError } from '../api/client';
  import { loadProblem } from '../api/problems';
  import type { LanguageSummary, ProblemDetail } from '../api/types';
  import WorkspaceShell from './WorkspaceShell.svelte';
  import WorkspaceSkeleton from './WorkspaceSkeleton.svelte';
  import WorkspaceError from './WorkspaceError.svelte';

  let {
    slug,
    pending,
    onready
  }: {
    slug: string;
    /** The route's own load() request, started at module evaluation. Direct
     * renders (tests) omit it and the component fetches on mount instead. */
    pending?: Promise<[ProblemDetail, LanguageSummary[]]>;
    /** Lets the route write the real title/description once the problem arrives (AQ01). */
    onready?: (problem: ProblemDetail) => void;
  } = $props();

  type LoadState =
    | { kind: 'loading' }
    | { kind: 'ready'; problem: ProblemDetail; languages: LanguageSummary[] }
    | { kind: 'error'; message: string }
    | { kind: 'not_found' };

  let loadState = $state<LoadState>({ kind: 'loading' });
  /** Bumped by "Try again". A non-zero value means both loaders run again, not the route's first request. */
  let attempt = $state(0);

  $effect(() => {
    const requested = slug;
    const retryKey = attempt;
    const request = retryKey === 0 ? pending : undefined;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    loadState = { kind: 'loading' };

    // The route hands over a fetch it started during load(); direct renders
    // (tests, story mounts) start their own here instead.
    (
      request ??
      Promise.all([loadProblem(requested, options), loadLanguages(options)])
    )
      .then(([problem, languages]) => {
        if (!controller.signal.aborted) {
          // The picker may only offer languages this problem actually supports — a starter row
          // plus an enabled driver — or selecting one shows a blank editor (LC01/LC04).
          const enabled = new Set(problem.enabledLanguages);
          loadState = {
            kind: 'ready',
            problem,
            languages: languages.filter((language) => enabled.has(language.id))
          };
          markWorkspace('problem-detail-loaded');
          onready?.(problem);
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiRequestError && error.status === 404) {
          loadState = { kind: 'not_found' };
          return;
        }
        // Only the server's own safe messages are shown. Anything else gets a fixed line.
        loadState = {
          kind: 'error',
          message:
            error instanceof ApiRequestError
              ? error.message
              : 'The workspace could not load. Try again later.'
        };
      });

    return () => controller.abort();
  });
</script>

{#if loadState.kind === 'loading'}
  <WorkspaceSkeleton />
{:else if loadState.kind === 'not_found'}
  <WorkspaceError notFound />
{:else if loadState.kind === 'error'}
  <WorkspaceError message={loadState.message} onretry={() => (attempt += 1)} />
{:else}
  <WorkspaceShell problem={loadState.problem} languages={loadState.languages} />
{/if}
