## Idea
Activity selection with a mandatory gap between picks.

## Why it is original
The relay wording, the gap rule and the cases were written for this pack.

## Patterns used
End-sorted greedy (ties broken by start) with a spacing check.

## Checklist answers
The wording is my own (AU-1). The function takes a `list[list[int]]` and an `int`, and returns `int` (AU-2). Constraints match the schema (AU-3). The examples stay one line each (AU-4). Hidden cases cover zero gaps, wide gaps, duplicates, touching requests and requests that end at the same number (AU-5, AU-6). Four ghosts carry hand-traced values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(n log n) (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
