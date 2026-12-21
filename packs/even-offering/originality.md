## Idea
Splitting a list into a fixed number of groups of neighbouring numbers so that the largest group total is as small as possible. A limit on the group total can be checked with one greedy pass, and the best limit is found by searching over the possible answers.

## Why it is original
The wording, the examples and the cases were written for this pack. The pattern of splitting a list into groups so that the biggest group total is as small as possible is classic, so the idea itself is not new. The originality rests on the wording, the examples and the input form.

## Patterns used
Binary search over the answer, with a greedy check for each limit.

## Checklist answers
The wording is my own (AU-1). The function uses `list[int]` and `int` (AU-2). Constraints match the schema and keep `parts <= len(offers)` so a split always exists (AU-3). The examples show the best split in one line each (AU-4). Twelve hidden cases cover one group, one number per group, evenly split lists and lists where the totals cannot be balanced (AU-5, AU-6). Three ghosts carry hand-traced `got` values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(n log s) and O(1) space (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
