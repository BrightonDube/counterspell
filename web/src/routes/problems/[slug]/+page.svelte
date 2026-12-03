<script lang="ts">
  import { page } from '$app/state';
  import Seo from '../../../lib/seo/Seo.svelte';
  import AppHeader from '../../../lib/shell/AppHeader.svelte';
  import ProblemWorkspace from '../../../lib/workspace/ProblemWorkspace.svelte';
  import type { ProblemDetail } from '../../../lib/api/types';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const slug = $derived(page.params.slug ?? '');
  let problem = $state<ProblemDetail | undefined>();

  // Navigating to another slug must drop the previous problem — otherwise the
  // title/description keep naming it while the next one loads.
  $effect(() => {
    if (slug) problem = undefined;
  });

  const title = $derived(
    problem
      ? `${problem.title} · Counterspell`
      : 'Problem workspace · Counterspell'
  );
  const description = $derived(
    problem
      ? `${problem.title} — a ${problem.difficulty} ${problem.track.name} problem in Counterspell.`
      : 'Solve a Counterspell problem with instant judge feedback.'
  );
</script>

<Seo {title} {description} path="/problems/{slug}" />

<div class="flex min-h-screen flex-col bg-bg text-text">
  <AppHeader wide />
  <main class="min-w-0 flex-1 px-4 py-6 sm:px-6">
    <ProblemWorkspace
      {slug}
      pending={data.pending}
      onready={(p) => (problem = p)}
    />
  </main>
</div>
