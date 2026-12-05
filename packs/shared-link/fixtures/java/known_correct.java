// Test-only known-correct Java fixture for shared-link.
public class Solution {
    public static long shared_link(long[] nxt, long ha, long hb) {
        java.util.Set<Long> seen = new java.util.HashSet<>();
        long i = ha;
        while (i >= 0 && i < nxt.length && !seen.contains(i)) { seen.add(i); i = nxt[(int) i]; }
        java.util.Set<Long> walked = new java.util.HashSet<>();
        long j = hb;
        while (j >= 0 && j < nxt.length && !seen.contains(j) && !walked.contains(j)) { walked.add(j); j = nxt[(int) j]; }
        return seen.contains(j) ? j : -1;
    }
}
