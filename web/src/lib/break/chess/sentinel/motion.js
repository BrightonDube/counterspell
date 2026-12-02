// Motion seam for the Skull Sentinel. It re-exports the spec-1 motion modules
// (dashboard-grimoire-v3 T15 and T16, merged into this branch: see H01 in
// docs/kiro-log/chess-bot-v3-blockers.md). The chess files import motion only from here.
export { loopsRunning, reactionAllowed } from '#lib/motion/motion-core.ts';
export { createMotion } from '#lib/motion/motion.svelte.ts';
