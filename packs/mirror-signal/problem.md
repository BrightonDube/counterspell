# Mirror Signal

## Task
You are given a string. Pair the first letter with the last letter, the second letter with the second-to-last, and keep going toward the middle. Write `mirror_signal(signal)` and return how many pairs have two different letters. If the string has an odd length, the middle letter has no partner and is ignored.

## Input
- `signal` (string): only the letters `k`, `m` and `v`. It may be empty. At most `48` letters.

## Output
An integer: the number of pairs whose two letters are different. It is `0` when the string has fewer than two letters.

## Notes
- Each pair is counted once.
- A string with one letter, or none, has no pairs.

## Examples
- `mirror_signal("kmmmv")` returns `1`. The outer pair is `k` and `v`, which differ. The next pair is `m` and `m`, which match. The middle `m` has no partner.
- `mirror_signal("kmvmk")` returns `0`. The outer pair is `k` and `k`, and the next pair is `m` and `m`. Both match. The middle `v` has no partner.
- `mirror_signal("vmkm")` returns `2`. The pairs are `v` with `m`, and `m` with `k`. Both pairs differ.

## Constraints
- `0 <= len(signal) <= 48`
- Every letter is `k`, `m` or `v`.
