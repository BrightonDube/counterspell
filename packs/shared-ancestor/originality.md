## Idea
Finding the lowest node above two given nodes of a tree that is stored as index lists. A parent list turns the tree into two climbs.

## Why it is original
The wording, the index answer and the cases were written for this pack. The task is the well-known lowest common ancestor of a binary tree, so the originality is in the wording and the input form.

## Patterns used
Parent list construction plus a climb from each node.

## Checklist answers
The wording is my own (AU-1). The function uses `list[int]` and `int` inputs and returns `int` (AU-2). Constraints match the schema (AU-3). The examples stay one line each (AU-4). Hidden cases cover a single node, siblings, the root, a deep node, a node above the other and the same node twice (AU-5, AU-6). Three ghosts carry hand-traced values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(n) time (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
