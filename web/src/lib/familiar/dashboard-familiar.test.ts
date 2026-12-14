// dashboard-grimoire-v3 T28: the pure dashboard Familiar model (Requirements 9.1, 9.2, 9.3, 9.7, 9.9, 1.4). Each
// test names the break it catches. The examples use hand-written values, so no expected value is computed by the code.
import { describe, expect, it } from 'vitest';
import type { DashboardSubmission } from '../dashboard/types';
import { familiarModel } from './dashboard-familiar';

const NEUTRAL_STILL = '/art/familiar/jack-o-lantern-orange-192.webp';

function submission(
  overrides: Partial<DashboardSubmission> = {}
): DashboardSubmission {
  return {
    id: 'run-1',
    problemSlug: 'two-sum',
    problem: {
      slug: 'two-sum',
      title: 'Two Sum'
    } as DashboardSubmission['problem'],
    lang: 'python',
    mode: 'submit',
    status: 'completed',
    verdict: 'accepted',
    passed: 3,
    total: 3,
    score: 100,
    createdAt: '2026-12-01T10:00:00Z',
    finishedAt: '2026-12-01T10:00:02Z',
    familiarMood: null,
    ghostFound: null,
    ...overrides
  } as DashboardSubmission;
}

describe('familiarModel', () => {
  // Breaks if a visitor with no runs sees a mood or an error instead of the sleeping Familiar.
  it('shows the sleeping caption and the neutral still with no latest result', () => {
    const model = familiarModel(null);
    expect(model).toEqual({
      kind: 'sleeping',
      caption: 'The Familiar is asleep until your first run.',
      src: NEUTRAL_STILL
    });
  });

  // Breaks if the speech names the wrong problem or leaves out the verdict the learner sees on the page.
  it('speaks the problem title and the verdict label', () => {
    const model = familiarModel(submission());
    expect(model.kind).toBe('result');
    if (model.kind !== 'result') return;
    expect(model.speech).toBe('Your newest submission, Two Sum, was Accepted.');
  });

  // Breaks if an unknown catalogue entry hides the problem, which would leave the speech without a name.
  it('falls back to the problem slug when the problem is unknown', () => {
    const model = familiarModel(submission({ problem: null }));
    if (model.kind !== 'result') throw new Error('expected a result model');
    expect(model.speech).toBe('Your newest submission, two-sum, was Accepted.');
  });

  // Breaks if a mood name appears for a run that has no measured mood, which would invent a measurement.
  it('omits the mood name when no mood was measured', () => {
    const model = familiarModel(submission({ familiarMood: null }));
    if (model.kind !== 'result') throw new Error('expected a result model');
    expect(model.moodName).toBeNull();
    expect(model.src).toBe(NEUTRAL_STILL);
    expect(model.srLabel).toBe('Familiar: Accepted');
  });

  // Breaks if the mood still or its name is wrong for a measured mood, so the picture disagrees with the words.
  it('uses the matching mood still and name when a mood was measured', () => {
    const model = familiarModel(submission({ familiarMood: 4 }));
    if (model.kind !== 'result') throw new Error('expected a result model');
    expect(model.moodName).toBe('pleased');
    expect(model.src).toBe('/art/familiar/moods/familiar-4-pleased.webp');
    expect(model.srLabel).toBe('Familiar: Accepted, pleased');
  });

  // Breaks if a failed run is described as a success, which would mislead the learner about their own result.
  it('labels a failed verdict as a wrong answer, not as accepted', () => {
    const model = familiarModel(
      submission({ verdict: 'wrong_answer', familiarMood: 1 })
    );
    if (model.kind !== 'result') throw new Error('expected a result model');
    expect(model.speech).toContain('Two Sum');
    expect(model.srLabel).toMatch(/^Familiar: /);
    expect(model.srLabel).not.toContain('Accepted');
  });
});
