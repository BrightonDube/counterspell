// Test-only known-correct C++ fixture for shared-link.
#include <set>
long long shared_link(std::vector<long long> nxt, long long ha, long long hb) {
    long long n = (long long) nxt.size();
    std::set<long long> seen;
    long long i = ha;
    while (i >= 0 && i < n && !seen.count(i)) { seen.insert(i); i = nxt[(size_t) i]; }
    std::set<long long> walked;
    long long j = hb;
    while (j >= 0 && j < n && !seen.count(j) && !walked.count(j)) { walked.insert(j); j = nxt[(size_t) j]; }
    return seen.count(j) ? j : -1;
}

JSONValue counterspell_call(const std::vector<JSONValue>& args) {
    return to_json(shared_link(
        from_json<std::vector<long long>>(args[0]),
        from_json<long long>(args[1]),
        from_json<long long>(args[2])));
}
