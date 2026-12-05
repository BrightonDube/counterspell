// Test-only known-correct Java fixture for loop-flag.
public class Solution {
    public static long loop_flag(long[] nxt) {
        java.util.Set<Long> seen = new java.util.HashSet<>();
        long i = nxt.length > 0 ? 0 : -1;
        while (i >= 0 && i < nxt.length && !seen.contains(i)) { seen.add(i); i = nxt[(int) i]; }
        return i != -1 ? 1 : 0;
    }
}
