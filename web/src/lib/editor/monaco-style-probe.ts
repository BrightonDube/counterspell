// Checks that Monaco's core stylesheet actually applies to an editor that was just created. Without it
// Monaco still builds its DOM, so the page shows wrapped plain text and a visible textarea instead of an
// editor. The probe reads one rule from Monaco's own editor CSS that no app stylesheet sets:
// `.monaco-editor .view-lines { white-space: nowrap }`. A browser default for a div is `normal`.

/** Returns true when Monaco's core editor CSS is applied inside `container`. */
export function isMonacoStyled(container: HTMLElement): boolean {
  const lines = container.querySelector<HTMLElement>(
    '.monaco-editor .view-lines'
  );
  if (!lines) return false;
  return getComputedStyle(lines).whiteSpace === 'nowrap';
}
