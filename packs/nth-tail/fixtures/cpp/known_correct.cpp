// Test-only known-correct C++ fixture for nth-tail.
#include <set>
long long nth_tail(std::vector<long long> marks, std::vector<long long> nxt, long long n) {
    if (nxt.empty() || marks.empty()) { return -1; }
    long long len = (long long) nxt.size(), mlen = (long long) marks.size();
    long long lead = 0, trail = 0;
    std::set<long long> seen;
    for (long long k = 0; k < n; k += 1) {
        if (!(lead >= 0 && lead < len) || seen.count(lead)) { return -1; }
        seen.insert(lead);
        lead = nxt[(size_t) lead];
    }
    if (!(lead >= 0 && lead < len)) { return -1; }
    long long left = len + 1;
    while (lead >= 0 && lead < len && nxt[(size_t) lead] != -1 && left > 0) {
        left -= 1;
        lead = nxt[(size_t) lead];
        long long step = (trail >= 0 && trail < len) ? nxt[(size_t) trail] : -1;
        if (!(step >= 0 && step < mlen)) { break; }
        trail = step;
    }
    return (trail >= 0 && trail < mlen) ? marks[(size_t) trail] : -1;
}

JSONValue counterspell_call(const std::vector<JSONValue>& args) {
    return to_json(nth_tail(
        from_json<std::vector<long long>>(args[0]),
        from_json<std::vector<long long>>(args[1]),
        from_json<long long>(args[2])));
}
