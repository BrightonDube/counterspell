// Examples for the candle ledger keyboard model (dashboard-grimoire-v3 T37, requirements 12.8 and 4.2).
import { describe, expect, it } from 'vitest';
import { nextCell } from './ledger-nav';

// Fourteen cells: two weeks. Cell 3 (Thursday of week one) and cell 10 are unselectable.
const mask = [
  true,
  true,
  true,
  false,
  true,
  true,
  true,
  true,
  true,
  true,
  false,
  true,
  true,
  true
];

describe('nextCell', () => {
  // Breaks if up and down move a week instead of a day.
  it('moves one day with ArrowUp and ArrowDown', () => {
    expect(nextCell(5, 'ArrowUp', mask)).toBe(4);
    expect(nextCell(5, 'ArrowDown', mask)).toBe(6);
  });

  // Breaks if left and right move a day instead of a week.
  it('moves one week with ArrowLeft and ArrowRight', () => {
    expect(nextCell(1, 'ArrowRight', mask)).toBe(8);
    expect(nextCell(8, 'ArrowLeft', mask)).toBe(1);
  });

  // Breaks if Home and End ignore unselectable cells.
  it('jumps to the first and last selectable cell with Home and End', () => {
    expect(nextCell(9, 'Home', mask)).toBe(0);
    expect(nextCell(2, 'End', mask)).toBe(13);
  });

  // Breaks if a blocked move moves focus onto an unselectable cell or off the grid.
  it('keeps the index when the move is blocked', () => {
    expect(nextCell(2, 'ArrowDown', mask)).toBe(2);
    expect(nextCell(2, 'ArrowUp', mask)).toBe(1);
    expect(nextCell(0, 'ArrowUp', mask)).toBe(0);
    expect(nextCell(13, 'ArrowRight', mask)).toBe(13);
  });
});
