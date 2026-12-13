// Tests for the catalogue list parser (dashboard-grimoire-v3 T12, requirements 1.2, 1.6, 19.5, 19.8).
// Each test names the break it catches. No test calls the network.
import { describe, expect, it } from 'vitest';
import { ContractError } from '../contract';
import { CATALOGUE_CAP, parseCatalogue } from './types';

const row = {
  slug: 'two-sum',
  title: 'Two Sum',
  difficulty: 'easy',
  track: { slug: 'arrays', name: 'Arrays' },
  concepts: [{ slug: 'hash-maps', name: 'Hash maps' }],
  status: 'solved'
};

describe('parseCatalogue', () => {
  // Breaks if a problem row loses its track, concepts or status on the way to the Grimoire page.
  it('parses each row to a CatalogueProblem and keeps the solve status', () => {
    const list = parseCatalogue({
      problems: [row, { ...row, slug: 'three-sum', status: 'attempted' }],
      total_published: 2
    });
    expect(list.problems[0]).toEqual({
      slug: 'two-sum',
      title: 'Two Sum',
      difficulty: 'easy',
      track: { slug: 'arrays', name: 'Arrays' },
      concepts: [{ slug: 'hash-maps', name: 'Hash maps' }],
      status: 'solved'
    });
    expect(list.problems[1]?.status).toBe('attempted');
  });

  // Breaks if an older server without total_published makes the whole Grimoire fail to load.
  it('reads totalPublished as null when the server does not send it', () => {
    expect(parseCatalogue({ problems: [] }).totalPublished).toBeNull();
    expect(
      parseCatalogue({ problems: [], total_published: 7 }).totalPublished
    ).toBe(7);
  });

  // Breaks if the full catalogue (205 published problems) is rejected by the old 200-row parser cap.
  it('accepts a body with more than 200 rows, up to the list cap', () => {
    for (const count of [205, CATALOGUE_CAP]) {
      const problems = Array.from({ length: count }, (_, i) => ({
        ...row,
        slug: `problem-${i}`
      }));
      expect(
        parseCatalogue({ problems, total_published: count }).problems
      ).toHaveLength(count);
    }
  });

  // Breaks if a response over the server's list-row cap is rendered instead of rejected (requirement 19.5).
  it('rejects a body with more rows than the list cap', () => {
    const problems = Array.from({ length: CATALOGUE_CAP + 1 }, (_, i) => ({
      ...row,
      slug: `problem-${i}`
    }));
    expect(() =>
      parseCatalogue({ problems, total_published: CATALOGUE_CAP + 1 })
    ).toThrow(ContractError);
  });

  // Breaks if an unknown status word is shown as a real progress state.
  it('rejects a status the server does not define', () => {
    expect(() =>
      parseCatalogue({ problems: [{ ...row, status: 'started' }] })
    ).toThrow(ContractError);
  });

  // Breaks if anonymous callers, who get status null, are rejected (requirement 1.2).
  it('allows status null for an anonymous caller', () => {
    const list = parseCatalogue({ problems: [{ ...row, status: null }] });
    expect(list.problems[0]?.status).toBeNull();
  });

  // Breaks if a body without the problems array is accepted as an empty catalogue.
  it('rejects a body with no problems array', () => {
    expect(() => parseCatalogue({ total_published: 0 })).toThrow(ContractError);
  });
});
