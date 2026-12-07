import { describe, expect, it } from 'vitest';
import { dedupeStatement, formatSampleRow, spellView } from './spell-view';
import type { StatementBlock } from './statement';

const h = (level: 2 | 3 | 4, text: string): StatementBlock => ({
  kind: 'heading',
  level,
  segments: [{ code: false, text }]
});
const p = (text: string): StatementBlock => ({
  kind: 'paragraph',
  segments: [{ code: false, text }]
});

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
    const out = dedupeStatement(statement, {
      hasConstraints: true,
      hasSamples: false
    });
    expect(out.map((block) => (block.kind === 'heading' ? 'H' : 'P'))).toEqual([
      'P',
      'H',
      'P',
      'H',
      'P',
      'H'
    ]);
    expect(JSON.stringify(out)).not.toContain('1 <= n <= 10');
  });
  // Requirement 8.5: examples listed once, from the structured samples.
  it('removes the Examples section with its deeper Notes sub-section, and stops at the next same-level heading', () => {
    const out = dedupeStatement(statement, {
      hasConstraints: false,
      hasSamples: true
    });
    expect(JSON.stringify(out)).not.toContain('Example one');
    expect(JSON.stringify(out)).not.toContain('Keep it simple.');
    expect(JSON.stringify(out)).toContain('1 <= n <= 10');
    expect(JSON.stringify(out)).toContain('"Hint"');
  });
  // Requirement 8.6: a section stays when the structured field is empty.
  it('keeps every block when neither flag is set', () => {
    expect(
      dedupeStatement(statement, { hasConstraints: false, hasSamples: false })
    ).toEqual(statement);
  });
  it('matches the heading text without regard to case', () => {
    const out = dedupeStatement([h(2, 'CONSTRAINTS'), p('x')], {
      hasConstraints: true,
      hasSamples: false
    });
    expect(out).toEqual([]);
  });
});

// catalogue-quality-overhaul CQO-15, CQO-30: the page header already shows the problem title as an h1,
// so the statement's own leading `# Title` line must not render a second time.
describe('dedupeStatement title', () => {
  const none = { hasConstraints: false, hasSamples: false };

  it('drops a leading heading that equals the problem title', () => {
    const blocks = [h(2, 'The Alloc Rite'), h(2, 'Task'), p('Allocate.')];
    const out = dedupeStatement(blocks, { ...none, title: 'The Alloc Rite' });
    expect(out).toEqual([h(2, 'Task'), p('Allocate.')]);
  });

  it('compares the title without regard to case or surrounding spaces', () => {
    const blocks = [h(2, '  the alloc rite '), p('Allocate.')];
    const out = dedupeStatement(blocks, { ...none, title: 'The Alloc Rite' });
    expect(out).toEqual([p('Allocate.')]);
  });

  it('keeps a leading heading that is not the title', () => {
    const blocks = [h(2, 'Task'), p('Allocate.')];
    const out = dedupeStatement(blocks, { ...none, title: 'The Alloc Rite' });
    expect(out).toEqual(blocks);
  });

  it('keeps a later heading that happens to equal the title', () => {
    const blocks = [h(2, 'Task'), p('Allocate.'), h(2, 'The Alloc Rite')];
    const out = dedupeStatement(blocks, { ...none, title: 'The Alloc Rite' });
    expect(out).toEqual(blocks);
  });

  it('drops nothing when no title is given', () => {
    const blocks = [h(2, 'The Alloc Rite'), p('Allocate.')];
    expect(dedupeStatement(blocks, none)).toEqual(blocks);
  });
});

describe('spellView title', () => {
  const signature = {
    functionName: 'alloc_rite',
    parameters: [
      { name: 'blocks', type: 'list[int]' },
      { name: 'reqs', type: 'list[int]' }
    ],
    returnType: 'int'
  };

  it('renders the statement without its own title line when the page shows the title', () => {
    const problem = {
      title: 'The Alloc Rite',
      statementMarkdown: '# The Alloc Rite\n\n## Task\nAllocate.\n',
      constraints: [],
      samples: [],
      signature
    } as unknown as Parameters<typeof spellView>[0];
    const view = spellView(problem);
    const headings = view.blocks
      .filter((block) => block.kind === 'heading')
      .map((block) => block.segments.map((segment) => segment.text).join(''));
    expect(headings).toEqual(['Task']);
  });
});

describe('formatSampleRow and spellView', () => {
  const signature = {
    functionName: 'two_sum',
    parameters: [
      { name: 'nums', type: 'list<int>' },
      { name: 'target', type: 'int' }
    ],
    returnType: 'list<int>'
  };
  // Requirement 8.3: the call and the expected value, in parameter order.
  it('reads an object input by parameter name in signature order', () => {
    const row = formatSampleRow(signature, {
      input: { target: 9, nums: [2, 7] },
      expected: [0, 1]
    });
    expect(row).toEqual({ call: 'two_sum([2,7], 9)', expected: '[0,1]' });
  });
  it('reads an array input in order', () => {
    const row = formatSampleRow(signature, { input: [[1], 2], expected: 3 });
    expect(row).toEqual({ call: 'two_sum([1], 2)', expected: '3' });
  });
  // Requirement 8.7
  it('shows the signature line with typed parameters and a return type', () => {
    const problem = {
      statementMarkdown: '## Statement\nFind it.',
      constraints: [],
      samples: [{ input: { nums: [1], target: 1 }, expected: [0] }],
      signature
    } as unknown as Parameters<typeof spellView>[0];
    const view = spellView(problem);
    expect(view.signature).toBe(
      'two_sum(nums: list<int>, target: int) -> list<int>'
    );
    expect(view.examplesFallback).toBeNull();
  });
  // Requirement 8.6
  it('says none are published when neither samples nor a statement example exist', () => {
    const problem = {
      statementMarkdown: 'Find it.',
      constraints: [],
      samples: [],
      signature
    } as unknown as Parameters<typeof spellView>[0];
    expect(spellView(problem).examplesFallback).toBe('none');
  });
});
