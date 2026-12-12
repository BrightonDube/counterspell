## Idea
Finding the top of a list that rises to one top and then falls. Comparing a number with the one next to it shows which side of the list holds the top.

## Why it is original
The wording, the rise-then-fall rule and the examples were written for this pack. The idea of finding the top of a list that rises and then falls is classic, so the idea itself is not new. The originality rests on the wording, the plain examples and the input form.

## Patterns used
Binary search on a list that rises and then falls.

## Checklist answers
The wording is my own (AU-1). The function uses `list[int]` and returns `int` (AU-2). Constraints match the schema, and the rise-then-fall shape is stated in the statement (AU-3). The examples give a one-line reason each (AU-4). Eleven curated hidden cases cover a top at either end, a top in the middle, and the longest list allowed (AU-5, AU-6). Three ghosts carry hand-traced `got` values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(log n) and O(1) space (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
