# Shape declarations: how an input is encoded and kept valid

Some problems pass a structure as plain lists. A binary tree is three lists. A linked list is one list of next-cell numbers. A graph is a node count and a list of edges. A list of numbers drawn at random is rarely a valid tree or a valid linked list. The shape generator fixes this. A pack that opts in gets only valid inputs for its hidden tests, ghost hunt, shrinking and benchmark.

All values below are invented. A real seed or hidden value never goes in a public file.

## When to opt in

- Opt in only when a task names the pack. Do not add a shape to any other pack.
- A pack that does not opt in keeps the old generator exactly. Same inputs, same order, same seed.
- Opting in is a content change. It needs a new `pack_version`, a new seed, the old hidden values retired and a `[[rotated]]` record for the new version. Never turn a shape on or change it at an existing `pack_version`.
- The statement of a shaped pack says the input is always valid. See the sentences below.

## Where it goes

The declaration is a `[shape]` table in the private `generator.toml`, next to `seed` and `hidden_count`. A pack can have one `[shape]` table. Parameters are counted from `0`, in the same order as `[[params]]`. The schema still sets every length and every value range. The shape adds structure only. It cannot allow a value the schema forbids.

```toml
seed = 1              # invented; a real seed is chosen by the operator and never printed
hidden_count = 12

[shape]
kind = "rotated_sorted"
list = 0
```

## The shapes

Each block shows the table, then the plain sentence the statement can use.

Binary tree:

```toml
[shape]
kind = "binary_tree"
vals = 0
left = 1
right = 2
min_nodes = 0          # optional; default is the schema's min_len
node_params = [3, 4]   # optional; integer parameters that are always a node index of the tree
```

Statement: "The three lists always describe one binary tree. Node `0` is the root."

Rooted tree as a parent list:

```toml
[shape]
kind = "rooted_tree"
parent = 0             # parent[0] = -1; every other parent chain reaches 0
```

Statement: "`parent[i]` is the parent of node `i`. Node `0` is the root and has parent `-1`. Every node leads back to node `0`."

Simple undirected graph and DAG:

```toml
[shape]
kind = "simple_graph"  # or "dag"
n = 2                  # the node-count parameter
edges = 0              # a two-column matrix parameter
connected = false      # optional; true asks for one connected graph when n >= 1
```

Statement: "There is no edge from a node to itself and no repeated edge." For a DAG add: "You can never return to a node by following edges."

Edge list with positive costs:

```toml
[shape]
kind = "weighted_edges"
n = 2
edges = 0
costs = 1              # same length as edges; every cost >= 1 (and inside the schema range)
self_loops = false
parallel = true        # repeated edges allowed, each with its own cost
```

Statement: "Every cost is at least `1`." Say plainly whether two edges may join the same pair of nodes.

Rotated sorted list of distinct numbers:

```toml
[shape]
kind = "rotated_sorted"
list = 0
target = 1             # optional; an integer parameter drawn half from the list, half absent
```

Statement: "The numbers are all different. The list was sorted from small to large, then cut at one place and the two parts swapped."

Interval list:

```toml
[shape]
kind = "intervals"
rows = 0               # each row [start, end] with start <= end
```

Statement: "Each row is `[start, end]`, and `start` is never more than `end`."

Linked list:

```toml
[shape]
kind = "linked_list"
next = 1
values = 0             # optional; a list of the same length
head = 0               # a fixed index, or a parameter number with head_param
end = "terminates"     # "terminates", "one_cycle" or "either"
stray_cells = false    # false: every cell is on the walk (or the second walk)
second_head_param = 2  # optional; two walks that may join and share a tail
```

Statement: "`next[i]` is the cell after cell `i`, or `-1` if there is none. Start at cell `0`." Then say how the walk ends: "The walk always reaches `-1`", "The walk always comes back to a cell it already visited", or both are possible.

Mountain list:

```toml
[shape]
kind = "mountain"
list = 0
top_at_ends = true     # true lets the top be the first or last position (one side empty)
```

Statement: "The numbers go up to one top, then go down."

Ordered rows:

```toml
[shape]
kind = "ordered_rows"
rows = 0
key_column = 0         # this column never decreases from one row to the next
```

Statement: "The rows are in order. The number in the first column never goes down from one row to the next."

Count limited by a list's length:

```toml
[shape]
kind = "count_within"
list = 0
count = 1              # 1 <= count <= len(list)
```

Statement: "`count` is at least `1` and at most the length of the list."

Segmented list:

```toml
[shape]
kind = "segments"
lengths = 1            # each length inside that parameter's schema range
flat = 0               # len(flat) == sum(lengths), and still inside flat's max_len
```

Statement: "The lengths add up to the length of the flat list."

## The rules that check it

| Code | What it checks |
|---|---|
| `SHP-01` | The `[shape]` table parses, the kind exists, and every parameter number exists and has the right type. |
| `SHP-02` | The shape fits the schema's ranges (for example child indexes can reach the last node). |
| `SHP-03` | Every public sample follows the shape. |
| `SHP-04` | Every curated hidden case follows the shape. The message gives the index only. |
| `SHP-05` | Every known-ghost input follows the shape. |
| `SHP-06` | `retired-values.toml` has a `[[rotated]]` record for this slug and `pack_version`. |

`GEN-02` still checks that the first 200 generated inputs are valid and different.

The rules need the private files. Public-only validation (`--public`) skips all six and lists `shape` as skipped. `SHP-06` also needs the private repository root. When the validator has no private root, it skips `SHP-06` and lists `shape-rotation` as skipped. Skipped is not passed.
