// dashboard-grimoire-v3 T28: the view model for the Familiar on the dashboard (Requirements 9.1, 9.2, 9.3, 9.7,
// 9.9, 1.4). It is pure: it turns the newest run into the still, the speech and the screen-reader label. It says
// only what the run recorded, and it never invents a mood.
import type { DashboardSubmission } from '../dashboard/types';
import { runStatusLabel } from '../dashboard/labels';
import { MOOD_NAMES, type Mood } from './types';

export type DashboardFamiliarModel =
  | { kind: 'sleeping'; caption: string; src: string }
  | {
      kind: 'result';
      src: string;
      moodName: string | null;
      speech: string;
      srLabel: string;
    };

const NEUTRAL_STILL = '/art/familiar/jack-o-lantern-orange-192.webp';

/** The mood name for a measured mood from 1 to 5, or null when no mood was recorded. */
function moodNameFor(mood: number | null): string | null {
  if (mood === null || !Number.isInteger(mood) || mood < 1 || mood > 5)
    return null;
  return MOOD_NAMES[mood as Mood];
}

/**
 * Builds the Familiar's view for the newest run. With no run, the Familiar sleeps on the neutral still. With a run,
 * it speaks the problem title (or its slug when the catalogue entry is missing) and the verdict label.
 */
export function familiarModel(
  latest: DashboardSubmission | null
): DashboardFamiliarModel {
  if (latest === null) {
    return {
      kind: 'sleeping',
      caption: 'The Familiar is asleep until your first run.',
      src: NEUTRAL_STILL
    };
  }

  const title = latest.problem?.title ?? latest.problemSlug;
  const verdict = runStatusLabel(latest.status, latest.verdict);
  const moodName = moodNameFor(latest.familiarMood);
  const src =
    moodName === null
      ? NEUTRAL_STILL
      : `/art/familiar/moods/familiar-${latest.familiarMood}-${moodName}.webp`;

  return {
    kind: 'result',
    src,
    moodName,
    speech: `Your newest submission, ${title}, was ${verdict}.`,
    srLabel:
      moodName === null
        ? `Familiar: ${verdict}`
        : `Familiar: ${verdict}, ${moodName}`
  };
}
