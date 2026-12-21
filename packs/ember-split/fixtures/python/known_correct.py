def split_count(marks):
    # Checks every way to choose a group (by position) and keeps the ones with half the total.
    n = len(marks)
    total = sum(marks)
    count = 0
    for mask in range(1, (1 << n) - 1):
        chosen = sum(marks[i] for i in range(n) if mask >> i & 1)
        if 2 * chosen == total:
            count += 1
    return count // 2
