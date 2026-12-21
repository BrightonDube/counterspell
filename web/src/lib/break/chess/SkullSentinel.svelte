<script>
  import { pupilOffsets, restLook, SOCKETS } from './sentinel/eyes.js';

  /**
   * The skull opponent (CH06): the approved raster sentinel leaning over the
   * board. It watches the last move's file, patrols side to side while a game
   * runs, scans faster while the engine thinks, and swaps to blood-red eyes
   * only when the bot wins. Decorative: aria-hidden, pointer-events none, and
   * every loop collapses under prefers-reduced-motion.
   * @type {{
   *   state?:
   *     | 'idle' | 'watching' | 'thinking' | 'move' | 'capture' | 'check'
   *     | 'victorious' | 'defeated' | 'draw',
   *   gaze?: number,
   *   large?: boolean,
   *   look?: {x: number, y: number} | null,
   *   motion?: 'on' | 'off'
   * }}
   */
  let {
    state = 'idle',
    gaze = 0,
    large = false,
    look = null,
    motion = 'on'
  } = $props();

  const clamped = $derived(Math.max(-1, Math.min(1, Number(gaze) || 0)));
  const pupils = $derived(pupilOffsets(look ?? restLook(clamped)));
  // One clip path per skull, so two skulls on a page never share an id.
  const clipId = `skull-sockets-${Math.random().toString(36).slice(2, 9)}`;
  const src = $derived(
    state === 'victorious'
      ? '/art/creatures/skull-blood-eyes.webp'
      : '/art/creatures/skull-green-eyes.webp'
  );
</script>

<div
  class="skull-sentinel skull-{state}"
  class:skull-large={large}
  data-state={state}
  data-motion={motion}
  aria-hidden="true"
>
  <div class="skull-track" style={`--gaze:${clamped}`}>
    <img
      class="skull-img"
      {src}
      alt=""
      width="512"
      height="512"
      loading="lazy"
      decoding="async"
      fetchpriority="low"
    />
    <svg
      class="skull-pupils"
      viewBox="0 0 512 512"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clipId}>
          <ellipse
            cx={SOCKETS.left.cx}
            cy={SOCKETS.left.cy}
            rx={SOCKETS.left.rx}
            ry={SOCKETS.left.ry}
          />
          <ellipse
            cx={SOCKETS.right.cx}
            cy={SOCKETS.right.cy}
            rx={SOCKETS.right.rx}
            ry={SOCKETS.right.ry}
          />
        </clipPath>
      </defs>
      <g clip-path={`url(#${clipId})`}>
        <circle
          class="pupil pupil-left"
          cx={pupils.left.cx}
          cy={pupils.left.cy}
          r={pupils.r}
        />
        <circle
          class="pupil pupil-right"
          cx={pupils.right.cx}
          cy={pupils.right.cy}
          r={pupils.r}
        />
        <circle
          class="catchlight"
          cx={pupils.left.cx - pupils.r * 0.3}
          cy={pupils.left.cy - pupils.r * 0.35}
          r={pupils.r * 0.28}
        />
        <circle
          class="catchlight"
          cx={pupils.right.cx - pupils.r * 0.3}
          cy={pupils.right.cy - pupils.r * 0.35}
          r={pupils.r * 0.28}
        />
      </g>
    </svg>
  </div>
</div>

