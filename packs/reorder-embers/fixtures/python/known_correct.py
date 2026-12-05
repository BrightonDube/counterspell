def reorder_embers(marks, nxt):
    order = []
    i = 0 if nxt else -1
    for _ in range(len(nxt) + 1):
        if not 0 <= i < len(nxt):
            break
        if i < len(marks):
            order.append(marks[i])
        i = nxt[i]
    half = (len(order) + 1) // 2
    front, back = order[:half], order[half:][::-1]
    out = []
    for k in range(len(front)):
        out.append(front[k])
        if k < len(back):
            out.append(back[k])
    return out
