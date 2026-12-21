import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import TestResultsTab from './TestResultsTab.svelte';
import { EMPTY_TEXT, type ResultRowsModel } from './result-rows';
import type { OutcomeModel } from './outcome';

// Fixture rows: labelled test data, not a real run.
const liveModel: ResultRowsModel = {
  kind: 'final',
  summary: '1 of 2 passed',
  previousLabel: null,
  rows: [
    {
      ordinal: 1,
      state: 'reported',
      verdict: 'pass',
      label: 'Sample 1',
      time: '12 ms',
      sample: null
    },
    {
      ordinal: 2,
      state: 'reported',
      verdict: 'fail',
      label: 'Sample 2',
      time: '9 ms',
      sample: {
        input: '[0, 0]',
        expected: '[0, 1]',
        got: '[0, 0]',
        stderr: null,
        truncated: false
      }
    },
    {
      ordinal: 3,
      state: 'reported',
      verdict: 'fail',
      label: 'Hidden test 3',
      time: '4 ms',
      sample: null
    }
  ]
};

const wrongAnswer: OutcomeModel = {
  heading: 'Wrong answer',
  icon: 'fail',
  passedLine: '1 of 3 passed',
  failingOrdinals: [2, 3],
  note: null,
  selectTab: null,
  runAgain: false,
  message: null
};

// Requirements 15.1 to 15.9, 16.1, 16.2, 16.4, 16.5, 16.7, 16.8 (workspace-v3 T44, T45).
describe('TestResultsTab', () => {
  it('shows the empty text when no run exists', () => {
    const view = render(TestResultsTab, {
      props: {
        model: { kind: 'empty', rows: [], summary: null, previousLabel: null }
      }
    });
    expect(view.getByText(EMPTY_TEXT)).toBeTruthy();
  });

  it('shows each verdict word, the time and the summary', () => {
    const view = render(TestResultsTab, { props: { model: liveModel } });
    expect(view.getByText('PASSED')).toBeTruthy();
    expect(view.getAllByText('FAILED').length).toBe(2);
    expect(view.getByText('12 ms')).toBeTruthy();
    expect(view.getByText('1 of 2 passed')).toBeTruthy();
  });

  it('expands a failed sample row and shows no detail for a hidden row', () => {
    const view = render(TestResultsTab, { props: { model: liveModel } });
    const details = view.container.querySelectorAll('dl.detail');
    expect(details.length).toBe(1);
    expect(details[0].textContent).toContain('[0, 1]');
    expect(view.getByText('Hidden test 3')).toBeTruthy();
  });

  it('shows the outcome heading and failing tests from the outcome model', () => {
    const view = render(TestResultsTab, {
      props: { model: liveModel, outcome: wrongAnswer }
    });
    expect(view.getByText('Wrong answer')).toBeTruthy();
    expect(view.getByText('Failing tests: 2, 3')).toBeTruthy();
  });

  it('shows Run again only when the outcome allows it, and calls back', async () => {
    const onRunAgain = vi.fn();
    const retry: OutcomeModel = {
      ...wrongAnswer,
      heading: 'Time limit exceeded',
      icon: 'stopped',
      runAgain: true
    };
    const view = render(TestResultsTab, {
      props: { model: liveModel, outcome: retry, onRunAgain }
    });
    await fireEvent.click(view.getByRole('button', { name: 'Run again' }));
    expect(onRunAgain).toHaveBeenCalledTimes(1);
  });

  it('never labels a retries-exhausted error as a wrong answer', () => {
    const internal: OutcomeModel = {
      heading: 'Internal error (not a wrong answer)',
      icon: 'stopped',
      passedLine: null,
      failingOrdinals: [],
      note: null,
      selectTab: null,
      runAgain: true,
      message: 'The judge could not finish this run.'
    };
    const view = render(TestResultsTab, {
      props: {
        model: { kind: 'empty', rows: [], summary: null, previousLabel: null },
        outcome: internal
      }
    });
    expect(view.getByText('Internal error (not a wrong answer)')).toBeTruthy();
    expect(view.queryByText('Wrong answer')).toBeNull();
  });

  it('labels rows from a previous run', () => {
    const view = render(TestResultsTab, {
      props: {
        model: {
          kind: 'previous',
          rows: liveModel.rows,
          summary: null,
          previousLabel: 'Previous run'
        }
      }
    });
    expect(view.getByText('Previous run')).toBeTruthy();
  });
  // test-change: IDE-5 (T56). This output-as-text case moved here from TestPanel.test.ts.
  it('keeps program output as text, never as markup', () => {
    const { container } = render(TestResultsTab, {
      props: {
        model: {
          kind: 'live',
          summary: null,
          previousLabel: null,
          rows: [
            {
              ordinal: 1,
              state: 'reported',
              verdict: 'fail',
              label: 'Sample 1',
              time: '3 ms',
              sample: {
                input: '[1]',
                expected: '1',
                got: '<script>alert(1)</script>',
                stderr: null,
                truncated: false
              }
            }
          ]
        }
      }
    });
    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toContain('<script>alert(1)</script>');
  });
});
