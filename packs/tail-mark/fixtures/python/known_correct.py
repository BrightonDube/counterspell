def tail_mark(marks, nxt):
    i, last = (0, -1) if nxt else (-1, -1)
    for _ in range(len(nxt) + 1):
        if not 0 <= i < len(nxt):
            break
        last = i
        i = nxt[i]
    return marks[last] if 0 <= last < len(marks) else -1
