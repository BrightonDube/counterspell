# The Cover Pick

## Task
There are `n` towers, numbered `0` to `n - 1`, and all of them start dark. You are given a list of lamps. Lamp `i` is the number `masks[i]`, read in binary: bit `t` is `1` when that lamp lights tower `t`. Repeat this step: turn on the lamp that lights the most towers that are still dark. If several lamps tie, take the one that comes first in the list. Stop when every tower is lit or when no lamp lights a new tower. Write `cover_pick(n, masks)` and return how many lamps you turned on.

## Input
- `n` (integer): the number of towers. `0 <= n <= 20`.
- `masks` (list of integers): the lamps. It may be empty. At most `24` items. Each is from `0` to `1048575`.

## Output
An integer: the number of lamps turned on.

## Notes
- Bits for towers that do not exist (position `n` or higher) are ignored.
- Only towers that are still dark count when choosing a lamp.
- A lamp that lights no new tower is never turned on.
- If `n` is `0`, there are no towers to light, so no lamp is turned on.

## Examples
- `cover_pick(3, [3, 6, 1])` returns `2`. The lamps `3` (towers `0` and `1`) and `6` (towers `1` and `2`) each light two dark towers. They tie, so the first one, `3`, is turned on. Now only tower `2` is dark, and lamp `6` lights it.
- `cover_pick(4, [15])` returns `1`. The single lamp lights all four towers.
- `cover_pick(3, [0, 0])` returns `0`. Neither lamp lights any tower.

## Constraints
- `0 <= n <= 20`, `0 <= len(masks) <= 24`, `0 <= masks[i] <= 2^20 - 1`