<style>
  .skull-sentinel {
    display: block;
    width: 9rem;
    height: 9rem;
    pointer-events: none;
    user-select: none;
    perspective: 34rem;
    filter: drop-shadow(0 0.65rem 0.6rem rgb(2 5 5 / 0.55));
  }

  .skull-large {
    width: 13rem;
    height: 13rem;
  }

  /* The track carries the data-driven gaze: it glides toward the file of
     the most recent move. Autonomous loops live on the image so the two
     transforms compose instead of fighting. */
  .skull-track {
    position: relative;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    transform: translateX(calc(var(--gaze, 0) * 1.9rem));
    transition: transform 640ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  /* Pupils: the two approved ectoplasm greens, layered over the raster sockets only. */
  .skull-sentinel {
    --ecto-bright: #39ff14;
    --ecto-soft: #7cfc00;
  }

  .skull-pupils {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    mix-blend-mode: screen;
    overflow: visible;
  }

  .skull-pupils .pupil {
    fill: var(--ecto-bright);
  }

  .skull-pupils .catchlight {
    fill: var(--ecto-soft);
  }

  /* The head itself leans forward over the squares — a constant downward
     pitch that every keyframe preserves. */
  .skull-img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    transform: rotateX(-16deg) translateZ(0);
    animation: skull-sway 9s ease-in-out infinite;
    transition:
      transform 260ms ease,
      filter 260ms ease;
  }

  .skull-thinking .skull-img {
    animation: skull-scan 2.7s ease-in-out infinite;
  }

  .skull-move .skull-img {
    animation: skull-nod 620ms ease-out 1;
  }

  .skull-capture .skull-img {
    animation: skull-strike 560ms cubic-bezier(0.2, 0.9, 0.25, 1.15) 1;
  }

  .skull-check .skull-img {
    animation: skull-startle 480ms ease-out 1;
    filter: saturate(1.25) brightness(1.08);
  }

  .skull-victorious .skull-img {
    transform: rotateX(-17deg) translateZ(0) scale(1.06);
    animation: skull-loom 3.4s ease-in-out infinite;
  }

  .skull-defeated .skull-img {
    animation: none;
    transform: rotateX(-4deg) rotate(-9deg) translateY(6%) scale(0.94);
    filter: saturate(0.55) brightness(0.72);
  }

  .skull-draw .skull-img {
    animation: none;
    transform: rotateX(-10deg) rotate(6deg);
    filter: saturate(0.85) brightness(0.94);
  }

  /* Idle and watching: a slow, small weight-shift. The head sways a few percent
     side to side and turns a few degrees, with the constant downward pitch of
     -16 degrees in every frame. Replaces the old 12 s patrol. */
  @keyframes skull-sway {
    0%,
    100% {
      transform: translateX(-3%) rotateY(4deg) rotateX(-16deg);
    }
    50% {
      transform: translateX(3%) rotateY(-4deg) rotateX(-16deg);
    }
  }

  /* Thinking: a quicker, narrower study of the position. */
  @keyframes skull-scan {
    0%,
    100% {
      transform: translateX(-6%) rotateY(9deg) rotateX(-17deg) rotate(-1.5deg);
    }
    42% {
      transform: translateX(7%) rotateY(-9deg) rotateX(-16deg) rotate(1.5deg);
    }
    68% {
      transform: translateX(7%) rotateY(-9deg) rotateX(-18deg) rotate(1.5deg);
    }
  }

  /* A small approving nod after a move lands. */
  @keyframes skull-nod {
    0%,
    100% {
      transform: rotateX(-13deg) translateZ(0);
    }
    45% {
      transform: rotateX(-19deg) translateY(1.5%) rotate(2deg);
    }
  }

  /* Capture: a fast lean-in over the square it just took. */
  @keyframes skull-strike {
    0% {
      transform: rotateX(-13deg) translateZ(0);
    }
    38% {
      transform: rotateX(-21deg) translateY(2.5%) scale(1.07);
    }
    100% {
      transform: rotateX(-13deg) translateZ(0);
    }
  }

  /* Check: a startled snap toward the board. */
  @keyframes skull-startle {
    0% {
      transform: rotateX(-13deg) translateZ(0) scale(1);
    }
    35% {
      transform: rotateX(-19deg) scale(1.06) rotate(-3deg);
    }
    100% {
      transform: rotateX(-13deg) translateZ(0) scale(1);
    }
  }

  /* Victorious: a slow, menacing loom while the embers burn. */
  @keyframes skull-loom {
    0%,
    100% {
      transform: rotateX(-17deg) translateZ(0) scale(1.04);
    }
    50% {
      transform: rotateX(-19deg) translateZ(0) scale(1.08);
    }
  }

  /* Motion off: the loops stay on the page but stop running. */
  [data-motion='off'] * {
    animation-play-state: paused;
  }

  @media (prefers-reduced-motion: reduce) {
    .skull-sentinel,
    .skull-sentinel * {
      animation: none !important;
      transition: none !important;
    }
  }
</style>
