# The Order Count

## Task
You have `n` items, numbered `0` to `n - 1`. You also have a list of rules. A rule `[a, b]` means item `a` must come somewhere before item `b`.

Write `order_count(edges, n)`. Return how many different ways there are to put all `n` items in a row so that every rule holds.

## Input
- `edges` (list of lists of two integers): the rules. Each `[a, b]` means item `a` must come before item `b`. It may be empty. Every number is from `0` to `8`.
- `n` (integer): the number of items. `0 <= n <= 8`.

## Output
An integer: the number of different rows that follow every rule. It is `0` when no row works.

## Notes
- If the same rule appears more than once, it counts once.
- A rule with a number outside `0` to `n - 1` is ignored.
- A rule `[a, a]` whose number is from `0` to `n - 1` asks for an item to come before itself. That can never hold, so the answer is `0`. If `a` is outside that range, the rule is ignored, like any other rule with a number outside it.
- If the rules go in a circle (for example `0` before `1`, and `1` before `0`), no row works, so the answer is `0`.
- With `n = 0` there is one row, the empty one, so the answer is `1`.

## Examples
- `order_count([[0, 1], [0, 2]], 3)` returns `2` — item `0` must come first, then `1` and `2` can follow in either order.
- `order_count([[0, 1], [1, 0]], 2)` returns `0` — `0` must come before `1` and `1` must come before `0`, which cannot both be true.
- `order_count([], 3)` returns `6` — there are no rules, so every row of three items works: 3 × 2 × 1 = 6.

## Constraints
- `0 <= len(edges) <= 20`, and each rule has exactly two numbers
- every number in a rule is from `0` to `8`
- `0 <= n <= 8`
