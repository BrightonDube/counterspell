def chain_length(nxt):
    # Walk from index 0, counting links. The walk stops at -1, at an index out of
    # range, or after len(nxt) + 1 steps, so generated inputs that break the
    # "the chain always ends" constraint still terminate.
    i, count, budget = (0, 0, len(nxt) + 1) if nxt else (-1, 0, 0)
    while 0 <= i < len(nxt) and budget:
        budget -= 1
        count += 1
        i = nxt[i]
    return count
