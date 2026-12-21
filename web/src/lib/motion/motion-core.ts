// Pure gate for decorative motion (dashboard-grimoire-v3 T15). It has no DOM and no Svelte imports, so the rules
// can be tested directly. The runes controller in `motion.svelte.ts` feeds it the live browser state.

/** The three browser facts that decide whether a decorative loop may run. */
export interface MotionInputs {
  /** True when the visitor has asked the system for reduced motion. */
  reducedMotion: boolean;
  /** True when the browser tab is hidden. */
  documentHidden: boolean;
  /** True when the element that owns the loop is inside the viewport. */
  onScreen: boolean;
}

/**
 * Decides whether decorative loops (scene layers, the wraith, the lantern, the candle glow and the Familiar
 * idle bob) run. They run only when motion is allowed, the tab is visible and the element is on screen.
 */
export function loopsRunning(inputs: MotionInputs): boolean {
  return !inputs.reducedMotion && !inputs.documentHidden && inputs.onScreen;
}

/**
 * Decides whether a Familiar reaction may play. A reaction never plays under reduced motion, because the
 * visitor gets the still pose and the status text instead.
 */
export function reactionAllowed(inputs: MotionInputs): boolean {
  return !inputs.reducedMotion;
}
