def nook_ways(grid):
    if not grid[0][0] or not grid[-1][-1]:
        return 0
    width = len(grid[0])
    row = [(0, 0)] * width
    for y, line in enumerate(grid):
        left = (0, 0)
        for x, open_cell in enumerate(line):
            if y == 0 and x == 0:
                row[x] = (1, 0)
            else:
                u, v = row[x][0] + left[0], row[x][1] + left[1]
                row[x] = (u, v) if open_cell else (0, u)
            left = row[x]
    return sum(row[-1])
