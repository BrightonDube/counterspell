// dashboard-grimoire-v3 T56 (Requirements 15.1-15.3, 5.6, 5.7). Copy is taken from the spec's literal strings.
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import GrimoireHeaderBand from './GrimoireHeaderBand.svelte';

afterEach(() => cleanup());

describe('GrimoireHeaderBand', () => {
  it('shows the title, the supporting line and the progress for a signed-in caller', () => {
    render(GrimoireHeaderBand, {
      props: { signedIn: true, masteredCount: 3, totalPublished: 10, shown: 10 }
    });
    expect(
      screen.getByRole('heading', { level: 1, name: 'Grimoire' })
    ).toBeTruthy();
    expect(
      screen.getByText('Every published spell, grouped by school of magic.')
    ).toBeTruthy();
    expect(screen.getByText('3 of 10 spells mastered')).toBeTruthy();
    expect(
      screen.getByRole('img', { name: '3 of 10 spells mastered' })
    ).toBeTruthy();
  });

  it('shows the published count and no progress line for an anonymous caller', () => {
    render(GrimoireHeaderBand, {
      props: {
        signedIn: false,
        masteredCount: 0,
        totalPublished: 12,
        shown: 12
      }
    });
    expect(screen.getByText('12 published spells')).toBeTruthy();
    expect(screen.queryByRole('img', { name: /mastered/ })).toBeNull();
  });

  it('explains when the list shows fewer spells than are published', () => {
    render(GrimoireHeaderBand, {
      props: {
        signedIn: false,
        masteredCount: 0,
        totalPublished: 250,
        shown: 200
      }
    });
    expect(
      screen.getByText(
        'Showing the first 200 spells. Search and filters apply to these spells.'
      )
    ).toBeTruthy();
  });

  it('does not show the truncation notice when every published spell is listed', () => {
    render(GrimoireHeaderBand, {
      props: {
        signedIn: false,
        masteredCount: 0,
        totalPublished: 10,
        shown: 10
      }
    });
    expect(screen.queryByText(/Showing the first/)).toBeNull();
  });

  it('uses the green wraith in the art zone and leaves it out of the accessible tree', () => {
    const { container } = render(GrimoireHeaderBand, {
      props: { signedIn: false, masteredCount: 0, totalPublished: 1, shown: 1 }
    });
    const wraith = container.querySelector('img[src*="wraith-green"]');
    expect(wraith).not.toBeNull();
    expect(wraith?.getAttribute('alt')).toBe('');
  });
});
