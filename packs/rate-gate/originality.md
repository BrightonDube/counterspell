## Idea
A token bucket that refills with time, holds at most `capacity` tokens, and turns a request away when it has too few tokens.

## Why it is original
The wording, the examples and the cases were written for this pack. The token bucket is a well-known rate-limit idea, so the originality is in the wording, the tick-and-take input and the cases.

## Patterns used
One pass over the requests with a capped counter.

## Checklist answers
The wording is my own (AU-1). The function takes `list[list[int]]`, `int`, `int` and returns `int` (AU-2). Constraints match the schema (AU-3). The examples stay one line each (AU-4). Hidden cases cover an empty bucket, requests on the same tick, a request larger than the capacity, and a quiet gap that would overfill the bucket if it were not capped (AU-5, AU-6). Three ghosts carry hand-traced values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states one pass over the requests (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
