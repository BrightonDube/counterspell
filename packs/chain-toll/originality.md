## Idea
Counting the cheapest routes between two towns. The search keeps both the cheapest total toll and the number of routes that reach it.

## Why it is original
The wording, the tie rule and the two-roads-between-the-same-towns rule were written for this pack. Counting cheapest paths is a well-known graph task, so the originality is in the wording and the input form.

## Patterns used
Cheapest-cost search (Dijkstra) with a route count for each town.

## Checklist answers
The wording is my own (AU-1). The function uses a `list[list[int]]`, a `list[int]` and an `int`, and returns `int` (AU-2). Constraints match the schema (AU-3). The examples stay one line each (AU-4). Hidden cases cover ties, an unreachable last town, two roads between the same towns, a single town and large tolls (AU-5, AU-6). Four ghosts carry hand-traced values (AU-7). Four hint rungs follow the ladder (AU-8, AU-9). The complexity note states O((n + r) log n) (AU-10). Reviewer items were read and met (AU-11).

## Third-party text avoided
No third-party problem statement was opened or quoted while drafting.
