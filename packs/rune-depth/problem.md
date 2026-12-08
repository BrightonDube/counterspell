# The Rune Depth

## Task
You have `n` items, numbered `0` to `n - 1`. You also have a list of rules. A rule `[a, b]` means item `a` must come somewhere before item `b`.

A chain is a sequence of items where each item has a rule that makes it come before the next one. For example, the rules `[0, 1]` and `[1, 2]` make the chain `0, 1, 2`. An item on its own is a chain of one item.

Write `rune_depth(edges, n)`. Return the number of items in the longest chain.

## Input
- `edges` (list of lists of two integers): the rules. Each `[a, b]` means item `a` must come before item `b`. It may be empty. At most `20` rules, every number from `0` to `8`.
- `n` (integer): the number of items. `0 <= n <= 8`.

## Output
An integer: the number of items in the longest chain. It is `0` when `n` is `0`, and it is `0` when the rules cannot all hold at once (see Notes).

## Notes
- If the same rule appears more than once, it counts once.
- A rule with a number outside `0` to `n - 1` is ignored.
- A rule `[a, a]` whose number is from `0` to `n - 1` asks for an item to come before itself. That can never hold, so the answer is `0`. If `a` is outside that range, the rule is ignored, like any other rule with a number outside it.
- If the rules go in a circle anywhere (for example `0` before `1`, and `1` before `0`), the answer is `0`, even if some other items form a long chain.
- Items that no rule mentions are chains of one item.

## Examples
- `rune_depth([[0, 1], [1, 2]], 3)` returns `3` — the rules make the chain `0, 1, 2`, which has 3 items.
- `rune_depth([[0, 1], [0, 2]], 3)` returns `2` — the chains are `0, 1` and `0, 2`. Each has 2 items, and no chain is longer.
- `rune_depth([[0, 1], [1, 0]], 2)` returns `0` — `0` must come before `1` and `1` must come before `0`, so the rules go in a circle.

## Constraints
- `0 <= len(edges) <= 20`, and each rule has exactly two numbers
- every number in a rule is from `0` to `8`
- `0 <= n <= 8`
