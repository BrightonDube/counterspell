## Idea
Picking the most requests so that no two cover the same number. Taking the request that ends earliest leaves the most room for the rest.

## Why it is original
The wording, the shared-number rule and the cases were written for this pack. The task is the well-known "activity selection", so the originality is in the wording and the input form.

## Patterns used
A greedy pick after sorting by end number.

## Checklist answers
The wording is my own (AU-1). The function takes a `list[list[int]]` and returns `int` (AU-2). Constraints match the schema (AU-3). The examples stay one line each (AU-4). Hidden cases cover requests that touch at one number, a long request that blocks short ones, nested, duplicate and separate requests (AU-5, AU-6). Three ghosts carry hand-traced values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(n log n) (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
