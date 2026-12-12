## Idea
The longest path between two nodes can turn at any node, not only at the root. Hidden cases include trees where it skips the root.

## Why it is original
The tree is given as three index lists, and the edge-count convention and the wording were written for this pack. The task is the well-known diameter of a binary tree, so the originality is in the wording, the input form and the cases, not in the idea.

## Patterns used
Post-order subtree heights feeding a running span.

## Checklist answers
The wording is my own (AU-1). The function uses `list[int]` inputs and returns `int` (AU-2). Constraints match the schema (AU-3). The examples stay one line each (AU-4). Hidden cases cover a single node, skewed, balanced and off-root-path shapes (AU-5, AU-6); the empty tree is a public sample. Three ghosts carry hand-traced values (AU-7): the root-only path, counting nodes instead of edges, and the tree height. Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(n) time and O(n) space (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
