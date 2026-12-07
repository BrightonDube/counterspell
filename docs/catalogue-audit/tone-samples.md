# Tone samples: three statements in format v2 (beginner voice, nothing applied)

Rewritten 7 Dec 2026, 22:15 SAST, to follow Brighton's voice rule of that time (see `.kiro/steering/brighton-decisions.md`, newest entries). The first draft of this file was too themed ("vault keeps its treasures", "petitioners") and is replaced. No pack file has been changed. The contract facts (rules, bounds, return values) are the same as in the first draft and in each pack's reference. Only the language changed.

The voice rule in one paragraph: a beginner must be able to read the problem and understand it right away. Plain, everyday words with concrete terms (list, number, return, block, request). Short sentences. Say exactly what the input is, what to compute and what to return. Theme only sparingly: a themed title or name, or at most one short flavour line, and never in place of a plain description. A themed word that stays is explained in plain terms. No jargon unless it is defined right there. Each example shows the input, the output and a one-line plain reason.

How a pack reads in format v2:

- The title and subtitle come from `meta.toml`. The page shows them once. The statement file keeps its `# Title` line for people who read the raw file, and the page removes it (T04, done). The title is the one place a themed word may stay.
- `## Task` says the job in plain words. `## Input` has one bullet per parameter. `## Output` says exactly what comes back. `## Notes` holds edge rules and is optional.
- Examples live in `[[samples]]` with an optional `explanation`. The page shows them from there.
- Contract text means every section. Themed words stay out of all of it, the Task paragraph included. The audit (`STM-08`) flags a themed word anywhere outside the title line.

---

## 1. The Alloc Rite

**Subtitle:** First-Fit Memory Allocation
**Difficulty:** medium → easy (one nested loop; sizes up to 16)
**Concepts:** `systems`, `greedy`, `edge-cases` → `memory-management`, `simulation`, `arrays` (`memory-management` arrives with the `systems` split)
**Change class:** editorial (wording, two added samples, one hint corrected) plus metadata (difficulty, concepts). Judging behaviour is unchanged.

```markdown
# The Alloc Rite

## Task
A computer has a row of memory blocks. Each block has some free space. Requests arrive one at a time, and each request asks for some space.

For each request, look at the blocks from the first to the last. Give the request to the first block that has at least that much free space, and take that space away from the block. If no block has enough free space, skip the request and change nothing. Return how many requests were given a block.

## Input
- `blocks` (list of integers): the free space of each block, in order. It may be empty. `0 <= blocks[i] <= 60`.
- `reqs` (list of integers): the space each request asks for, in the order the requests arrive. It may be empty. `0 <= reqs[j] <= 60`.

## Output
An integer from `0` to `len(reqs)`: the number of requests that were given a block.

## Notes
- Every request starts looking at the first block again, even when earlier requests were given later blocks.
- A skipped request does not stop the later requests. A smaller request that comes after it can still be given a block.
- A request for `0` fits in any block that exists, even a block with no free space, and it takes nothing away. If there are no blocks at all, nothing is given, not even a request for `0`.

## Constraints
- `0 <= len(blocks) <= 16` and `0 <= len(reqs) <= 16`
- `0 <= blocks[i] <= 60` and `0 <= reqs[j] <= 60`
```

