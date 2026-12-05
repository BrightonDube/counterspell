// Test-only known-correct C++ fixture for merge-glow.
static bool live(long long k, const std::vector<long long>& marks, const std::vector<long long>& nxt) {
    return k >= 0 && k < (long long) nxt.size() && k < (long long) marks.size();
}

std::vector<long long> merge_glow(std::vector<long long> am, std::vector<long long> an,
                                  std::vector<long long> bm, std::vector<long long> bn) {
    std::vector<long long> out;
    long long i = an.empty() ? -1 : 0, j = bn.empty() ? -1 : 0;
    long long left = (long long) am.size() + (long long) bm.size() + 1;
    while (live(i, am, an) && live(j, bm, bn) && left > 0) {
        left -= 1;
        if (am[(size_t) i] <= bm[(size_t) j]) { out.push_back(am[(size_t) i]); i = an[(size_t) i]; }
        else { out.push_back(bm[(size_t) j]); j = bn[(size_t) j]; }
    }
    while (live(i, am, an) && left > 0) { left -= 1; out.push_back(am[(size_t) i]); i = an[(size_t) i]; }
    while (live(j, bm, bn) && left > 0) { left -= 1; out.push_back(bm[(size_t) j]); j = bn[(size_t) j]; }
    return out;
}

JSONValue counterspell_call(const std::vector<JSONValue>& args) {
    return to_json(merge_glow(
        from_json<std::vector<long long>>(args[0]),
        from_json<std::vector<long long>>(args[1]),
        from_json<std::vector<long long>>(args[2]),
        from_json<std::vector<long long>>(args[3])));
}
