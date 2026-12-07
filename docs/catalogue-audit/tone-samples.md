# Tone samples: three statements in format v2 (proposal, nothing applied)

Written 7 Dec 2026 for the checkpoint in `.kiro/specs/catalogue-quality-overhaul/tasks.md` (T21b). No pack file has been changed. Every new example below was traced by hand against the pack's reference. The other 202 packs wait for approval of this voice.

How a pack reads in format v2:

- The title and subtitle come from `meta.toml`. The page shows them once. The statement file keeps its `# Title` line for people who read the raw file, and the page removes it (T04, done).
- `## Task` has two paragraphs. The first is the scenario and may use the theme. The second says the exact job in plain terms.
- `## Input` has one bullet per parameter. `## Output` says exactly what comes back. `## Notes` holds rules that do not fit above and is optional.
- Examples live in `[[samples]]` with an optional `explanation`. The page shows them from there.

Contract text means every section except the scenario paragraph. Themed words stay out of it. (Design D8 `STM-08` will skip the first paragraph of `## Task`.)

---

## 1. The Alloc Rite

**Subtitle:** First-Fit Memory Allocation
**Difficulty:** medium → easy (one nested loop; sizes up to 16)
**Concepts:** `systems`, `greedy`, `edge-cases` → `memory-management`, `simulation`, `arrays` (`memory-management` arrives with the `systems` split)
**Change class:** editorial (wording, two added samples, one hint corrected) plus metadata (difficulty, concepts). Judging behaviour is unchanged.

```markdown
# The Alloc Rite

## Task
The vault keeps its treasures in a row of storage slots, each with a fixed capacity. Petitioners arrive one at a time, each asking for some amount of space.

Each request is given the first slot, counting from the start of the row, that still has at least the requested space. That space is then permanently used up in that slot. A request that fits nowhere is refused and changes nothing. Return how many requests are granted.

## Input
- `blocks` (list of integers): the remaining capacity of each slot, in order. It may be empty. `0 <= blocks[i] <= 60`.
- `reqs` (list of integers): the amount of space each request asks for, in the order the requests arrive. It may be empty. `0 <= reqs[j] <= 60`.

## Output
An integer from `0` to `len(reqs)`: the number of requests that are granted.

## Notes
- Every request starts its search again from the first slot, even when earlier requests were granted in later slots.
- A refused request does not stop later requests. A smaller request that comes after it can still be granted.
- A request for `0` is granted by any slot that exists, including a slot with no space left, and it uses no space. With no slots at all, nothing is granted, not even a request for `0`.

## Constraints
- `0 <= len(blocks) <= 16` and `0 <= len(reqs) <= 16`
- `0 <= blocks[i] <= 60` and `0 <= reqs[j] <= 60`
```

