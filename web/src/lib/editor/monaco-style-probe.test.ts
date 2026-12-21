// Tests for the Monaco style probe. The browser computes styles from real CSS here, so each case adds or
// leaves out the one Monaco rule the probe relies on.
import { afterEach, describe, expect, it } from 'vitest';
import { isMonacoStyled } from './monaco-style-probe';

function editorDom(): HTMLDivElement {
  const container = document.createElement('div');
  container.innerHTML =
    '<div class="monaco-editor"><div class="lines-content"><div class="view-lines"></div></div></div>';
  document.body.appendChild(container);
  return container;
}

afterEach(() => {
  document.body.innerHTML = '';
  document.head.innerHTML = '';
});

describe('isMonacoStyled', () => {
  // Breaks if an editor built without Monaco's stylesheet is reported as ready (the live unstyled-editor bug).
  it('reports an editor without Monaco CSS as unstyled', () => {
    expect(isMonacoStyled(editorDom())).toBe(false);
  });

  // Breaks if the probe rejects an editor whose core stylesheet did load.
  it('reports an editor with Monaco CSS as styled', () => {
    const style = document.createElement('style');
    style.textContent = '.monaco-editor .view-lines{white-space:nowrap}';
    document.head.appendChild(style);
    expect(isMonacoStyled(editorDom())).toBe(true);
  });

  // Breaks if a container with no editor DOM at all counts as styled.
  it('reports a container without editor lines as unstyled', () => {
    const empty = document.createElement('div');
    document.body.appendChild(empty);
    expect(isMonacoStyled(empty)).toBe(false);
  });
});
