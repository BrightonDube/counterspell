// Outcome strip model: heading, icon, failing rows and the next action for a finished run.
// The table follows the design's outcome table and Requirement 16. Infrastructure errors never reuse the
// wrong-answer heading or the fail icon.
import type { TerminalPayload } from '../runs/reducer';
import type { PublicTest } from '../runs/types';

export type OutcomeIcon = 'pass' | 'fail' | 'stopped';

export interface OutcomeModel {
  heading: string;
  icon: OutcomeIcon;
  passedLine: string | null;
  failingOrdinals: number[];
  note: string | null;
  selectTab: 'console' | null;
  runAgain: boolean;
  message: string | null;
}

const DONE_HEADINGS: Record<string, string> = {
  accepted: 'Accepted',
  wrong_answer: 'Wrong answer',
  runtime_error: 'Runtime error',
  compile_error: 'Compile error',
  time_limit: 'Time limit exceeded',
  memory_limit: 'Memory limit exceeded',
  output_limit: 'Output limit exceeded'
};

/** Builds the outcome strip for a finished run. `tests` are the rows the run reported. */
export function outcomeModel(
  terminal: TerminalPayload,
  tests: readonly PublicTest[]
): OutcomeModel {
  const failingOrdinals = tests
    .filter((test) => test.verdict !== 'pass')
    .map((test) => test.ordinal)
    .sort((a, b) => a - b);

  if (terminal.kind === 'error') {
    const internal = terminal.code === 'retries_exhausted';
    return {
      heading: internal ? 'Internal error (not a wrong answer)' : 'Run failed',
      icon: 'stopped',
      passedLine: null,
      failingOrdinals,
      note: null,
      selectTab: null,
      runAgain: true,
      message: terminal.message
    };
  }

  const heading = DONE_HEADINGS[terminal.verdict] ?? 'Finished';
  const icon: OutcomeIcon = terminal.verdict === 'accepted' ? 'pass' : 'fail';
  const hiddenFailure = tests.some(
    (test) => test.verdict !== 'pass' && !test.sample
  );
  const note =
    terminal.verdict === 'runtime_error' && hiddenFailure
      ? 'Hidden tests show no output.'
      : null;
  return {
    heading,
    icon,
    passedLine: `${terminal.passed} of ${terminal.total}`,
    failingOrdinals,
    note,
    selectTab: terminal.verdict === 'compile_error' ? 'console' : null,
    runAgain: terminal.verdict === 'time_limit',
    message: null
  };
}
