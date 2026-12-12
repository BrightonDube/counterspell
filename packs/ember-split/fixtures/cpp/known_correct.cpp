// Test-only known-correct C++ fixture for ember-split.
long long split_count(std::vector<long long> marks) {
    size_t n = marks.size();
    long long total = 0;
    for (long long m : marks) {
        total += m;
    }
    long long count = 0;
    for (long long mask = 1; mask < (1LL << n) - 1; mask++) {
        long long chosen = 0;
        for (size_t i = 0; i < n; i++) {
            if ((mask >> i) & 1LL) {
                chosen += marks[i];
            }
        }
        if (2 * chosen == total) {
            count++;
        }
    }
    return count / 2;
}

JSONValue counterspell_call(const std::vector<JSONValue>& args) {
    return to_json(split_count(from_json<std::vector<long long>>(args[0])));
}
