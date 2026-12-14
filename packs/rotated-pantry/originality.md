## Idea
A rotated sorted list can still be searched by halving: at each step one half is sorted, and that half tells you whether to keep it or drop it.

## Why it is original
The wording, the examples and the cases were written for this pack. The task is the well-known search in a rotated sorted array, so the originality is in the wording and the cases.

## Patterns used
Binary search on a rotated sorted array; at each probe one half is provably ordered.

## Checklist answers
The wording is my own (AU-1). The function uses `list[int]` and `int` (AU-2). Constraints match the schema, including `unique` (AU-3). The fourth example shows a target after the cut in one line (AU-4). Twelve hidden cases cover unrotated, half-rotated, empty, one-number, absent and longest-list shapes (AU-5, AU-6). Three ghosts carry hand-traced `got` values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(log n) and O(1) space (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
