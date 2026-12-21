// Test-only known-correct C++ fixture for ring-width.
// Plain vectors only: no map, set or deque, so the compile stays under the 256 MB container limit.
long long widest_ring(std::vector<long long> vals, std::vector<long long> left, std::vector<long long> right) {
    long long n = (long long) vals.size(), best = 0;
    if (n == 0) return 0;
    std::vector<char> seen((size_t) n, 0);
    std::vector<long long> counts((size_t) n + 1, 0);
    std::vector<long long> qi = {0}, qd = {0};
    for (size_t head = 0; head < qi.size(); head += 1) {
        long long i = qi[head], d = qd[head];
        if (i < 0 || i >= n || seen[(size_t) i]) continue;
        seen[(size_t) i] = 1;
        counts[(size_t) d] += 1;
        if (counts[(size_t) d] > best) best = counts[(size_t) d];
        long long lo = i < (long long) left.size() && left[(size_t) i] >= 0 && left[(size_t) i] < n ? left[(size_t) i] : -1;
        long long hi = i < (long long) right.size() && right[(size_t) i] >= 0 && right[(size_t) i] < n ? right[(size_t) i] : -1;
        if (lo != -1) { qi.push_back(lo); qd.push_back(d + 1); }
        if (hi != -1) { qi.push_back(hi); qd.push_back(d + 1); }
    }
    return best;
}

JSONValue counterspell_call(const std::vector<JSONValue>& args) {
    return to_json(widest_ring(from_json<std::vector<long long>>(args[0]), from_json<std::vector<long long>>(args[1]), from_json<std::vector<long long>>(args[2])));
}
