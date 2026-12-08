# The Nonce Ward

## Task
You are given a list of messages in the order they arrive. Each message is a pair `[sender, nonce]`. A nonce is a number that should go up each time the same sender sends a message. A message is a repeat when its nonce is not higher than the highest nonce that sender used in an earlier message. Write `nonce_ward(msgs)` and return how many messages are repeats.

## Input
- `msgs` (list of pairs of integers): each item is `[sender, nonce]`, in the order the messages arrive. It may be empty. At most `40` items. `0 <= sender <= 500` and `0 <= nonce <= 500`.

## Output
An integer: the number of messages whose nonce is at most the highest nonce an earlier message from the same sender used.

## Notes
- Each sender is counted on its own. A message from one sender never changes the count for another sender.
- A nonce equal to the highest earlier one counts as a repeat.
- The first message from a sender is never a repeat, even if its nonce is `0`.

## Examples
- `nonce_ward([[0, 1], [0, 2], [0, 2]])` returns `1` ΓÇö sender `0` sends `1`, then `2`, then `2` again. The last `2` is not higher than the highest so far, so it is a repeat.
- `nonce_ward([[0, 1], [1, 1], [0, 2]])` returns `0` ΓÇö sender `1` has its own record, so its nonce `1` is not a repeat. Sender `0` goes from `1` to `2`, which is higher.
- `nonce_ward([[0, 3], [0, 1]])` returns `1` ΓÇö after `3`, the nonce `1` is lower than the highest so far, so it is a repeat.

## Constraints
- `0 <= len(msgs) <= 40`
- Each item is `[sender, nonce]` with `0 <= sender <= 500` and `0 <= nonce <= 500`.
