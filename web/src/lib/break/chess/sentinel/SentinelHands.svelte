<script>
  import { GRIP_RAIL } from './carry-frame.js';
  import { gripAnchors, handWidthUnits } from './geometry.js';

  /**
   * The two skeletal hands that hold the board rail (and, in later steps, carry pieces).
   * Decorative: aria-hidden, no focusable element, no text, pointer-events none.
   * Positions come from the measured board geometry, in board units (1 unit = 1 square).
   * @type {{
   *   geometry?: { rect: {left: number, top: number}, sq: number } | null,
   *   art?: Record<'left' | 'right', Record<string, {src: string, width: number, height: number, anchor: {x: number, y: number}}>> | null,
   *   pose?: 'idle' | 'watching' | 'thinking' | 'move' | 'capture' | 'check' | 'victorious' | 'defeated' | 'draw',
   *   small?: boolean,
   *   motion?: 'on' | 'off',
   *   onhanderror?: (hand: 'left' | 'right') => void
   * }}
   */
  let {
    geometry = null,
    art = null,
    pose = 'idle',
    small = false,
    motion = 'on',
    onhanderror = () => {}
  } = $props();

  /** Hands whose image failed to load. A failed hand is hidden for the rest of the page. */
  let broken = $state({ left: false, right: false });

  /** Grip anchors on the rail, in board units. They do not depend on the board size. */
  const grip = gripAnchors(GRIP_RAIL);

  /**
   * Where each hand is drawn for the current pose, in board units, plus its pose name and
   * any extra offset in pixels. Only the rest poses are drawn here; the carry adds frames.
   */
  function restPlacement(hand) {
    const outward = hand === 'left' ? -1 : 1;
    const anchor = grip[hand];
    switch (pose) {
      case 'victorious':
        return { u: anchor.u + outward * 0.3, v: anchor.v, poseName: 'release', dx: 0, dy: 0, flinch: false };
      case 'defeated':
        return { u: anchor.u, v: anchor.v, poseName: 'grip', dx: 0, dy: 3, flinch: false };
      case 'check':
        return { u: anchor.u, v: anchor.v, poseName: 'grip', dx: 0, dy: 0, flinch: true, outward };
      default:
        return { u: anchor.u, v: anchor.v, poseName: 'grip', dx: 0, dy: 0, flinch: false };
    }
  }

  /**
   * Draw data for each hand, or null when nothing can be drawn (no geometry or no art).
   * @type {Record<'left' | 'right', {src: string, left: number, top: number, width: number, height: number, flinch: boolean, outward: number}> | null}
   */
  const hands = $derived.by(() => {
    if (!geometry || !art) return null;
    const { rect, sq } = geometry;
    const result = {};
    for (const hand of /** @type {const} */ (['left', 'right'])) {
      const place = restPlacement(hand);
      const entry = art[hand][place.poseName] ?? art[hand].grip;
      const widthPx = handWidthUnits('grip', small) * sq;
      const scale = widthPx / entry.width;
      const heightPx = entry.height * scale;
      const x = rect.left + place.u * sq + place.dx;
      const y = rect.top + place.v * sq + place.dy;
      result[hand] = {
        src: entry.src,
        left: x - entry.anchor.x * scale,
        top: y - entry.anchor.y * scale,
        width: widthPx,
        height: heightPx,
        imageWidth: entry.width,
        imageHeight: entry.height,
        flinch: place.flinch,
        outward: place.outward ?? 0
      };
    }
    return result;
  });

  /** Mark a hand as broken, hide it and tell the route. */
  function handFailed(hand) {
    broken = { ...broken, [hand]: true };
    onhanderror(hand);
  }
</script>

{#if hands}
  <div class="sentinel-hands" aria-hidden="true" data-motion={motion} style="pointer-events: none;">
    {#each ['left', 'right'] as hand (hand)}
      {#if !broken[hand]}
        <img
          class="hand hand-{hand}"
          class:hand-flinch={hands[hand].flinch}
          src={hands[hand].src}
          alt=""
          draggable="false"
          width={hands[hand].imageWidth}
          height={hands[hand].imageHeight}
          decoding="async"
          style={`left:${hands[hand].left}px;top:${hands[hand].top}px;width:${hands[hand].width}px;height:${hands[hand].height}px;--flinch-x:${hands[hand].outward * 10}px;`}
          onerror={() => handFailed(hand)}
        />
      {/if}
    {/each}
  </div>
{/if}

<style>
  .sentinel-hands {
    position: absolute;
    inset: 0;
    overflow-x: clip;
    overflow-y: visible;
    z-index: 1;
    pointer-events: none;
  }

  .hand {
    position: absolute;
    top: 0;
    left: 0;
    display: block;
    max-width: none;
    user-select: none;
    pointer-events: none;
  }

  /* The check flinch: 480 ms, the hand moves 10 px outward along the rail and back. */
  .hand-flinch {
    animation: hand-flinch 480ms ease-out 1;
  }

  @keyframes hand-flinch {
    0%,
    100% {
      translate: 0 0;
    }
    40% {
      translate: var(--flinch-x, 0) 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .sentinel-hands,
    .sentinel-hands * {
      animation: none !important;
      transition: none !important;
    }
  }
</style>
