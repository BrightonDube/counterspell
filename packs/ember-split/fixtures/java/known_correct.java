// Test-only known-correct Java fixture for ember-split.
public class Solution {
    public static long split_count(long[] marks) {
        int n = marks.length;
        long total = 0;
        for (long m : marks) {
            total += m;
        }
        long count = 0;
        for (long mask = 1; mask < (1L << n) - 1; mask++) {
            long chosen = 0;
            for (int i = 0; i < n; i++) {
                if (((mask >> i) & 1L) != 0) {
                    chosen += marks[i];
                }
            }
            if (2 * chosen == total) {
                count++;
            }
        }
        return count / 2;
    }
}
