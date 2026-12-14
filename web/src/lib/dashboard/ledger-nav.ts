// Keyboard model for the candle ledger grid (dashboard-grimoire-v3 T37, requirements 12.8 and 4.2).
// The grid is column-major: each column is one week of seven days, Monday first. The index of a cell is
// `week * 7 + weekday`, so ArrowUp and ArrowDown move one day and ArrowLeft and ArrowRight move one week.

export type LedgerKey =
  'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'Home' | 'End';

/**
 * Returns the index of the cell that receives focus after `key`. A move that leaves the grid or lands on an
 * unselectable cell keeps the current index. Home and End jump to the first and last selectable cell.
 */
export function nextCell(
  index: number,
  key: LedgerKey | string,
  selectable: readonly boolean[]
): number {
  if (key === 'Home') return firstSelectable(selectable) ?? index;
  if (key === 'End') return lastSelectable(selectable) ?? index;
  const delta = deltaFor(key);
  if (delta === null) return index;
  const target = index + delta;
  if (target < 0 || target >= selectable.length) return index;
  return selectable[target] ? target : index;
}

function deltaFor(key: string): number | null {
  switch (key) {
    case 'ArrowUp':
      return -1;
    case 'ArrowDown':
      return 1;
    case 'ArrowLeft':
      return -7;
    case 'ArrowRight':
      return 7;
    default:
      return null;
  }
}

function firstSelectable(selectable: readonly boolean[]): number | null {
  const found = selectable.indexOf(true);
  return found === -1 ? null : found;
}

function lastSelectable(selectable: readonly boolean[]): number | null {
  for (let index = selectable.length - 1; index >= 0; index -= 1) {
    if (selectable[index]) return index;
  }
  return null;
}
