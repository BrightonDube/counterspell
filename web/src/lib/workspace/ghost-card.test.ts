import { describe, expect, it } from 'vitest';
import { initialRunState, type RunStreamState } from '../runs/reducer';
import { ghostCardModel, ghostInputText } from './ghost-card';

const ghost = {
  kind: 'wrong',
  input: { nums: [0, 0], target: 0 },
  explanation: 'You returned [0,0]; expected [0,1].',
  budgetExhausted: false,
  shrink: { steps: [], total: 0 },
  provenance: {},
  autopsy: {}
} as unknown as NonNullable<RunStreamState['ghost']>;

function stream(patch: Partial<RunStreamState>): RunStreamState {
  return { ...initialRunState('run-g'), ...patch };
}

describe('ghostCardModel states', () => {
  it('sleeps before any Submit has hunted', () => {
    const model = ghostCardModel({ phase: 'idle' });
    expect(model.state).toBe('sleeping');
    expect(model.text).toBe(
      'Sleeping. If a submit fails, it rises with the input that broke you.'
    );
    expect(model.wraith).toBe('pale');
  });

  it('searches after ghost_hunting and before a terminal', () => {
    const model = ghostCardModel({
      mode: 'submit',
      phase: 'streaming',
      stream: stream({ ghostHuntSeen: true })
    });
    expect(model.state).toBe('searching');
    expect(model.text).toBe('Searching for an input that breaks your code…');
    expect(model.wraith).toBe('pale-float');
  });

  it('shows the input once a ghost event has arrived', () => {
    const model = ghostCardModel({
      mode: 'submit',
      phase: 'finished',
      stream: stream({ ghostHuntSeen: true, ghost })
    });
    expect(model.state).toBe('found');
    // test-change: workspace-v3 design, ghost card found state (plain text, three lines at most, then an ellipsis).
    expect(model.input).toBe('{\n  "nums": [\n    0,\n…');
  });

  it('reports not found when the hunt ends without a ghost', () => {
    const model = ghostCardModel({
      mode: 'submit',
      phase: 'finished',
      stream: stream({
        ghostHuntSeen: true,
        terminal: {
          kind: 'done',
          verdict: 'wrong_answer',
          passed: 0,
          total: 2,
          score: 0
        }
      })
    });
    expect(model.state).toBe('not_found');
    expect(model.text).toBe(
      'No counterexample was found within the time budget.'
    );
    expect(model.input).toBeNull();
  });

  it('gives crash guidance without promising private test diagnostics', () => {
    const model = ghostCardModel({
      mode: 'submit',
      phase: 'finished',
      entryPoint: 'solve',
      stream: stream({
        ghostHuntSeen: true,
        terminal: {
          kind: 'done',
          verdict: 'runtime_error',
          passed: 1,
          total: 2,
          score: 50
        }
      })
    });
    expect(model.state).toBe('not_found');
    expect(model.text).toContain('defines solve');
    expect(model.text).toContain('try edge cases');
  });

  it('never claims the input is the smallest possible', () => {
    const states = [
      ghostCardModel({ phase: 'idle' }),
      ghostCardModel({
        phase: 'streaming',
        stream: stream({ ghostHuntSeen: true })
      }),
      ghostCardModel({ phase: 'finished', stream: stream({ ghost }) })
    ];
    for (const model of states) {
      expect(model.text.toLowerCase()).not.toContain('smallest possible');
    }
  });
});

describe('ghostInputText', () => {
  it('cuts input longer than three lines with an ellipsis', () => {
    const text = ghostInputText([1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as never);
    expect(text.split('\n').length).toBe(4);
    expect(text.endsWith('…')).toBe(true);
  });
});
