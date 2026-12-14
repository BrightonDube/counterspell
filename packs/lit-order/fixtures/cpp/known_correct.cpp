// Test-only known-correct C++ fixture for lit-order.
std::vector<long long> lit_order(std::vector<long long> marks, std::vector<long long> nxt) {
    std::vector<long long> out;
    long long n = (long long) nxt.size(), m = (long long) marks.size();
    long long i = n ? 0 : -1;
    for (long long step = 0; step <= n; step += 1) {
        if (!(i >= 0 && i < n)) { break; }
        if (i < m) { out.push_back(marks[(size_t) i]); }
        i = nxt[(size_t) i];
    }
    return out;
}

JSONValue counterspell_call(const std::vector<JSONValue>& args) {
    return to_json(lit_order(
        from_json<std::vector<long long>>(args[0]),
        from_json<std::vector<long long>>(args[1])));
}
