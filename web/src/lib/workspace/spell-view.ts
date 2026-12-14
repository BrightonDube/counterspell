// The Spell tab view model. Constraints and examples come from structured API fields, so a statement
// section that repeats them is removed here (Requirement 8.4 to 8.6). Other blocks keep their order.
import type { Json } from '../contract';
import type { ProblemDetail } from '../api/types';

type ProblemSignature = ProblemDetail['signature'];
import { parseStatement, type StatementBlock } from './statement';

export interface DedupeFlags {
  hasConstraints: boolean;
  hasSamples: boolean;
  /** The problem title. A leading statement heading equal to it is dropped, because the page shows it once. */
  title?: string;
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
 * A first block that is a heading equal to `title` is also removed (catalogue-quality-overhaul CQO-15).
 */
export function dedupeStatement(
  blocks: readonly StatementBlock[],
  flags: DedupeFlags
): StatementBlock[] {
  const out: StatementBlock[] = [];
  let skipLevel: number | null = null;
  const title = flags.title?.trim().toLowerCase();
  for (const [index, block] of blocks.entries()) {
    if (
      index === 0 &&
      title &&
      block.kind === 'heading' &&
      headingText(block) === title
    ) {
      continue;
    }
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

/** One sample as a row: the call on the left, the expected value on the right. Both are plain text. */
export interface SampleRow {
  call: string;
  expected: string;
}

/**
 * Formats a sample as `fn(args) → expected`. An object input is read by parameter name, in signature order.
 * An array input is read in order. Every value is `JSON.stringify`, so only the problem's own values appear.
 */
export function formatSampleRow(
  signature: ProblemSignature,
  sample: { input: Json; expected: Json }
): SampleRow {
  const input = sample.input;
  const args = signature.parameters.map((param, index) => {
    if (Array.isArray(input)) return JSON.stringify(input[index]);
    if (input !== null && typeof input === 'object') {
      return JSON.stringify((input as Record<string, Json>)[param.name]);
    }
    return JSON.stringify(input);
  });
  return {
    call: `${signature.functionName}(${args.join(', ')})`,
    expected: JSON.stringify(sample.expected)
  };
}

/** The language-neutral signature line: name, typed parameters and return type. */
export function signatureLine(signature: ProblemSignature): string {
  const params = signature.parameters
    .map((param) => `${param.name}: ${param.type}`)
    .join(', ');
  return `${signature.functionName}(${params}) -> ${signature.returnType}`;
}

export interface SpellView {
  blocks: StatementBlock[];
  samples: SampleRow[];
  constraints: string[];
  signature: string;
  /** 'statement' keeps the statement's own Examples; 'none' says none are published; null when samples exist. */
  examplesFallback: 'statement' | 'none' | null;
}

const EXAMPLE_HEADINGS = ['examples', 'example'];

function statementHasExamples(blocks: readonly StatementBlock[]): boolean {
  return blocks.some(
    (block) =>
      block.kind === 'heading' &&
      EXAMPLE_HEADINGS.includes(
        block.segments
          .map((segment) => segment.text)
          .join('')
          .trim()
          .toLowerCase()
      )
  );
}

/** Builds the Spell tab from the problem detail. */
export function spellView(problem: ProblemDetail): SpellView {
  const parsed = parseStatement(problem.statementMarkdown);
  const hasConstraints = problem.constraints.length > 0;
  const hasSamples = problem.samples.length > 0;
  const samples = problem.samples.map((sample) =>
    formatSampleRow(problem.signature, sample)
  );
  let examplesFallback: SpellView['examplesFallback'] = null;
  if (!hasSamples)
    examplesFallback = statementHasExamples(parsed) ? 'statement' : 'none';
  return {
    blocks: dedupeStatement(parsed, {
      hasConstraints,
      hasSamples,
      title: problem.title
    }),
    samples,
    constraints: problem.constraints,
    signature: signatureLine(problem.signature),
    examplesFallback
  };
}
