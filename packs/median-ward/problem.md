# The Median Ward

## Task
The median of a list is its middle number once the list is sorted. When the list has an even number of items, the median is halfway between the two middle numbers, which may not be a whole number. To keep the answer whole, write `median_x2(marks)` and return twice the median.

## Input
- `marks` (list of integers): the numbers, in any order. It may be empty. At most `40` items. Each is from `-999` to `999`.

## Output
An integer: twice the median. With an odd number of items it is twice the middle number. With an even number of items it is the sum of the two middle numbers. It is `0` for an empty list.

## Notes
- Sort first. The list is not given in order.
- Equal numbers each take their own place.
- Negative numbers are allowed.

## Examples
- `median_x2([3, 1, 2])` returns `4` ΓÇö sorted, the list is `1, 2, 3`. The middle is `2`, and twice `2` is `4`.
- `median_x2([4, 1, 3, 2])` returns `5` ΓÇö sorted, the list is `1, 2, 3, 4`. The two middle numbers are `2` and `3`, and they add up to `5`.
- `median_x2([])` returns `0` ΓÇö there are no numbers.

## Constraints
- `0 <= len(marks) <= 40`
- `-999 <= marks[i] <= 999`
