def loop_entry(nxt):
    seen = set()
    i = 0 if nxt else -1
    while 0 <= i < len(nxt) and i not in seen:
        seen.add(i)
        i = nxt[i]
    return -1 if i == -1 else i
