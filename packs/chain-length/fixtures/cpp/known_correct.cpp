// Test-only known-correct C++ fixture for chain-length.
long long chain_length(std::vector<long long> nxt) {
    // Stops at -1, at an index out of range, or after nxt.size() + 1 steps.
    long long n = (long long) nxt.size();
    long long i = n ? 0 : -1, count = 0, budget = n ? n + 1 : 0;
    while (i >= 0 && i < n && budget > 0) { budget -= 1; count += 1; i = nxt[(size_t) i]; }
    return count;
}

JSONValue counterspell_call(const std::vector<JSONValue>& args) {
    return to_json(chain_length(from_json<std::vector<long long>>(args[0])));
}
