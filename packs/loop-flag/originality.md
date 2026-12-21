## Idea
Telling whether a walk along the links ever stops. The walk needs some memory of the cells it has already visited, so a visited set is the natural tool.

## Why it is original
The wording, the examples and the cases were written for this pack. The task is the well-known "does this linked list have a loop", so the originality is in the wording and the input form.

## Patterns used
Visited-set traversal over an index array.

## Checklist answers
The wording is my own (AU-1). The function uses `list[int]` and returns `int` (AU-2). Constraints match the schema (AU-3). The examples name the loop in one line (AU-4). Hidden cases cover self-loops, loops that close at a later cell, chains that end at -1 and the longest list allowed (AU-5, AU-6). Three ghosts carry hand-traced `got` values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(n) time and O(n) space (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
