<script>
  import { GRIP_RAIL } from './carry-frame.js';
  import { gripAnchors, handWidthUnits, hoverUnits } from './geometry.js';
  import { poseForPhase } from './hand-assets.js';

  /**
   * The two skeletal hands that hold the board rail and carry the bot's pieces.
   * Decorative: aria-hidden, no focusable element, no text, pointer-events none.
   * Positions come from the measured board geometry, in board units (1 unit = 1 square).
   * @type {{
   *   geometry?: { rect: {left: number, top: number}, sq: number } | null,
   *   art?: Record<'left' | 'right', Record<string, {src: string, width: number, height: number, anchor: {x: number, y: number}}>> | null,
   *   frame?: { hands: Record<'left' | 'right', {pos: {u: number, v: number}, width: number, phase: string}>,
   *             pieces: Array<{symbol: string, u: number, v: number}> } | null,
   *   snap?: { hand: 'left' | 'right', square: string } | null,
   *   orientation?: 'white' | 'black',
   *   pose?: 'idle' | 'watching' | 'thinking' | 'move' | 'capture' | 'check' | 'victorious' | 'defeated' | 'draw',
   *   small?: boolean,
   *   motion?: 'on' | 'off',
   *   onhanderror?: (hand: 'left' | 'right') => void
   * }}
   */
  let {
    geometry = null,
    art = null,
    frame = null,
    snap = null,
    orientation = 'white',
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
   * Where one hand is drawn when nothing is carried: its rest pose, the victory or defeat
   * variant, or a snap to the destination square.
   * @param {'left' | 'right'} hand
   */
  function restPlacement(hand) {
    const outward = hand === 'left' ? -1 : 1;
    const anchor = grip[hand];
    if (snap && snap.hand === hand) {
      const hover = hoverUnits(snap.square, orientation, handWidthUnits('release', small));
      return { u: hover.u, v: hover.v, poseName: 'release', dx: 0, dy: 0, flinch: false, outward: 0, twitch: false, widthUnits: handWidthUnits('release', small) };
    }
    switch (pose) {
      case 'victorious':
        return { u: anchor.u + outward * 0.3, v: anchor.v, poseName: 'release', dx: 0, dy: 0, flinch: false, outward: 0, twitch: false, widthUnits: handWidthUnits('release', small) };
      case 'defeated':
        return { u: anchor.u, v: anchor.v, poseName: 'grip', dx: 0, dy: 3, flinch: false, outward: 0, twitch: false, widthUnits: handWidthUnits('grip', small) };
      case 'check':
        return { u: anchor.u, v: anchor.v, poseName: 'grip', dx: 0, dy: 0, flinch: true, outward, twitch: false, widthUnits: handWidthUnits('grip', small) };
      default:
        return { u: anchor.u, v: anchor.v, poseName: 'grip', dx: 0, dy: 0, flinch: false, outward: 0, twitch: true, widthUnits: handWidthUnits('grip', small) };
    }
  }

  /**
   * Where one hand is drawn during a carry frame: the frame's position and phase pose.
   * @param {'left' | 'right'} hand
   */
  function framePlacement(hand) {
    const h = frame.hands[hand];
    return {
      u: h.pos.u,
      v: h.pos.v,
      poseName: poseForPhase(h.phase),
      dx: 0,
      dy: 0,
      flinch: false,
      outward: 0,
      twitch: false,
      widthUnits: h.width
    };
  }

  /**
   * Draw data for each hand, or null when nothing can be drawn (no geometry or no art).
   * The image's anchor sits on the target point, and the image is scaled to the hand width.
   */
  const hands = $derived.by(() => {
    if (!geometry || !art) return null;
    const { rect, sq } = geometry;
    const result = {};
    for (const hand of ['left', 'right']) {
      const place = frame ? framePlacement(hand) : restPlacement(hand);
      const entry = art[hand][place.poseName] ?? art[hand].grip;
      const widthPx = place.widthUnits * sq;
      const scale = widthPx / entry.width;
      const heightPx = entry.height * scale;
      const anchorX = entry.anchor.x * scale;
      const anchorY = entry.anchor.y * scale;
      const x = rect.left + place.u * sq + place.dx;
      const y = rect.top + place.v * sq + place.dy;
      result[hand] = {
        src: entry.src,
        left: x - anchorX,
        top: y - anchorY,
        width: widthPx,
        height: heightPx,
        originX: anchorX,
        originY: anchorY,
        imageWidth: entry.width,
        imageHeight: entry.height,
        flinch: place.flinch,
        outward: place.outward,
        twitch: place.twitch
      };
    }
    return result;
  });

  /** Airborne carried pieces, each drawn as one square of the board's own sprite. */
  const pieces = $derived.by(() => {
    if (!geometry || !frame) return [];
    const { rect, sq } = geometry;
    return frame.pieces.map((piece) => ({
      href: `#${piece.symbol}`,
      left: rect.left + (piece.u - 0.5) * sq,
      top: rect.top + (piece.v - 0.5) * sq,
      size: sq
    }));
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
          class:hand-twitch={hands[hand].twitch}
          src={hands[hand].src}
          alt=""
          draggable="false"
          width={hands[hand].imageWidth}
          height={hands[hand].imageHeight}
          decoding="async"
          style={`left:${hands[hand].left}px;top:${hands[hand].top}px;width:${hands[hand].width}px;height:${hands[hand].height}px;transform-origin:${hands[hand].originX}px ${hands[hand].originY}px;--flinch-x:${hands[hand].outward * 10}px;`}
          onerror={() => handFailed(hand)}
        />
      {/if}
    {/each}
    {#each pieces as piece, i (i)}
      <svg
        class="carried"
        viewBox="0 0 40 40"
        aria-hidden="true"
        focusable="false"
        style={`left:${piece.left}px;top:${piece.top}px;width:${piece.size}px;height:${piece.size}px;`}
      >
        <use href={piece.href} />
      </svg>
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

  .hand,
  .carried {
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

  /* Idle twitch: one finger's worth of motion. The whole grip turns 2 degrees about its
     fingertip for 0.5 s in each 3.5 s cycle, so it repeats no faster than every 3 s. The two
     hands are offset so they never move together. */
  .hand-twitch {
    animation: hand-twitch 3.5s ease-in-out infinite;
  }

  .hand-right.hand-twitch {
    animation-delay: 1.2s;
  }

  @keyframes hand-twitch {
    0%,
    71% {
      rotate: 0deg;
    }
    77% {
      rotate: 2deg;
    }
    84%,
    100% {
      rotate: 0deg;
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
