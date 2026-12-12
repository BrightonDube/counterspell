## Idea
Checking whether a binary tree is a mirror of itself by pairing nodes from the two sides and walking down both sides together.

## Why it is original
The idea that a tree can mirror itself is a classic pattern, so the idea itself is not new. What is new here is the written form: the pairing rule is spelled out as three plain bullets, the tree is given as three parallel lists (numbers, left children, right children), and the examples and reasons were written for this pack. The wording, the list input form and the plain examples are the original part.

## Patterns used
Simultaneous descent over two mirrored sides of a tree.

## Checklist answers
The wording is my own (AU-1). The function uses `list[int]` inputs and returns `int` (AU-2). Constraints match the schema (AU-3). The examples stay one line each (AU-4). The empty tree is a sample. Hidden cases cover a single node, mirrored shapes, one-sided shapes, same-order-instead-of-reversed near misses and a four-level near miss (AU-5, AU-6). Three ghosts carry hand-traced values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(n) time and O(n) space (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
