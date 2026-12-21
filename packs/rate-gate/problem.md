# The Rate Gate

## Task
Write `rate_gate(events, capacity, refill)`. A gate has a bucket of tokens. The bucket starts full, with `capacity` tokens, at tick `0`. Each tick that passes adds `refill` tokens, but the bucket never holds more than `capacity`. Each row `[tick, take]` in `events` is a request for `take` tokens at that tick. If the bucket has at least `take` tokens, the request passes and the tokens are removed. Otherwise the request is turned away and nothing is removed. Return how many requests passed.

## Input
- `events` (list of lists of integers): each row is `[tick, take]`.
- `capacity` (integer): the most tokens the bucket can hold.
- `refill` (integer): the number of tokens added for each tick that passes.

## Output
Return the number of requests that passed. Return `0` if `events` is empty.

## Notes
- The rows are in order of `tick`. The tick never goes down from one row to the next.
- Before each request, add `refill` tokens for every tick since the previous request (or since tick `0` for the first request), then cap the bucket at `capacity`.
- Requests with the same tick are handled one after another in the order given. No tokens are added between them.
- A request for `0` tokens always passes.

## Examples
- `rate_gate([[0, 2], [1, 2], [2, 2]], 3, 1)` returns `2`. The bucket starts with `3`. The first request leaves `1`. One tick later the bucket has `2`, so the second request passes and leaves `0`. One more tick gives `1`, which is not enough for `2`.
- `rate_gate([[0, 5]], 3, 1)` returns `0`. The bucket can never hold `5` tokens.
- `rate_gate([[0, 4], [4, 4]], 4, 1)` returns `2`. The first request empties the bucket. Four ticks add `4` tokens, so the second request passes.

## Constraints
- `0 <= len(events) <= 30`
- Each row is `[tick, take]` with `0 <= tick <= 200` and `0 <= take <= 200`.
- `0 <= capacity <= 60`
- `0 <= refill <= 60`
