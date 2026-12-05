// Test-only known-correct Java fixture for lit-order.
public class Solution {
    public static long[] lit_order(long[] marks, long[] nxt) {
        java.util.List<Long> out = new java.util.ArrayList<>();
        long i = nxt.length > 0 ? 0 : -1;
        for (int step = 0; step <= nxt.length; step += 1) {
            if (!(i >= 0 && i < nxt.length)) { break; }
            if (i < marks.length) { out.add(marks[(int) i]); }
            i = nxt[(int) i];
        }
        return out.stream().mapToLong(Long::longValue).toArray();
    }
}
