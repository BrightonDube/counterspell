import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import HintsTab from './HintsTab.svelte';

const SIGN_IN = '/login?next=/problems/two-sum';
const ladder = [{ rung: 1, text: 'Can an index pair with itself?' }];

// Requirements 10.1 to 10.8 (workspace-v3 T40).
// test-change: HNT-1 (T56). These HintPanel cases moved here when HintPanel was retired; the rung contract is unchanged.
describe('HintsTab authored rungs', () => {
  it('shows hint text as plain text', () => {
    const { container } = render(HintsTab, {
      props: {
        status: 'ready',
        revealed: [{ rung: 1, text: '<img src=x onerror="alert(1)"> nudge' }],
        nextRung: 2,
        signInHref: SIGN_IN,
        onNext: () => {}
      }
    });
    expect(container.querySelector('img')).toBeNull();
    expect(
      screen.getByText(/<img src=x onerror="alert\(1\)"> nudge/)
    ).toBeTruthy();
  });

  it('shows no request control while a rung is loading', () => {
    render(HintsTab, {
      props: {
        status: 'loading',
        revealed: [],
        nextRung: 1,
        pending: true,
        signInHref: SIGN_IN,
        onNext: () => {}
      }
    });
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('HintsTab', () => {
  it('shows the locked state and makes no request control', () => {
    const view = render(HintsTab, {
      props: {
        status: 'locked',
        revealed: [],
        nextRung: 1,
        signInHref: SIGN_IN,
        onNext: vi.fn()
      }
    });
    expect(view.getByText('Run or submit once to unlock hints.')).toBeTruthy();
    expect(view.queryByRole('button')).toBeNull();
  });

  it('shows a skeleton line while a hint is pending and disables the next control', () => {
    const view = render(HintsTab, {
      props: {
        status: 'loading',
        revealed: ladder,
        nextRung: 2,
        pending: true,
        signInHref: SIGN_IN,
        onNext: vi.fn()
      }
    });
    expect(view.container.querySelector('.skeleton-box')).not.toBeNull();
    expect(view.queryByRole('button')).toBeNull();
  });

  it('keeps earlier rungs and shows the error message', () => {
    const view = render(HintsTab, {
      props: {
        status: 'error',
        revealed: ladder,
        nextRung: 2,
        signInHref: SIGN_IN,
        onNext: vi.fn()
      }
    });
    expect(view.getByRole('alert').textContent).toContain(
      'This hint could not be loaded. Try again.'
    );
    expect(view.getByText('Can an index pair with itself?')).toBeTruthy();
  });

  it('says every hint is revealed when next_rung is null', () => {
    const view = render(HintsTab, {
      props: {
        status: 'ready',
        revealed: ladder,
        nextRung: null,
        signInHref: SIGN_IN,
        onNext: vi.fn()
      }
    });
    expect(
      view.getByText('Every hint for this spell is revealed.')
    ).toBeTruthy();
  });

  it('offers a sign-in link on 401', () => {
    const view = render(HintsTab, {
      props: {
        status: 'unauthorized',
        revealed: [],
        nextRung: 1,
        signInHref: SIGN_IN,
        onNext: vi.fn()
      }
    });
    expect(
      view.getByRole('link', { name: 'Sign in' }).getAttribute('href')
    ).toBe(SIGN_IN);
  });

  it('requests the next rung when the control is pressed', async () => {
    const onNext = vi.fn();
    const view = render(HintsTab, {
      props: {
        status: 'ready',
        revealed: ladder,
        nextRung: 2,
        signInHref: SIGN_IN,
        onNext
      }
    });
    await fireEvent.click(view.getByRole('button', { name: 'Reveal hint 2' }));
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('renders hint text as plain text', () => {
    const view = render(HintsTab, {
      props: {
        status: 'ready',
        revealed: [{ rung: 1, text: '<b>bold</b>' }],
        nextRung: null,
        signInHref: SIGN_IN,
        onNext: vi.fn()
      }
    });
    expect(view.container.querySelector('b')).toBeNull();
    expect(view.container.textContent).toContain('<b>bold</b>');
  });
});
