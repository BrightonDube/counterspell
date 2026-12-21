## Idea
Deadlock-order check: every pair of locks must be used in one order only.

## Why it is original
The lock wording, the pairwise-order rule and the case set were written for this pack.

## Patterns used
Ordered pairs taken from each task, then a check that no pair appears in both orders.

## Checklist answers
The wording is my own (AU-1). The function takes two `list[int]` and returns `int` (AU-2). Constraints match the schema (AU-3). The examples stay one line each (AU-4). Hidden cases cover tasks with no shared lock, three-way agreement, repeated locks and conflicts between locks that are not next to each other (AU-5, AU-6). Three ghosts carry hand-traced values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(n^2) (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
