// Tests for the weak concept chips (dashboard-grimoire-v3 T41, requirements 13.2, 13.3, 13.9).
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import ConceptChips from './ConceptChips.svelte';
import type { WeakConcept } from './types';

afterEach(() => cleanup());

const weak: WeakConcept[] = [
  {
    slug: 'hash maps',
    name: 'Hash maps',
    failureCount: 7,
    lastFailedAt: '2026-12-01T09:00:00Z'
  },
  {
    slug: 'sliding-window',
    name: 'Sliding window',
    failureCount: 3,
    lastFailedAt: '2026-11-30T09:00:00Z'
  }
];

describe('ConceptChips', () => {
  // Breaks if the chip does not open the Grimoire filtered to the concept, or if the slug is not encoded.
  it('links each chip to the Grimoire with the concept slug encoded', () => {
    render(ConceptChips, { props: { weakConcepts: weak } });
    const link = screen.getByRole('link', {
      name: 'Hash maps, 7 failed attempts, open in Grimoire'
    });
    expect(link.getAttribute('href')).toBe('/problems?concept=hash%20maps');
  });

  // Breaks if the failure count is not shown as text.
  it('shows the failure count as text in the chip', () => {
    render(ConceptChips, { props: { weakConcepts: weak } });
    const link = screen.getByRole('link', {
      name: 'Sliding window, 3 failed attempts, open in Grimoire'
    });
    expect(link.textContent).toContain('3');
  });

  // Breaks if an empty list still renders a heading or an empty region.
  it('renders nothing when there are no weak concepts', () => {
    render(ConceptChips, { props: { weakConcepts: [] } });
    expect(screen.queryByRole('heading', { name: 'Weak concepts' })).toBeNull();
  });
});
