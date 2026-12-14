def shared_link(nxt, ha, hb):
    seen = set()
    i = ha
    while 0 <= i < len(nxt) and i not in seen:
        seen.add(i)
        i = nxt[i]
    walked = set()
    j = hb
    while 0 <= j < len(nxt) and j not in seen and j not in walked:
        walked.add(j)
        j = nxt[j]
    return j if j in seen else -1
