def merge_glow(amarks, anxt, bmarks, bnxt):
    def live(k, marks, nxt):
        return 0 <= k < len(nxt) and k < len(marks)

    out = []
    i = 0 if anxt else -1
    j = 0 if bnxt else -1
    left = len(amarks) + len(bmarks) + 1
    while live(i, amarks, anxt) and live(j, bmarks, bnxt) and left:
        left -= 1
        if amarks[i] <= bmarks[j]:
            out.append(amarks[i])
            i = anxt[i]
        else:
            out.append(bmarks[j])
            j = bnxt[j]
    while live(i, amarks, anxt) and left:
        left -= 1
        out.append(amarks[i])
        i = anxt[i]
    while live(j, bmarks, bnxt) and left:
        left -= 1
        out.append(bmarks[j])
        j = bnxt[j]
    return out
