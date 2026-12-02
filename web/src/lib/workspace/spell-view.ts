// The Spell tab view model. Constraints and examples come from structured API fields, so a statement
// section that repeats them is removed here (Requirement 8.4 to 8.6). Other blocks keep their order.
import type { StatementBlock } from './statement';

export interface DedupeFlags {
  hasConstraints: boolean;
  hasSamples: boolean;
}

function headingText(block: StatementBlock & { kind: 'heading' }): string {
  return block.segments
    .map((segment) => segment.text)
    .join('')
    .trim()
    .toLowerCase();
}

/**
 * Removes the Constraints section when `hasConstraints` and the Examples section when `hasSamples`.
 * A section is its heading plus every block up to the next heading of the same or a higher level.
 */
export function dedupeStatement(blocks: readonly StatementBlock[], flags: DedupeFlags): StatementBlock[] {
  const out: StatementBlock[] = [];
  let skipLevel: number | null = null;
  for (const block of blocks) {
    if (block.kind === 'heading') {
      if (skipLevel !== null && block.level <= skipLevel) skipLevel = null;
      if (skipLevel === null) {
        const text = headingText(block);
        const drop =
          (flags.hasConstraints && text === 'constraints') ||
          (flags.hasSamples && (text === 'examples' || text === 'example'));
        if (drop) {
          skipLevel = block.level;
          continue;
        }
      }
    }
    if (skipLevel === null) out.push(block);
  }
  return out;
}
