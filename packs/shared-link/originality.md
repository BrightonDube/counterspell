## Idea
Two walks over one list of links can join and share their last cells. The first shared cell is found by remembering the cells of one walk and checking the other walk against them.

## Why it is original
The wording, the examples and the cases were written for this pack. The task is the well-known "where do two linked lists meet", so the originality is in the wording and the input form with two start cells.

## Patterns used
Visited-set intersection over two walks.

## Checklist answers
The wording is my own (AU-1). `list[int]` plus two `int` params return `int` (AU-2). Constraints match the schema (AU-3). The examples explain each meet or miss in one line (AU-4). Hidden cases cover disjoint walks, walks that start on the same cell, walks that join, and the longest list allowed (AU-5, AU-6). Three ghosts carry hand-traced `got` values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(n) time and O(n) space (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
