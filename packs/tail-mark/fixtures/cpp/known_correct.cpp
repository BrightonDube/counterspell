// Test-only known-correct C++ fixture for tail-mark.
long long tail_mark(std::vector<long long> marks, std::vector<long long> nxt) {
    long long n = (long long) nxt.size(), m = (long long) marks.size();
    long long i = n ? 0 : -1, last = -1;
    for (long long step = 0; step <= n; step += 1) {
        if (!(i >= 0 && i < n)) { break; }
        last = i;
        i = nxt[(size_t) i];
    }
    return (last >= 0 && last < m) ? marks[(size_t) last] : -1;
}

JSONValue counterspell_call(const std::vector<JSONValue>& args) {
    return to_json(tail_mark(
        from_json<std::vector<long long>>(args[0]),
        from_json<std::vector<long long>>(args[1])));
}
