<script lang="ts">
  import AppShell from '../../../lib/shell/AppShell.svelte';
  import SubmissionHistoryScreen from '../../../lib/submissions/SubmissionHistoryScreen.svelte';
</script>

<svelte:head>
  <title>Submission history — Counterspell</title>
  <meta
    name="description"
    content="Your complete Counterspell run and submission history."
  />
</svelte:head>

<AppShell>
  <SubmissionHistoryScreen />
</AppShell>
