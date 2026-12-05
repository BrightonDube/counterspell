// Test-only known-correct Java fixture for chain-length.
public class Solution {
    public static long chain_length(long[] nxt) {
        // Stops at -1, at an index out of range, or after nxt.length + 1 steps.
        long i = nxt.length > 0 ? 0 : -1, count = 0, budget = nxt.length > 0 ? nxt.length + 1 : 0;
        while (i >= 0 && i < nxt.length && budget > 0) { budget -= 1; count += 1; i = nxt[(int) i]; }
        return count;
    }
}
