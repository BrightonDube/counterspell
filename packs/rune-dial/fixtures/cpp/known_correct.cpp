// Test-only known-correct C++ fixture for rune-dial.
// Keeps the prefix sorted by insertion (inputs are at most 40 long); no heap or functional headers.
std::vector<long long> run_median(std::vector<long long> marks) {
    std::vector<long long> sorted, out;
    for (long long v : marks) {
        size_t at = sorted.size();
        sorted.push_back(v);
        while (at > 0 && sorted[at - 1] > v) { sorted[at] = sorted[at - 1]; at -= 1; }
        sorted[at] = v;
        size_t k = sorted.size();
        if (k % 2 == 0) {
            out.push_back(sorted[k / 2 - 1] + sorted[k / 2]);
        } else {
            out.push_back(2 * sorted[k / 2]);
        }
    }
    return out;
}

JSONValue counterspell_call(const std::vector<JSONValue>& args) {
    return to_json(run_median(from_json<std::vector<long long>>(args[0])));
}
