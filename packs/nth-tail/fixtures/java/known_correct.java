// Test-only known-correct Java fixture for nth-tail.
public class Solution {
    public static long nth_tail(long[] marks, long[] nxt, long n) {
        if (nxt.length == 0 || marks.length == 0) { return -1; }
        long lead = 0, trail = 0;
        java.util.Set<Long> seen = new java.util.HashSet<>();
        for (long k = 0; k < n; k += 1) {
            if (!(lead >= 0 && lead < nxt.length) || seen.contains(lead)) { return -1; }
            seen.add(lead);
            lead = nxt[(int) lead];
        }
        if (!(lead >= 0 && lead < nxt.length)) { return -1; }
        long left = (long) nxt.length + 1;
        while (lead >= 0 && lead < nxt.length && nxt[(int) lead] != -1 && left > 0) {
            left -= 1;
            lead = nxt[(int) lead];
            long step = (trail >= 0 && trail < nxt.length) ? nxt[(int) trail] : -1;
            if (!(step >= 0 && step < marks.length)) { break; }
            trail = step;
        }
        return (trail >= 0 && trail < marks.length) ? marks[(int) trail] : -1;
    }
}
