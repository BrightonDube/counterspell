import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import EditorSkeleton from './EditorSkeleton.svelte';

// Requirements 13.1, 13.2 (workspace-v3 T42): the skeleton keeps the editor shape and is decorative.
describe('EditorSkeleton', () => {
  it('is hidden from assistive technology', () => {
    const view = render(EditorSkeleton, { props: {} });
    expect(
      view.container
        .querySelector('.editor-skeleton')
        ?.getAttribute('aria-hidden')
    ).toBe('true');
  });

  it('draws one gutter number and one line bar per line', () => {
    const view = render(EditorSkeleton, { props: { lines: 5 } });
    expect(view.container.querySelectorAll('.gutter span').length).toBe(5);
    expect(view.container.querySelectorAll('.line').length).toBe(5);
  });
});
