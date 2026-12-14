# The Alloc Rite

## Task
A computer has a row of memory blocks, and each block has some free space. Requests arrive one at a time, and each asks for some space. For each request, look at the blocks from the first to the last. Give the request to the first block that has at least that much free space, and take that space away from the block. If no block has enough free space, skip the request and change nothing. Write `alloc_rite(blocks, reqs)` and return how many requests were given a block.

## Input
- `blocks` (list of integers): the free space of each block, in order. It may be empty. At most `16` items. Each is from `0` to `60`.
- `reqs` (list of integers): the space each request asks for, in order. It may be empty. At most `16` items. Each is from `0` to `60`.

## Output
An integer from `0` to `len(reqs)`: the number of requests that were given a block.

## Notes
- Every request starts looking at the first block again.
- A skipped request does not stop the later requests. A smaller request after it can still be given a block.
- A request for `0` fits in any block that exists, even a block with no free space, and it takes nothing away. If there are no blocks, nothing is given.
- Space that is taken is not given back.

## Examples
- `alloc_rite([10, 4, 8], [6, 4, 8, 2, 9])` returns `4`. `6` goes to the first block (`10` becomes `4`). `4` goes to the first block again (`4` becomes `0`). `8` fits only the last block. `2` goes to the second block (`4` becomes `2`). `9` fits nowhere, so it is skipped.
- `alloc_rite([4, 4, 4], [4, 4, 4, 4])` returns `3`. Each request for `4` uses up one whole block, so the fourth request finds all blocks empty.
- `alloc_rite([], [1, 2])` returns `0`. There are no blocks, so nothing can be given.

## Constraints
- `0 <= len(blocks), len(reqs) <= 16` with `0 <= size <= 60`
