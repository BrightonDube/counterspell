# Prefix Echoes

## Task
You are given a list of numbers and some questions. Each question is a pair `[k, v]`. It asks: among the first `k` numbers of the list, how many are equal to `v`?

Write `prefix_counts(marks, queries)`. Return a list with one answer for each question, in the same order as the questions.

## Input
- `marks` (list of integers): the list of numbers. It may be empty. `0 <= marks[i] <= 40`. There are at most `40` numbers.
- `queries` (list of pairs of integers): `queries[j] = [k, v]` is one question. `0 <= k <= 40` and `0 <= v <= 40`. It may be empty. There are at most `20` questions.

## Output
A list of integers with the same length as `queries`. Answer `j` is the number of items equal to `queries[j][1]` among the first `queries[j][0]` items of `marks`. The list is empty when there are no questions.

## Notes
- "The first `k` numbers" means `marks[0]` up to `marks[k - 1]`.
- If `k` is `0`, no number is looked at, so the answer is `0`.
- If `k` is larger than the length of `marks`, look at every number in the list.
- If `marks` is empty, every answer is `0`.

## Examples
- `prefix_counts([4, 4, 2, 4], [[2, 4], [4, 2]])` returns `[2, 1]` — among the first `2` numbers (`4, 4`), the number `4` appears twice. Among the first `4` numbers, the number `2` appears once.
- `prefix_counts([1, 2], [[0, 1]])` returns `[0]` — `k` is `0`, so no number is looked at.
- `prefix_counts([9, 9, 9], [[3, 9], [2, 7]])` returns `[3, 0]` — all three numbers are `9`, and there is no `7` in the first `2` numbers.

## Constraints
- `0 <= len(marks) <= 40` and `0 <= marks[i] <= 40`
- `0 <= len(queries) <= 20`, and every question has exactly `2` numbers
- `0 <= k <= 40` and `0 <= v <= 40`
