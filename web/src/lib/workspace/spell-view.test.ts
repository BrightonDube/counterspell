import { describe, expect, it } from 'vitest';
import { dedupeStatement } from './spell-view';
import type { StatementBlock } from './statement';

const h = (level: 2 | 3 | 4, text: string): StatementBlock => ({ kind: 'heading', level, segments: [{ code: false, text }] });
const p = (text: string): StatementBlock => ({ kind: 'paragraph', segments: [{ code: false, text }] });

const statement: StatementBlock[] = [
  p('Find the pair.'),
  h(2, 'Constraints'),
  p('1 <= n <= 10'),
  h(2, 'Examples'),
  p('Example one'),
  h(3, 'Notes'),
  p('Keep it simple.'),
  h(2, 'Hint')
];

describe('dedupeStatement', () => {
  // Requirement 8.4: constraints listed once, from the structured field.
  it('removes the Constraints section and its body when constraints exist', () => {
    const out = dedupeStatement(statement, { hasConstraints: true, hasSamples: false });
    expect(out.map((block) => (block.kind === 'heading' ? 'H' : 'P'))).toEqual(['P', 'H', 'P', 'H', 'P', 'H']);
    expect(JSON.stringify(out)).not.toContain('1 <= n <= 10');
  });
  // Requirement 8.5: examples listed once, from the structured samples.
  it('removes the Examples section with its deeper Notes sub-section, and stops at the next same-level heading', () => {
    const out = dedupeStatement(statement, { hasConstraints: false, hasSamples: true });
    expect(JSON.stringify(out)).not.toContain('Example one');
    expect(JSON.stringify(out)).not.toContain('Keep it simple.');
    expect(JSON.stringify(out)).toContain('1 <= n <= 10');
    expect(JSON.stringify(out)).toContain('"Hint"');
  });
  // Requirement 8.6: a section stays when the structured field is empty.
  it('keeps every block when neither flag is set', () => {
    expect(dedupeStatement(statement, { hasConstraints: false, hasSamples: false })).toEqual(statement);
  });
  it('matches the heading text without regard to case', () => {
    const out = dedupeStatement([h(2, 'CONSTRAINTS'), p('x')], { hasConstraints: true, hasSamples: false });
    expect(out).toEqual([]);
  });
});
