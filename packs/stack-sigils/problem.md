# The Sigil Stack

## Task
A stack is a pile of numbers where you only add to the top and remove from the top. You are given a list of steps. A step that is a number above `0` adds that number to the top of the stack. A step that is `0` removes the number on top of the stack.

Write `top_sigil(ops)`. Follow the steps in order, from left to right. Return the number on top of the stack at the end, or `-1` if the stack is empty.

## Input
- `ops` (list of integers): the steps. Each step is `0` or a whole number from `1` to `99`. It may be empty. At most `40` steps.

## Output
An integer: the number on top of the stack after all steps, or `-1` if the stack is empty.

## Notes
- The stack starts empty.
- A `0` step when the stack is empty does nothing.
- The same number may be added more than once. Each time puts one more number on the stack.

## Examples
- `top_sigil([3, 7, 0])` returns `3` — `3` is added, then `7` is added on top of it. The `0` removes `7`, so `3` is on top.
- `top_sigil([5])` returns `5` — `5` is added and nothing is removed.
- `top_sigil([4, 0, 0])` returns `-1` — `4` is added, then the first `0` removes it. The second `0` finds an empty stack and does nothing. The stack is empty at the end.

## Constraints
- `0 <= len(ops) <= 40`
- Each step is `0` or a whole number with `1 <= step <= 99`.
