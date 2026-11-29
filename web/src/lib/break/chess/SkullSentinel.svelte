<script>
  /** @type {{ state?: 'idle' | 'watching' | 'thinking' | 'move' | 'capture' | 'check' | 'victorious' | 'defeated' | 'draw', large?: boolean }} */
  let { state = 'idle', large = false } = $props();
</script>

<svg
  class="skull-sentinel skull-{state}"
  class:skull-large={large}
  data-state={state}
  viewBox="28 8 104 142"
  aria-hidden="true"
  focusable="false"
>
  <defs>
    <radialGradient id="bone" cx="38%" cy="22%" r="78%">
      <stop offset="0" stop-color="#f2ead8" />
      <stop offset="0.34" stop-color="#cfc6ad" />
      <stop offset="0.72" stop-color="#8f8d7f" />
      <stop offset="1" stop-color="#4d5b57" />
    </radialGradient>
    <linearGradient id="bone-edge" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#fff8df" stop-opacity="0.9" />
      <stop offset="0.55" stop-color="#a9aa97" />
      <stop offset="1" stop-color="#273633" />
    </linearGradient>
    <radialGradient id="socket" cx="50%" cy="42%" r="72%">
      <stop offset="0" stop-color="#06090a" />
      <stop offset="0.62" stop-color="#101b19" />
      <stop offset="1" stop-color="#2a3935" />
    </radialGradient>
    <radialGradient id="eye-glow" cx="50%" cy="50%" r="58%">
      <stop offset="0" stop-color="#e9f7d7" />
      <stop offset="0.42" stop-color="#8fbf8d" />
      <stop offset="1" stop-color="#294335" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="eye-red" cx="50%" cy="50%" r="62%">
      <stop offset="0" stop-color="#ffd1bd" />
      <stop offset="0.4" stop-color="#e0675a" />
      <stop offset="1" stop-color="#5b1512" stop-opacity="0" />
    </radialGradient>
    <filter id="skull-shadow" x="-30%" y="-30%" width="160%" height="170%">
      <feDropShadow
        dx="0"
        dy="9"
        stdDeviation="7"
        flood-color="#020505"
        flood-opacity="0.55"
      />
    </filter>
    <filter id="soft-glow" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="2.6" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>

  <ellipse cx="80" cy="145" rx="43" ry="8" fill="#030607" opacity="0.55" />

  <g
    data-part="head"
    transform="translate(80 78) rotate(6) translate(-80 -78)"
    filter="url(#skull-shadow)"
  >
    <path
      data-part="cranium"
      d="M80 16 C103 16 122 34 126 58 C129 77 124 91 115 104 L116 122 C116 136 103 145 80 145 C57 145 44 136 44 122 L45 104 C36 91 31 77 34 58 C38 34 57 16 80 16 Z"
      fill="url(#bone)"
      stroke="url(#bone-edge)"
      stroke-width="1.7"
    />
    <path
      d="M49 35 C61 23 78 19 94 23"
      fill="none"
      stroke="#fff4d8"
      stroke-width="3.5"
      stroke-linecap="round"
      opacity="0.32"
    />
    <path
      d="M104 31 C115 41 120 55 119 69"
      fill="none"
      stroke="#172423"
      stroke-width="4"
      stroke-linecap="round"
      opacity="0.22"
    />
    <path
      d="M53 55 C61 50 73 51 77 59 C70 58 62 61 55 67 Z"
      fill="#6f7469"
      opacity="0.33"
    />
    <path
      d="M107 55 C99 50 87 51 83 59 C90 58 98 61 105 67 Z"
      fill="#263633"
      opacity="0.46"
    />

    <path
      data-part="left-socket"
      d="M46 64 C49 55 58 51 68 55 C77 59 78 72 72 80 C65 88 51 86 46 77 C43 72 43 68 46 64 Z"
      fill="url(#socket)"
      stroke="#182522"
      stroke-width="1.3"
    />
    <path
      data-part="right-socket"
      d="M114 64 C111 55 102 51 92 55 C83 59 82 72 88 80 C95 88 109 86 114 77 C117 72 117 68 114 64 Z"
      fill="url(#socket)"
      stroke="#182522"
      stroke-width="1.3"
    />

    <g data-part="pupils" transform="translate(1 5)">
      <ellipse
        data-part="left-eye"
        cx="62"
        cy="70"
        rx="11"
        ry="9"
        fill="url(#eye-glow)"
        filter="url(#soft-glow)"
      />
      <ellipse
        data-part="right-eye"
        cx="98"
        cy="70"
        rx="11"
        ry="9"
        fill="url(#eye-glow)"
        filter="url(#soft-glow)"
      />
      <ellipse
        data-part="left-pupil"
        cx="62"
        cy="75"
        rx="3.4"
        ry="2.7"
        fill="#d8f2c2"
      />
      <ellipse
        data-part="right-pupil"
        cx="98"
        cy="75"
        rx="3.4"
        ry="2.7"
        fill="#d8f2c2"
      />
    </g>

    <path
      data-part="nose"
      d="M80 83 L87 101 C84 105 76 105 73 101 Z"
      fill="#182522"
      stroke="#34443f"
      stroke-width="1"
    />
    <path
      data-part="left-cheek"
      d="M47 89 C55 86 66 88 72 96 C63 97 55 102 49 109 C46 102 45 96 47 89 Z"
      fill="url(#bone-edge)"
      opacity="0.78"
    />
    <path
      data-part="right-cheek"
      d="M113 89 C105 86 94 88 88 96 C97 97 105 102 111 109 C114 102 115 96 113 89 Z"
      fill="url(#bone-edge)"
      opacity="0.78"
    />
    <path
      d="M54 111 C64 118 96 118 106 111"
      fill="none"
      stroke="#6f6d5e"
      stroke-width="2"
      stroke-linecap="round"
      opacity="0.65"
    />
    <path
      data-part="jaw"
      d="M55 112 L106 112 C110 121 107 133 97 138 C86 143 74 143 63 138 C53 133 50 121 55 112 Z"
      fill="#8f8d7f"
      stroke="#263633"
      stroke-width="1.3"
    />
    <g data-part="teeth" fill="#e6e1d3" stroke="#4b554d" stroke-width="0.8">
      <path d="M59 114 L66 114 L65 132 L59 130 Z" />
      <path d="M66 114 L73 114 L72 136 L66 134 Z" />
      <path d="M73 114 L80 114 L80 138 L73 137 Z" />
      <path d="M80 114 L87 114 L87 137 L80 138 Z" />
      <path d="M87 114 L94 114 L94 134 L88 136 Z" />
      <path d="M94 114 L101 114 L101 130 L95 132 Z" />
      <path
        d="M55 119 C65 123 95 123 105 119"
        fill="none"
        stroke="#394640"
        stroke-width="1.2"
      />
    </g>
    <path
      d="M88 22 C94 28 91 35 98 41"
      fill="none"
      stroke="#4a554e"
      stroke-width="1.4"
      stroke-linecap="round"
      opacity="0.65"
    />
    <path
      d="M61 23 C57 30 61 36 55 43"
      fill="none"
      stroke="#f4ecd8"
      stroke-width="1.2"
      stroke-linecap="round"
      opacity="0.28"
    />
  </g>
