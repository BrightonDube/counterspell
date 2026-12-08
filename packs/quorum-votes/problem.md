# The Quorum Votes

## Task
For a vote, you are given a membership count `n` and a yes-vote count `votes`. Apply a strict majority threshold. Write `quorum_reached(n, votes)` and return `1` if `votes` is more than half of `n`, or `0` if it is not.

## Input
- `n` (integer): the number of members. `0 <= n <= 30`.
- `votes` (integer): the number of yes votes. `0 <= votes <= 30`.

## Output
`1` if `votes` is strictly more than `n / 2`, otherwise `0`.

## Notes
- "More than half" is strict. Exactly half is not enough.
- `votes` is not limited to `n`. The answer depends only on the comparison above.

## Examples
- `quorum_reached(5, 3)` returns `1`. Half of `5` is `2.5`, and `3` is more than that.
- `quorum_reached(4, 2)` returns `0`. Half of `4` is `2`, and `2` is not more than `2`. A tie does not pass.
- `quorum_reached(0, 0)` returns `0`. Half of `0` is `0`, and `0` is not more than `0`.

## Constraints
- `0 <= n <= 30`, `0 <= votes <= 30`
