import { describe, expect, it } from 'vitest';
import {
  applyEvent,
  initialRunState,
  type RunStreamState
} from '../runs/reducer';
import { parseEventEnvelope } from '../runs/types';
import { fixtureMessages, type FixtureName } from './__fixtures__/run-events';
import {
  formatDuration,
  pipelineModel,
  runningLabel,
  type PipelineInput,
  type StepState
} from './pipeline';

/** The stream state after the first `count` recorded messages of a fixture. */
export function streamAfter(name: FixtureName, count: number): RunStreamState {
  return fixtureMessages(name)
    .slice(0, count)
    .reduce(
      (state, message) =>
        applyEvent(
          state,
          parseEventEnvelope(message.eventName, message.rawData)
        ),
      initialRunState('run-1')
    );
}

const states = (model: ReturnType<typeof pipelineModel>): StepState[] =>
  model.steps.map((step) => step.state);

const base: PipelineInput = {
  phase: 'streaming',
  mode: 'submit',
  stream: undefined,
  view: undefined,
  sampleCount: 2,
  reconnecting: false
};

describe('pipelineModel', () => {
  // Requirement 14.1: nothing has run yet.
  it('shows "No run yet" with every step inactive when idle', () => {
    const model = pipelineModel({ ...base, phase: 'idle' });
    expect(model.line).toBe('No run yet');
    expect(states(model)).toEqual([
      'inactive',
      'inactive',
      'inactive',
      'inactive'
    ]);
  });

  it('leaves Queued inactive before the server acknowledges the request', () => {
    const model = pipelineModel({ ...base, phase: 'starting' });
    expect(model.line).toBe('Starting the run…');
    expect(states(model)).toEqual([
      'inactive',
      'inactive',
      'inactive',
      'inactive'
    ]);
  });

  it('marks Queued active once the stream has a server run id', () => {
    const model = pipelineModel({ ...base, stream: initialRunState('run-1') });
    expect(states(model)[0]).toBe('active');
  });

  // Requirement 14.3: a compiling event completes Queued.
  it('completes Queued and activates Preparing on compiling', () => {
    const model = pipelineModel({
      ...base,
      stream: streamAfter('accepted', 1)
    });
    expect(states(model)).toEqual([
      'complete',
      'active',
      'inactive',
      'inactive'
    ]);
  });

  // Requirement 14.4: the first test completes Preparing.
  it('completes Preparing when the first test arrives', () => {
    const model = pipelineModel({
      ...base,
      mode: 'run',
      stream: streamAfter('run_samples', 2)
    });
    expect(states(model)).toEqual([
      'complete',
      'complete',
      'active',
      'inactive'
    ]);
    expect(model.steps[2].label).toBe('Running tests (1 of 2)');
  });

  // Requirement 14.5: ghost hunting completes Running tests.
  it('completes Running tests and activates Judging on ghost_hunting', () => {
    const model = pipelineModel({
      ...base,
      stream: streamAfter('ghost_not_found', 3)
    });
    expect(states(model)).toEqual([
      'complete',
      'complete',
      'complete',
      'active'
    ]);
  });

  // Requirement 14.6: done completes every step, including Judging never shown active.
  it('completes all four steps on done', () => {
    const model = pipelineModel({
      ...base,
      phase: 'finished',
      stream: streamAfter('accepted', 4)
    });
    expect(states(model)).toEqual([
      'complete',
      'complete',
      'complete',
      'complete'
    ]);
    expect(model.line).toBeNull();
  });

  // Requirement 14.7: an error stops the active step and gives the outcome text.
  it('stops the stage step on error and names the outcome', () => {
    const model = pipelineModel({
      ...base,
      phase: 'finished',
      stream: streamAfter('internal_error', 2)
    });
    expect(states(model)).toEqual([
      'complete',
      'stopped',
      'inactive',
      'inactive'
    ]);
    expect(model.line).toBe('Internal error (not a wrong answer)');
  });

  // Requirement 14.8: a restart returns to Queued and names the attempt.
  it('shows Restarted (attempt 2) with Queued active after a restart', () => {
    const model = pipelineModel({
      ...base,
      stream: streamAfter('restarted', 3)
    });
    expect(states(model)).toEqual([
      'active',
      'inactive',
      'inactive',
      'inactive'
    ]);
    expect(model.line).toBe('Restarted (attempt 2)');
  });

  // Requirement 14.1 from the failed-start row of the design table.
  it('stops Queued with a safe message when the start request fails', () => {
    const model = pipelineModel({ ...base, phase: 'failed' });
    expect(states(model)).toEqual([
      'stopped',
      'inactive',
      'inactive',
      'inactive'
    ]);
    expect(model.line).toBe('The run could not be started.');
  });

  // Requirement 17.5: keep the last real state and show the reconnect line.
  it('keeps the last state and says it is reconnecting', () => {
    const model = pipelineModel({
      ...base,
      stream: streamAfter('accepted', 2),
      reconnecting: true
    });
    expect(states(model)).toEqual([
      'complete',
      'complete',
      'active',
      'inactive'
    ]);
    expect(model.line).toBe('Reconnecting to live results…');
  });
});

describe('runningLabel', () => {
  it('uses "of m" for Run and "done" for Submit', () => {
    expect(runningLabel(1, 'run', 3)).toBe('Running tests (1 of 3)');
    expect(runningLabel(2, 'submit', 3)).toBe('Running tests (2 done)');
  });
  it('shows the bare label before the first test', () => {
    expect(runningLabel(0, 'run', 3)).toBe('Running tests');
  });
});

describe('formatDuration', () => {
  // Requirement 14.10: the duration comes only from both real timestamps.
  it('returns null when a timestamp is absent, unparsable or reversed', () => {
    expect(formatDuration(undefined, '2026-12-02T10:00:01.000Z')).toBeNull();
    expect(formatDuration('2026-12-02T10:00:00.000Z', undefined)).toBeNull();
    expect(formatDuration('not a time', '2026-12-02T10:00:01.000Z')).toBeNull();
    expect(
      formatDuration('2026-12-02T10:00:02.000Z', '2026-12-02T10:00:01.000Z')
    ).toBeNull();
  });
  it('shows "< 0.1 s" below 100 ms', () => {
    expect(
      formatDuration('2026-12-02T10:00:00.000Z', '2026-12-02T10:00:00.040Z')
    ).toBe('< 0.1 s');
  });
  it('rounds to one decimal in seconds', () => {
    expect(
      formatDuration('2026-12-02T10:00:00.000Z', '2026-12-02T10:00:01.400Z')
    ).toBe('1.4 s');
    expect(
      formatDuration('2026-12-02T10:00:00.000Z', '2026-12-02T10:00:00.100Z')
    ).toBe('0.1 s');
  });
});
