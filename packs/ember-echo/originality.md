## Idea
Longest shared echo between two scrawls — the paired-prefix table.

## Why it is original
The algorithm is the standard longest common subsequence. The pack uses independently composed wording and examples; the mural and burial example shows a skipped letter and makes the upper bound checkable.

## Patterns used
Paired-prefix max table.

## Checklist answers
The wording is my own (AU-1). The function takes two `str` inputs and returns `int` (AU-2). Constraints match the schema (AU-3). The examples stay one line each (AU-4). Hidden cases cover empty scrawls, disjoint letters, full matches and repeated letters (AU-5, AU-6). Three ghosts carry hand-traced values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(len × len) (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
