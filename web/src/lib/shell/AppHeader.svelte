<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  let { wide = false }: { wide?: boolean } = $props();
</script>

<header class="relative border-b border-border/70 bg-bg/60 backdrop-blur-sm">
  <div
    class={[
      'mx-auto flex flex-wrap items-center justify-between gap-y-1 px-4 py-3 sm:px-6',
      wide ? 'max-w-[75rem]' : 'max-w-5xl'
    ]}
  >
    <div class="flex items-center gap-2">
      <img
        data-testid="nav-creature"
        src="/art/creatures/skull-green-eyes.webp"
        width="32"
        height="32"
        alt=""
        aria-hidden="true"
        class="nav-creature h-8 w-8 object-contain"
      />
      <a
        href={resolve('/dashboard')}
        class="font-wordmark text-2xl tracking-wide text-text transition-colors hover:text-accent-candle-glow focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
      >
        Counterspell
      </a>
    </div>
    <nav class="flex items-center gap-1 text-sm" aria-label="App">
      <a
        href={resolve('/problems')}
        class="rounded px-3 py-1.5 text-text-muted transition-colors hover:bg-surface hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Problems
      </a>
      <a
        href={resolve('/break')}
        class="rounded px-3 py-1.5 text-text-muted transition-colors hover:bg-surface hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Break room
      </a>
      <a
        href={resolve('/settings/account')}
        aria-current={page.url.pathname === '/settings/account'
          ? 'page'
          : undefined}
        class="rounded px-3 py-1.5 text-text-muted transition-colors hover:bg-surface hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-[current=page]:bg-accent-moss-deep aria-[current=page]:text-text"
      >
        Settings
      </a>
    </nav>
  </div>
</header>

<style>
  .nav-creature {
    filter: saturate(0.92);
    transition:
      filter 180ms ease-out,
      transform 180ms ease-out;
  }

  header:hover .nav-creature,
  header:focus-within .nav-creature {
    filter: saturate(1) drop-shadow(0 0 0.55rem var(--accent-candle));
    transform: translateY(-1px);
  }

  @media (width < 24rem) {
    .nav-creature {
      display: none;
    }
  }
</style>
