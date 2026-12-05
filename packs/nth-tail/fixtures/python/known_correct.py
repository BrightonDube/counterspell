def nth_tail(marks, nxt, n):
    if not nxt or not marks:
        return -1
    lead = trail = 0
    seen = set()
    for _ in range(n):
        if not 0 <= lead < len(nxt) or lead in seen:
            return -1
        seen.add(lead)
        lead = nxt[lead]
    if not 0 <= lead < len(nxt):
        return -1
    left = len(nxt) + 1
    while 0 <= lead < len(nxt) and nxt[lead] != -1 and left:
        left -= 1
        lead = nxt[lead]
        step = nxt[trail] if 0 <= trail < len(nxt) else -1
        if not 0 <= step < len(marks):
            break
        trail = step
    return marks[trail] if 0 <= trail < len(marks) else -1
