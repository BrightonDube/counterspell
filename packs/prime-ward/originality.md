## Idea
Teach inclusive counting: report the number of primes up to a limit, not whether the limit itself is prime.

## Why it is original
The sieve is a standard technique, and this exercise does not claim to invent it. This pack uses its own wording, inclusive counting contract, range and boundary examples to teach the difference between testing one number and counting many.

## Patterns used
Sieve of Eratosthenes, or trial division per candidate.

## Checklist answers
The wording is my own (AU-1). The function takes an `int` and returns `int` (AU-2). Constraints match the schema (AU-3). The examples stay one line each (AU-4). Hidden cases cover 0, 1, twin primes at the cap and the top bound (AU-5, AU-6). Three ghosts carry hand-traced values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O(n log log n) (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
