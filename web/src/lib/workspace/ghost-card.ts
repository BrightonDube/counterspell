// View model for the Ghost Engine card. The card moves only on ghost events from the run stream. A Run
// never changes it, and no text claims a counterexample is the smallest possible input.
import type { Json } from '../contract';
import type { RunMode } from '../runs/api';
import type { RunStreamState } from '../runs/reducer';
import type { SessionPhase } from './run-session';

export type GhostCardState = 'sleeping' | 'searching' | 'found' | 'not_found';

export interface GhostCardModel {
  state: GhostCardState;
  title: 'Ghost Engine';
  text: string;
  /** The ghost input as plain text, at most three lines, or null when no ghost was found. */
  input: string | null;
  wraith: 'pale' | 'pale-float';
}

const MAX_INPUT_LINES = 3;

/** Renders a ghost input as plain text, capped at three lines with an ellipsis when cut. */
export function ghostInputText(input: Json): string {
  const text = JSON.stringify(input, null, 2) ?? '';
  const lines = text.split('\n');
  if (lines.length <= MAX_INPUT_LINES) return text;
  return `${lines.slice(0, MAX_INPUT_LINES).join('\n')}\n…`;
}

/** Builds the card state from the run stream. The phase and mode are accepted for the shell but never decide it. */
export function ghostCardModel(i: {
  mode?: RunMode;
  stream?: RunStreamState;
  phase: SessionPhase;
  entryPoint?: string;
}): GhostCardModel {
  const stream = i.stream;
  if (stream?.ghost !== undefined) {
    return {
      state: 'found',
      title: 'Ghost Engine',
      text: 'Counterexample found: the smallest failing input found within the time budget.',
      input: ghostInputText(stream.ghost.input),
      wraith: 'pale'
    };
  }
  if (stream?.ghostHuntSeen === true && stream.terminal !== undefined) {
    const runtimeError =
      stream.terminal.kind === 'done' &&
      stream.terminal.verdict === 'runtime_error';
    return {
      state: 'not_found',
      title: 'Ghost Engine',
      text:
        runtimeError && i.entryPoint
          ? `No counterexample was found. Check that your code defines ${i.entryPoint} and look in the Console for the runtime error.`
          : 'No counterexample was found within the time budget.',
      input: null,
      wraith: 'pale'
    };
  }
  if (stream?.ghostHuntSeen === true) {
    return {
      state: 'searching',
      title: 'Ghost Engine',
      text: 'Searching for an input that breaks your code…',
      input: null,
      wraith: 'pale-float'
    };
  }
  return {
    state: 'sleeping',
    title: 'Ghost Engine',
    text: 'Sleeping. If a submit fails, it rises with the input that broke you.',
    input: null,
    wraith: 'pale'
  };
}
