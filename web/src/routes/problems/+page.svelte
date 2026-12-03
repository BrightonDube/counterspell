<script lang="ts">
  // The Grimoire catalogue route (dashboard-grimoire-v3 T63, Requirements 1.2, 3.6, 3.7). The route only composes the
  // page. The layout, data loading and states live in GrimoireScreen. Difficulty uses neutral colours, so status
  // colour is kept for pass and failure only.
  import { page } from '$app/state';
  import { browser } from '$app/env';
  import AppShell from '../../lib/shell/AppShell.svelte';
  import Seo from '../../lib/seo/Seo.svelte';
  import GrimoireScreen from '../../lib/grimoire/GrimoireScreen.svelte';

  // `url.searchParams` throws during prerendering, so the concept is read in the browser only.
  const concept = $derived(
    browser ? page.url.searchParams.get('concept') : null
  );
</script>

<Seo
  title="Grimoire · Counterspell"
  description="Browse the Counterspell catalogue by school, difficulty and topic, and pick your next spell."
  path="/problems"
/>

<AppShell wide>
  <GrimoireScreen {concept} />
</AppShell>