Samples (explanations are shown on the page; three are today's samples, one is new):

| Call | Returns | Explanation |
|---|---|---|
| `alloc_rite([10, 4, 8], [6, 4, 8, 2, 9])` | `4` | `6` and `4` use up the first slot (10 → 4 → 0). `8` fits only the last slot. `2` goes to the second slot (4 → 2). `9` fits nowhere and is refused. |
| `alloc_rite([4, 4, 4], [4, 4, 4, 4])` | `3` | Each `4` fills one slot completely, so the fourth request finds every slot empty. |
| `alloc_rite([], [1, 2])` | `0` | There are no slots. |
| `alloc_rite([0], [0, 1])` *(new)* | `1` | The slot with no space left still grants the request for `0`, and loses nothing. The request for `1` does not fit. This is the zero-request rule from the Notes. |

Left out on purpose: a sample where best-fit and first-fit disagree. That is exactly what the best-fit ghost shows after a failed submit (see the question at the end).

Hint 2 today says a request of 0 "always finds a home". With no slots that is false. Proposed: "A request of `0` fits in any slot that exists, even one with no space left, and it uses up nothing. With no slots at all, it is refused."

Checked: the two new samples must not equal any hidden case (`HID-02`). That check runs when the validator exists (T10).

---

## 2. The Bough Order Ward

**Subtitle:** Validate a Binary Search Tree (Array-Encoded)
**Difficulty:** medium (stays; the trap is checking only a node against its parent)
**Concepts:** `trees`, `recursion`, `edge-cases` → `trees`, `recursion` (`edge-cases` is on 178 of 205 packs and tells a learner nothing)
**Change class:** editorial plus metadata. One Constraints line is removed because the reference and a known ghost show it was never the contract. Judging behaviour is unchanged.

```markdown
# The Bough Order Ward

## Task
A ward holds only while the numbers carved into its branching tree stay in order.

The numbers are stored as a binary tree in three parallel lists. The tree is a valid binary search tree when, for every node, every value in its left subtree is smaller than the node's value and every value in its right subtree is larger. Return `1` if the stored tree is valid and `0` otherwise.

## Input
- `vals` (list of integers): `vals[i]` is the value stored in node `i`. `-999 <= vals[i] <= 999`.
- `left` (list of integers): `left[i]` is the index of node `i`'s left child, or `-1` if node `i` has no left child.
- `right` (list of integers): `right[i]` is the index of node `i`'s right child, or `-1` if node `i` has no right child.

All three lists have the same length. Node `0` is the root.

## Output
`1` if the tree is a valid binary search tree, otherwise `0`. An empty tree (empty lists) is valid and returns `1`.

## Notes
- Only nodes reachable from the root belong to the tree. Other positions in the lists are ignored.
- A child index outside `0` to `len(vals) - 1` counts as no child.
- "Subtree" means every descendant, not only the direct children. A value must fit between the values of all its ancestors that bound it, not just its parent's.
- Values must be strictly smaller or larger. A valid tree therefore never repeats a value.

## Constraints
- `0 <= len(vals) = len(left) = len(right) <= 40`
- `-999 <= vals[i] <= 999`
- `-1 <= left[i] <= 39` and `-1 <= right[i] <= 39`
- Following child links from node `0` never returns to a node already visited.
```

Checked on 7 Dec: the last Constraints line holds for all 12 hidden cases and all 3 known ghost inputs (none loops or reaches a node twice). One ghost input has a child index outside the list, which confirms that "every index is valid" was never the real contract, so that old line is removed and the Note replaces it.

Samples (explanations are shown on the page; no new samples):

| Call | Returns | Explanation |
|---|---|---|
| `bst_check([5, 3, 7], [1, -1, -1], [2, -1, -1])` | `1` | Root 5 has left child 3 and right child 7. |
| `bst_check([5, 3, 2], [1, -1, -1], [2, -1, -1])` | `0` | Node 2 is the right child of 5, but 2 is smaller than 5. |
| `bst_check([], [], [])` | `1` | An empty tree is valid. |

Left out on purpose: a deep violation that a parent-only check misses, and a child index outside the list. Both are exactly the traps the known ghosts show after a failed submit. The Notes state both rules in words instead.

Hints today read well. Hint 2 already warns about the parent-only check, which is the misconception the old Task text invited, so the new Task now says "every value in its left subtree".

---

## 3. The Ebb Road

**Subtitle:** Shortest Path with Negative Edge Weights
**Difficulty:** medium (stays; Bellman-Ford style relaxation plus careful cycle handling)
**Concepts:** `graphs`, `edge-cases`, `recursion` → `graphs`, `shortest-paths` (`recursion` is not how this is solved; `shortest-paths` is a new concept)
**Track:** `matrices` today because the edge list is a matrix. There is no graph track. Flagged for your decision, not changed.
**Change class:** editorial plus metadata. Two rules that the reference follows but the statement never states are now written down. Judging behaviour is unchanged.

```markdown
# The Ebb Road

## Task
The ebb road links the harbour towns, and on some stretches the tide pays the traveller instead of charging a toll.

The roads form a network of numbered nodes joined by one-way edges. Each edge has a weight, which is the toll for using it. A negative weight means the traveller is paid. Find the cheapest total toll for a journey from node `0` to node `n - 1`. A journey may use an edge more than once.

## Input
- `edges` (list of pairs of integers): `edges[k] = [a, b]` is a one-way edge from node `a` to node `b`. Both ends are in `0` to `8`.
- `weights` (list of integers): `weights[k]` is the toll for `edges[k]`. It may be negative. `-100000 <= weights[k] <= 100000`.
- `n` (integer): the number of nodes, numbered `0` to `n - 1`. `0 <= n <= 8`.

## Output
One integer:

- the cheapest total toll, when `n - 1` can be reached from `0` and a cheapest journey exists;
- `1000000000000000` (the no-road value) when `n - 1` cannot be reached from `0`, and also when `n` is `0`;
- `-1000000000000000` (the endless-pay value) when a cycle with a negative total weight can be reached from `0` and can itself reach `n - 1`. Going round it again always lowers the toll, so there is no cheapest journey.

A real cheapest toll is never close to either special value, so they cannot be mistaken for an answer. A cheapest toll of exactly `-1` is an ordinary answer.

## Notes
- An edge with an end outside `0` to `n - 1` is ignored.
- If `edges` and `weights` differ in length, only the first `min(len(edges), len(weights))` pairs are used. An edge with no weight, or a weight with no edge, is ignored.
- An edge from a node to itself is allowed. With a negative weight it is a negative cycle.
- A cycle whose weights add up to exactly `0` does not change any toll.
- A negative cycle that cannot be reached from `0`, or that cannot reach `n - 1`, does not matter.

## Constraints
- `0 <= n <= 8`
- `0 <= len(edges) <= 24` and `0 <= len(weights) <= 24`
- Every edge is a pair `[a, b]` with `0 <= a, b <= 8`.
- `-100000 <= weights[k] <= 100000`
```

Samples:

| Call | Returns | Explanation |
|---|---|---|
| `ebb_toll([[0, 1], [1, 2]], [5, -7], 3)` | `-2` | `5 + (-7)`. |
| `ebb_toll([[1, 2]], [3], 3)` | `1000000000000000` | No edge leaves node 0. |
| `ebb_toll([[0, 1], [1, 1], [1, 2]], [5, -4, 3], 3)` | `-1000000000000000` | Node 1 loops to itself for `-4`, and it is on the way to node 2. The toll can fall for ever. |
| `ebb_toll([[0, 1]], [-1], 2)` | `-1` | The cheapest toll is a real `-1`, so the road exists. |

No new samples. Today's four already cover a normal toll, no road, an endless-pay ring and a real `-1`. The zero-total ring rule is in the Notes and in a hidden case.

Checked for JavaScript: the largest value, `10^15`, is below `2^53 - 1` (about `9.007 × 10^15`), and a real toll is at most `7 × 100000`. Safe in both launch languages.

---

## What I need from you

1. **Voice.** Is this the right amount of theme? The scenario paragraph keeps the flavour and the contract is plain.
2. **Length.** These are longer than today's statements (alloc-rite roughly doubles). I think that is right, because every rule a learner needs is now written down. Say so if you want them shorter.
3. **Subtitles.** Plain task names. They also appear in search. They do not name the solving method.
4. **Examples and ghosts.** The brief asks for an example that shows a common misconception. But a known ghost shows that same misconception after a failed submit, and a public example would pre-empt it. Three of my first drafts did exactly that (best-fit versus first-fit, a deep violation, an out-of-range child), so I removed them. Note that `ebb-road` already has a public sample for its `-1` trap. Policy I propose: public examples show the written rules; the traps stay for the hidden tests and the ghosts. Say if you want the opposite.
5. **Metadata.** `alloc-rite` easy, `bst-ward` and `ebb-road` medium. `ebb-road`'s track is a separate question.
6. **Behaviour.** None of the three changes what the judge accepts. Only wording, hints and metadata change, which fits your rule that a new version cleans up language.
