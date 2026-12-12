## Idea
Finding the smallest number in a sorted list that was cut at one place and had its two parts swapped. Comparing the middle number with the last number shows which half holds the smallest number.

## Why it is original
The wording, the examples and the cases were written for this pack. The idea of finding the lowest number in a sorted list that was cut and swapped is classic, so the idea itself is not new. The originality rests on the wording, the plain examples and the input form.

## Patterns used
Binary search for the smallest number of a rotated list.

## Checklist answers
The wording is my own (AU-1). The function uses `list[int]` and returns `int` (AU-2). Constraints match the schema, including `unique` (AU-3). Each example gives a one-line reason (AU-4). Twelve hidden cases cover a single number, unrotated lists, half-rotated lists and the longest list allowed (AU-5, AU-6). Three ghosts carry hand-traced `got` values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(log n) and O(1) space (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
