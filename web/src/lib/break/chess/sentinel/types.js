// Shared JSDoc types for the Skull Sentinel carry modules. This file has no runtime code.
// Other modules import these with `@typedef {import('./types.js').Move} Move`.

/**
 * A point in board units: 1 unit = one square, origin at the top-left of the playable area.
 * @typedef {{u: number, v: number}} BoardPoint
 */

/** @typedef {'white' | 'black'} Orientation */

/** @typedef {'left' | 'right'} HandSide */

/** @typedef {'w' | 'b'} ColorCode */

/**
 * A chess.js verbose move (the fields the planner reads).
 * @typedef {{
 *   from: string, to: string, color: ColorCode, piece: string, flags: string,
 *   san: string, lan: string, captured?: string, promotion?: string
 * }} Move
 */

/**
 * One timed stretch of a hand: it moves from `from` to `to` between `start` and `end` (ms).
 * @typedef {{
 *   hand: HandSide, phase: string, start: number, end: number,
 *   from: BoardPoint, to: BoardPoint, lift: number
 * }} Segment
 */

/**
 * A carried piece in the air. `swap` replaces the sprite for a short time (promotion).
 * @typedef {{
 *   symbol: string, start: number, end: number, from: BoardPoint, to: BoardPoint,
 *   lift: number, swap?: {at: number, duration: number, symbol: string}
 * }} Track
 */

/**
 * A board change due at time `at` (ms). `square` and `symbol` depend on the hook type.
 * @typedef {{at: number, type: string, square?: string, symbol?: string}} Hook
 */

/**
 * A timed carry plan for one move, as built by planCarry().
 * @typedef {{
 *   move: {from: string, to: string, color: ColorCode, kind: string},
 *   orientation: Orientation, small: boolean, hand: HandSide, total: number,
 *   tracks: Track[], hooks: Hook[],
 *   offHandFade: {at: number, duration: number} | null,
 *   segments: Record<HandSide, Segment[]>
 * }} CarryPlan
 */

export {};
