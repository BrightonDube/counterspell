// Test-only known-correct Java fixture for lock-order.
public class Solution {
    public static long lock_order(long[] wards, long[] lens) {
        java.util.Set<String> seen = new java.util.HashSet<>();
        int at = 0;
        for (long count : lens) {
            // Clip the slice to the array like a Python slice: lens can sum past wards.length.
            int from = Math.min(at, wards.length), to = Math.min(at + (int) count, wards.length);
            long[] row = java.util.Arrays.copyOfRange(wards, from, to);
            at += (int) count;
            for (int i = 0; i < row.length; i++) {
                for (int j = i + 1; j < row.length; j++) {
                    long a = row[i], b = row[j];
                    if (a != b && seen.contains(b + ":" + a)) return 0;
                    seen.add(a + ":" + b);
                }
            }
        }
        return 1;
    }
}
