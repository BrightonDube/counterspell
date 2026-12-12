## Idea
Finding the first cell that a walk along the links visits twice. Every cell is on the walk, so a visited set finds it.

## Why it is original
The wording, the examples and the cases were written for this pack. The task is the well-known "where does the loop in a linked list start", so the originality is in the wording and the input form.

## Patterns used
A visited set with the first repeated index, or a slow and fast pointer.

## Checklist answers
The wording is my own (AU-1). `list[int]` returns `int` (AU-2). Constraints match the schema (AU-3). The examples name each loop in one line (AU-4). Hidden cases cover empty, self-loop, distant-entry, no-loop and longest-list shapes (AU-5, AU-6). Three ghosts carry hand-traced `got` values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(n) time and O(n) space (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
