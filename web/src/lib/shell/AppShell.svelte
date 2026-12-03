<script lang="ts">
  // Shared chrome for the signed-in app: the same approved graveyard world as the
  // landing and sign-in screens, dimmed hard so work surfaces stay readable, with
  // the Creepster wordmark as the way home.
  import { onMount } from 'svelte';
  import AppHeader from './AppHeader.svelte';
  import { session } from '../auth/session.svelte.js';

  let {
    children,
    wide = false
  }: { children?: import('svelte').Snippet; wide?: boolean } = $props();

  // Resolve the session once for every shell-wrapped route. Pages reuse this
  // answer instead of probing their own auth state (AUD-20); a failed check is
  // not fatal — each page still handles its own API errors.
  onMount(() => {
    void session.load().catch(() => {});
  });
</script>

<main class="relative min-h-screen overflow-hidden bg-bg text-text">
  <img
    src="/art/landing/moon-graveyard-poster-960.webp"
    srcset="/art/landing/moon-graveyard-poster-960.webp 960w, /art/landing/moon-graveyard-poster-1920.webp 1920w"
    sizes="100vw"
    alt=""
    class="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-20"
  />
  <div class="scrim pointer-events-none fixed inset-0"></div>

  <AppHeader {wide} />

  <div
    class={[
      'relative mx-auto px-4 py-6 sm:px-6',
      wide ? 'max-w-[75rem]' : 'max-w-5xl'
    ]}
  >
    {@render children?.()}
  </div>
</main>

<style>
  .scrim {
    background: radial-gradient(
      ellipse at center,
      color-mix(in oklab, var(--bg) 72%, transparent) 0%,
      color-mix(in oklab, var(--bg) 92%, transparent) 100%
    );
  }
</style>