</svg>

<style>
  .skull-sentinel {
    display: block;
    width: 9rem;
    height: 9rem;
    overflow: visible;
    pointer-events: none;
    user-select: none;
    transform-origin: 50% 100%;
    animation: skull-hover 8s ease-in-out infinite;
    transition:
      transform 240ms ease,
      filter 240ms ease;
  }

  .skull-sentinel [data-part='head'] {
    transform-box: fill-box;
    transform-origin: 50% 82%;
  }

  .skull-sentinel [data-part='pupils'] {
    transform-box: fill-box;
    transform-origin: center;
    transition: transform 180ms ease;
  }

  .skull-thinking [data-part='head'] {
    animation: skull-study 3.8s ease-in-out infinite;
  }

  .skull-thinking [data-part='pupils'] {
    animation: pupil-scan 3.8s ease-in-out infinite;
  }

  .skull-capture [data-part='pupils'] {
    transform: translate(3px, 7px) scale(1.06);
  }

  .skull-check [data-part='left-eye'],
  .skull-check [data-part='right-eye'] {
    filter: url(#soft-glow) saturate(1.4);
    opacity: 1;
  }

  .skull-move [data-part='head'] {
    transition: transform 160ms ease;
  }

  .skull-victorious [data-part='left-eye'],
  .skull-victorious [data-part='right-eye'] {
    fill: url(#eye-red);
    animation: ember-pulse 1.4s ease-in-out infinite;
  }

  .skull-victorious [data-part='left-pupil'],
  .skull-victorious [data-part='right-pupil'] {
    fill: #ffb19f;
  }

  .skull-defeated,
  .skull-victorious,
  .skull-draw {
    animation: none;
  }

  .skull-defeated {
    transform: rotate(-7deg) translateY(7px) scale(0.96);
    filter: saturate(0.58) brightness(0.78);
  }

  .skull-defeated [data-part='head'] {
    transform: translate(80px, 82px) rotate(12deg) translate(-80px, -78px);
  }

  .skull-defeated [data-part='left-eye'],
  .skull-defeated [data-part='right-eye'] {
    opacity: 0.18;
  }

  .skull-defeated [data-part='pupils'] {
    transform: translate(1px, 8px) scale(0.72);
    opacity: 0.35;
  }

  .skull-draw [data-part='pupils'] {
    transform: translate(1px, 3px);
  }

  .skull-large {
    width: 13rem;
    height: 13rem;
  }

  @keyframes skull-hover {
    0%,
    72%,
    100% {
      transform: rotate(-2deg);
    }
    86% {
      transform: rotate(-2.8deg) translateY(1px);
    }
  }

  @keyframes skull-study {
    0%,
    100% {
      transform: translate(80px, 78px) rotate(6deg) translate(-80px, -78px);
    }
    38% {
      transform: translate(80px, 79px) rotate(3deg) translate(-80px, -78px);
    }
    70% {
      transform: translate(80px, 77px) rotate(8deg) translate(-80px, -78px);
    }
  }

  @keyframes pupil-scan {
    0%,
    100% {
      transform: translate(1px, 5px);
    }
    40% {
      transform: translate(-2px, 6px);
    }
    72% {
      transform: translate(3px, 6px);
    }
  }

  @keyframes ember-pulse {
    0%,
    100% {
      opacity: 0.72;
    }
    50% {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .skull-sentinel,
    .skull-sentinel * {
      animation: none !important;
      transition: none !important;
    }
  }
</style>
