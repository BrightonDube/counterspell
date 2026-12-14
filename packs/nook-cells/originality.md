## Idea
Count routes through a grid when a route can spend one allowance to enter a blocked cell.

## Why it is original
This is a follow-up to the ordinary obstacle-grid exercise, not a second name for it. Two routes reaching the same cell may have different options left. This version uses its own examples to show why the route count needs two states.

## Patterns used
A table indexed by cell and whether the allowance was used. The grid bounds and open endpoints make all results exact small integers.

## Checklist answers
The input stays a rectangular binary matrix. The endpoints must be open. The examples show an optional crossing, a route needing too many crossings, and a blocked endpoint. Test-only fixtures cover Python, JavaScript, Java, and C++. The independent check enumerates sequences of moves instead of building a table.

## Third-party text avoided
The current wording and examples were written for this release candidate. Grid path counting is a standard technique.