Samples (explanations are shown on the page; three are today's samples, one is new):

| Call | Returns | Explanation |
|---|---|---|
| `alloc_rite([10, 4, 8], [6, 4, 8, 2, 9])` | `4` | `6` goes to the first block (10 becomes 4). `4` goes to the first block again (4 becomes 0). `8` fits only the last block. `2` goes to the second block (4 becomes 2). `9` fits nowhere, so it is skipped. 4 requests were given a block. |
| `alloc_rite([4, 4, 4], [4, 4, 4, 4])` | `3` | Each `4` uses up one whole block, so the fourth request finds all blocks empty. |
| `alloc_rite([], [1, 2])` | `0` | There are no blocks, so nothing can be given. |
| `alloc_rite([0], [0, 1])` *(new)* | `1` | The block has no free space, but a request for `0` still fits and takes nothing. The request for `1` does not fit. |

Left out on purpose: a sample where best-fit and first-fit disagree. That is exactly what the best-fit ghost shows after a failed submit.

Hint 2 today says a request of 0 "always finds a home". With no blocks that is false. Proposed: "A request of `0` fits in any block that exists, even one with no free space, and it takes nothing away. With no blocks at all, it is skipped."

Checked: the two samples must not equal any hidden case (`HID-02`). That check runs when the validator exists (T10).

---

## 2. The Bough Order Ward

**Subtitle:** Validate a Binary Search Tree (Array-Encoded)
**Difficulty:** medium (stays; the trap is checking only a node against its parent)
**Concepts:** `trees`, `recursion`, `edge-cases` → `trees`, `recursion` (`edge-cases` is on 178 of 205 packs and tells a learner nothing)
**Change class:** editorial plus metadata. One Constraints line is removed because the reference and a known ghost show it was never the contract. Judging behaviour is unchanged.

```markdown
# The Bough Order Ward

## Task
A binary tree is a set of nodes. Each node holds a number and has at most two children: a left child and a right child. The subtree of a node is that node's children, their children, and so on down.

A binary tree is a valid binary search tree when, for every node, every number in its left subtree is smaller than the node's number, and every number in its right subtree is larger. Return `1` if the tree is a valid binary search tree and `0` if it is not.

The tree is given as three lists of the same length. Node `0` is the root, the top node.

## Input
- `vals` (list of integers): `vals[i]` is the number stored in node `i`. `-999 <= vals[i] <= 999`.
- `left` (list of integers): `left[i]` is the index of node `i`'s left child, or `-1` if node `i` has no left child.
- `right` (list of integers): `right[i]` is the index of node `i`'s right child, or `-1` if node `i` has no right child.

## Output
`1` if the tree is a valid binary search tree, otherwise `0`. An empty tree (all three lists empty) is valid, so it returns `1`.

## Notes
- Only nodes you can reach from node `0` belong to the tree. Other positions in the lists are ignored.
- A child index that is not in `0` to `len(vals) - 1` means "no child".
- Compare each number with every node above it, not only with its parent.
- "Smaller" and "larger" are strict. A valid tree never repeats a number.

## Constraints
- `0 <= len(vals) = len(left) = len(right) <= 40`
- `-999 <= vals[i] <= 999`
- `-1 <= left[i] <= 39` and `-1 <= right[i] <= 39`
- Following child links from node `0` never reaches the same node twice.
```

Checked on 7 Dec: the last Constraints line holds for all 12 hidden cases and all 3 known ghost inputs (none loops or reaches a node twice). One ghost input has a child index outside the list, which confirms that "every index is valid" was never the real contract, so that old line is removed and the Note replaces it.

One Notes line, "Compare each number with every node above it", is written as a rule for how to check, not as a trap example. It repeats what the Task already says (`every number in its left subtree`). It is kept short so it does not hand over the solution.

Samples (explanations are shown on the page; no new samples):

| Call | Returns | Explanation |
|---|---|---|
| `bst_check([5, 3, 7], [1, -1, -1], [2, -1, -1])` | `1` | Root 5 has left child 3 and right child 7. 3 is smaller than 5 and 7 is larger. |
| `bst_check([5, 3, 2], [1, -1, -1], [2, -1, -1])` | `0` | Node 2 is the right child of 5, but 2 is smaller than 5. |
| `bst_check([], [], [])` | `1` | An empty tree is valid. |

Left out on purpose: a deep violation that a parent-only check misses, and a child index outside the list. Both are exactly the traps the known ghosts show after a failed submit. The Notes state both rules in words instead.

---

## 3. The Ebb Road

**Subtitle:** Shortest Path with Negative Edge Weights
**Difficulty:** medium (stays; Bellman-Ford style relaxation plus careful cycle handling)
**Concepts:** `graphs`, `edge-cases`, `recursion` → `graphs`, `shortest-paths` (`recursion` is not how this is solved; `shortest-paths` is a new concept)
**Track:** `matrices` today because the edge list is a matrix. The `graphs` track is added in T45, which moves this pack.
**Change class:** editorial plus metadata. Two rules that the reference follows but the statement never states are now written down. Judging behaviour is unchanged.

```markdown
# The Ebb Road

## Task
A map has numbered points called nodes. An edge is a one-way road from one node to another. Each edge has a weight, which is what it costs to use it. A weight can be negative, which means you gain money when you use that edge.

Find the lowest total cost to travel from node `0` to node `n - 1`. The total cost is the sum of the weights of the edges you use. You may use the same edge more than once.

## Input
- `edges` (list of pairs of integers): `edges[k] = [a, b]` is a one-way edge from node `a` to node `b`. Both `a` and `b` are in `0` to `8`.
- `weights` (list of integers): `weights[k]` is the weight of `edges[k]`. It may be negative. `-100000 <= weights[k] <= 100000`.
- `n` (integer): the number of nodes, numbered `0` to `n - 1`. `0 <= n <= 8`.

## Output
Return one integer:

- the lowest total cost, when you can get from node `0` to node `n - 1` and a lowest cost exists;
- `1000000000000000` (called the unreachable value) when you cannot get from node `0` to node `n - 1`, and also when `n` is `0`;
- `-1000000000000000` (called the endless-gain value) when there is a negative cycle that you can reach from node `0` and that can reach node `n - 1`.

A negative cycle is a loop of edges whose weights add up to less than `0`. Going round it again always lowers the total, so no lowest cost exists.

A real lowest cost is never close to either special value, so they cannot be mistaken for an answer. A lowest cost of exactly `-1` is an ordinary answer.

## Notes
- An edge with an end outside `0` to `n - 1` is ignored.
- If `edges` and `weights` have different lengths, use only the first `min(len(edges), len(weights))` pairs. An edge with no weight, or a weight with no edge, is ignored.
- An edge from a node to itself is allowed. With a negative weight it is a negative cycle.
- A loop whose weights add up to exactly `0` does not change any cost.
- A negative cycle that you cannot reach from node `0`, or that cannot reach node `n - 1`, does not matter.

## Constraints
- `0 <= n <= 8`
- `0 <= len(edges) <= 24` and `0 <= len(weights) <= 24`
- Every edge is a pair `[a, b]` with `0 <= a, b <= 8`.
- `-100000 <= weights[k] <= 100000`
```

Samples:

| Call | Returns | Explanation |
|---|---|---|
| `ebb_toll([[0, 1], [1, 2]], [5, -7], 3)` | `-2` | Go 0 to 1 to 2. The cost is `5 + (-7) = -2`. |
| `ebb_toll([[1, 2]], [3], 3)` | `1000000000000000` | No edge leaves node 0, so node 2 cannot be reached. |
| `ebb_toll([[0, 1], [1, 1], [1, 2]], [5, -4, 3], 3)` | `-1000000000000000` | Node 1 has an edge to itself with weight `-4`. That is a negative cycle on the way to node 2, so the cost can keep falling. |
| `ebb_toll([[0, 1]], [-1], 2)` | `-1` | The only route costs `-1`. That is a real answer, so the road exists. |

No new samples. Today's four already cover a normal cost, no route, a negative cycle and a real `-1`. The zero-total loop rule is in the Notes and in a hidden case.

Checked for JavaScript: the largest value, `10^15`, is below `2^53 - 1` (about `9.007 × 10^15`), and a real cost is at most `7 × 100000`. Safe in both launch languages.

---

## Notes for Brighton

1. **Voice.** The themed words stay only in the three titles (`The Alloc Rite`, `The Bough Order Ward`, `The Ebb Road`). The title is the one themed name per pack. The contract text, the Task included, has none.
2. **Length.** Still longer than today's statements, because each rule is now written down in short sentences.
3. **Examples and ghosts.** Unchanged policy: public examples show the written rules; the traps stay for the hidden tests and the ghosts.
4. **Behaviour.** None of the three changes what the judge accepts.
