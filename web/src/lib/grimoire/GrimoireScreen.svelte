<script lang="ts">
  // dashboard-grimoire-v3 T62-T63: the Grimoire screen (Requirements 17.7, 17.8, 18.5, 1.2). It loads the catalogue,
  // and loads the dashboard only for a signed-in caller. A dashboard failure never blocks the catalogue.
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { loadCatalogue } from '../catalogue/client';
  import type { CatalogueList, CatalogueProblem } from '../catalogue/types';
  import { loadDashboard } from '../dashboard/client';
  import type { DashboardView } from '../dashboard/types';
  import { ApiRequestError } from '../api/client';
  import { session } from '../auth/session.svelte.js';
  import { buildCatalogueView } from './catalogue-view';
  import {
    activeChips,
    applyConceptParam,
    clearAll,
    expandedSchools,
    type FilterState
  } from './filters';
  import { continueTarget } from './continue-target';
  import './grimoire-layout.css';
  import GrimoireHeaderBand from './GrimoireHeaderBand.svelte';
  import GrimoireSidebar from './GrimoireSidebar.svelte';
  import GrimoireToolbar from './GrimoireToolbar.svelte';
  import GrimoireList from './GrimoireList.svelte';
  import Skeleton from '../shared/Skeleton.svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import { resolve } from '$app/paths';

  let {
    concept = null,
    loadList = loadCatalogue,
    loadDash = loadDashboard
  }: {
    /** The `?concept=` value, read once on mount by the route. */
    concept?: string | null;
    loadList?: () => Promise<CatalogueList>;
    loadDash?: () => Promise<DashboardView>;
  } = $props();

  type CatalogueState =
    | { kind: 'loading' }
    | { kind: 'error' }
    | { kind: 'ready'; list: CatalogueList };

  let catalogue = $state.raw<CatalogueState>({ kind: 'loading' });
  let dashboard = $state.raw<DashboardView | null>(null);
  let dashboardFailed = $state(false);
  let signedIn = $state(false);
  let filters = $state<FilterState>(clearAll());
  let collapsed = $state.raw<Set<string>>(new Set());
  let conceptApplied = false;

  const problems = $derived<CatalogueProblem[]>(
    catalogue.kind === 'ready' ? catalogue.list.problems : []
  );
  const totalPublished = $derived(
    catalogue.kind === 'ready' ? catalogue.list.totalPublished : null
  );
  const view = $derived(buildCatalogueView(problems, filters));
  const expanded = $derived(expandedSchools(view, filters, collapsed));
  const names = $derived({
    schoolName: (slug: string) =>
      view.schools.find((s) => s.slug === slug)?.name ?? slug,
    topicName: (slug: string) =>
      view.topics.find((t) => t.slug === slug)?.name ?? slug
  });
  const chips = $derived(activeChips(filters, names));
  const streakDays = $derived(
    signedIn && dashboard !== null && !dashboardFailed
      ? dashboard.streak.currentDays
      : null
  );
  const continueSlug = $derived(
    continueTarget(
      signedIn && dashboard !== null && !dashboardFailed
        ? dashboard.recentSubmissions.map((submission) => ({
            problemSlug: submission.problem.slug
          }))
        : null,
      problems
    )
  );
  const emptyKind = $derived(
    problems.length === 0 ? 'none-published' : 'no-matches'
  );

  async function loadCatalogueList(): Promise<void> {
    catalogue = { kind: 'loading' };
    try {
      const list = await loadList();
      catalogue = { kind: 'ready', list };
      if (!conceptApplied) {
        conceptApplied = true;
        const known = new Set(
          buildCatalogueView(list.problems, clearAll()).topics.map(
            (t) => t.slug
          )
        );
        filters = applyConceptParam(filters, concept, known);
      }
    } catch {
      catalogue = { kind: 'error' };
    }
  }

  async function loadSignedInDashboard(): Promise<void> {
    dashboardFailed = false;
    try {
      dashboard = await loadDash();
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        signedIn = false;
        return;
      }
      dashboardFailed = true;
    }
  }

  onMount(() => {
    void (async () => {
      await loadCatalogueList();
      try {
        await session.load();
      } catch {
        // A failed session check leaves the caller anonymous.
      }
      signedIn = session.status === 'signed_in';
      if (signedIn) await loadSignedInDashboard();
    })();
  });

  function toggleSchool(slug: string) {
    const next = new SvelteSet(collapsed);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    collapsed = next;
  }

  function openSpell(slug: string) {
    void goto(resolve('/problems/[slug]', { slug }));
  }

  function clearFilters() {
    filters = clearAll();
  }

  function selectSchool(slug: string | null) {
    filters = { ...filters, school: slug };
  }

  function toggleTopic(slug: string) {
    filters = {
      ...filters,
      topics: filters.topics.includes(slug)
        ? filters.topics.filter((topic) => topic !== slug)
        : [...filters.topics, slug]
    };
  }
</script>

<section class="grimoire" aria-labelledby="grimoire-title">
  {#if catalogue.kind === 'ready'}
    <GrimoireHeaderBand
      {signedIn}
      masteredCount={view.masteredCount}
      {totalPublished}
      shown={problems.length}
    />
  {:else}
    <h1 id="grimoire-title" class="mb-4 text-3xl font-semibold text-text">
      Grimoire
    </h1>
    <Skeleton height="10rem" />
  {/if}

  <div class="layout">
    <div class="side">
      <GrimoireSidebar
        schools={view.schools}
        topics={view.topics}
        selectedSchool={filters.school}
        selectedTopics={filters.topics}
        {streakDays}
        onSelectSchool={selectSchool}
        onToggleTopic={toggleTopic}
      />
    </div>

    <div class="main">
      <GrimoireToolbar
        {filters}
        onChange={(next) => (filters = next)}
        schools={view.schools}
        topics={view.topics}
        {chips}
        matchCount={view.matchCount}
        {signedIn}
        {problems}
        {continueSlug}
        {dashboardFailed}
        onOpen={openSpell}
      />

      {#if catalogue.kind === 'ready'}
        <GrimoireList
          groups={view.groups}
          {expanded}
          onToggle={toggleSchool}
          phase="ready"
          {emptyKind}
          onClearFilters={clearFilters}
        />
      {:else}
        <GrimoireList
          groups={[]}
          expanded={new Set()}
          onToggle={() => {}}
          phase={catalogue.kind === 'error' ? 'error' : 'loading'}
          onRetry={loadCatalogueList}
        />
      {/if}
    </div>
  </div>
</section>

<style>
  .layout {
    display: grid;
    margin-top: 1.5rem;
  }

  .side {
    min-width: 0;
  }

  .main {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    min-width: 0;
  }
</style>
