def reverse_order(marks, nxt):
    out = []
    i = 0 if nxt else -1
    for _ in range(len(nxt) + 1):
        if not 0 <= i < len(nxt):
            break
        if i < len(marks):
            out.append(marks[i])
        i = nxt[i]
    return out[::-1]
