// Recorded run-event sequences for workspace tests only. No production file imports this module.
// Each sequence is wire data: the SSE event name and its JSON body, exactly as the server sends them,
// so the tests exercise parseEventEnvelope and applyEvent on realistic input.
import type { RunEventName } from '../../runs/types';

export interface WireMessage {
  event: RunEventName;
  data: { seq: number; attempt: number; payload: Record<string, unknown> };
}

const sample = (
  ordinal: number,
  verdict: string,
  got: string,
  expected = '3'
) => ({
  ordinal,
  verdict,
  time_ms: 4,
  sample: true,
  input: '[1, 2]',
  expected,
  got
});

const hidden = (ordinal: number, verdict: string) => ({
  ordinal,
  verdict,
  time_ms: 6,
  sample: false
});

const GHOST = {
  kind: 'wrong',
  input: [0, 0],
  expected: [0, 1],
  got: [0, 0],
  explanation: 'You returned [0, 0]; expected [0, 1] for [0, 0].',
  budget_exhausted: false,
  shrink: {
    steps: [{ index: 1, input: [0, 0], evaluations: 14 }],
    total_steps: 1,
    omitted_steps: 0,
    stop: 'no_smaller_failure'
  },
  provenance: {
    seed: '42',
    generator_version: 'gen-1',
    engine_version: 'engine-1',
    problem_version: 2,
    image_digest: 'sha256:abc'
  },
  autopsy: {
    explanation: 'The inner loop reuses the same index.',
    differences: [{ path: '[1]', expected: 1, got: 0 }],
    differences_truncated: false,
    concept_tags: ['hash-maps'],
    authored_mistake: null
  }
};

/** Builds a message list with sequence numbers 1, 2, 3 ... for the given attempt. */
function seq(
  messages: Array<[RunEventName, Record<string, unknown>, number?]>
): WireMessage[] {
  return messages.map(([event, payload, attempt = 1], index) => ({
    event,
    data: { seq: index + 1, attempt, payload }
  }));
}

export const RUN_FIXTURES = {
  accepted: seq([
    ['compiling', {}],
    ['test', hidden(1, 'pass')],
    ['test', hidden(2, 'pass')],
    ['done', { verdict: 'accepted', passed: 2, total: 2, score: 100 }]
  ]),
  wrong_answer: seq([
    ['compiling', {}],
    ['test', sample(1, 'pass', '3')],
    ['test', hidden(2, 'wrong_answer')],
    ['done', { verdict: 'wrong_answer', passed: 1, total: 2, score: 40 }]
  ]),
  runtime_error: seq([
    ['compiling', {}],
    ['test', hidden(1, 'runtime_error')],
    ['done', { verdict: 'runtime_error', passed: 0, total: 2, score: 0 }]
  ]),
  compile_error: seq([
    ['compiling', {}],
    [
      'done',
      {
        verdict: 'compile_error',
        passed: 0,
        total: 2,
        score: 0,
        compile_output: 'SyntaxError: line 3'
      }
    ]
  ]),
  time_limit: seq([
    ['compiling', {}],
    ['test', hidden(1, 'time_limit')],
    ['done', { verdict: 'time_limit', passed: 0, total: 2, score: 0 }]
  ]),
  internal_error: seq([
    ['compiling', {}],
    [
      'error',
      {
        code: 'retries_exhausted',
        message: 'The sandbox failed after retries.'
      }
    ]
  ]),
  restarted: seq([
    ['compiling', {}],
    ['test', sample(1, 'pass', '3')],
    ['restarted', { attempt: 2 }, 2],
    ['compiling', {}, 2],
    ['test', sample(1, 'pass', '3')],
    ['done', { verdict: 'accepted', passed: 1, total: 1, score: 100 }, 2]
  ]),
  ghost_found: seq([
    ['compiling', {}],
    ['test', hidden(1, 'wrong_answer')],
    ['ghost_hunting', {}],
    ['shrink_step', { index: 1, input: [0, 0], evaluations: 14 }],
    ['ghost', GHOST],
    ['done', { verdict: 'wrong_answer', passed: 0, total: 1, score: 0 }]
  ]),
  ghost_not_found: seq([
    ['compiling', {}],
    ['test', hidden(1, 'wrong_answer')],
    ['ghost_hunting', {}],
    ['done', { verdict: 'wrong_answer', passed: 0, total: 1, score: 0 }]
  ]),
  run_samples: seq([
    ['compiling', {}],
    ['test', sample(1, 'pass', '3')],
    ['test', sample(2, 'wrong_answer', '4')],
    ['done', { verdict: 'wrong_answer', passed: 1, total: 2, score: 0 }]
  ]),
  submit_hidden: seq([
    ['compiling', {}],
    ['test', hidden(1, 'pass')],
    ['test', hidden(2, 'pass')],
    ['test', hidden(3, 'wrong_answer')],
    ['done', { verdict: 'wrong_answer', passed: 2, total: 3, score: 60 }]
  ])
} satisfies Record<string, WireMessage[]>;

export type FixtureName = keyof typeof RUN_FIXTURES;

/** The SSE `event:` name and JSON `data:` string for each message in a sequence. */
export function fixtureMessages(
  name: FixtureName
): Array<{ eventName: string; rawData: string }> {
  return RUN_FIXTURES[name].map((message) => ({
    eventName: message.event,
    rawData: JSON.stringify(message.data)
  }));
}
