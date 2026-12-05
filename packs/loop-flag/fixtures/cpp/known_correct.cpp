// Test-only known-correct C++ fixture for loop-flag.
#include <set>
long long loop_flag(std::vector<long long> nxt) {
    std::set<long long> seen;
    long long n = (long long) nxt.size();
    long long i = n ? 0 : -1;
    while (i >= 0 && i < n && !seen.count(i)) { seen.insert(i); i = nxt[(size_t) i]; }
    return i != -1 ? 1 : 0;
}

JSONValue counterspell_call(const std::vector<JSONValue>& args) {
    return to_json(loop_flag(from_json<std::vector<long long>>(args[0])));
}
