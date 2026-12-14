// Test-only known-correct Java fixture for reverse-order.
public class Solution {
    public static long[] reverse_order(long[] marks, long[] nxt) {
        java.util.List<Long> out = new java.util.ArrayList<>();
        long i = nxt.length > 0 ? 0 : -1;
        for (int step = 0; step <= nxt.length; step += 1) {
            if (!(i >= 0 && i < nxt.length)) { break; }
            if (i < marks.length) { out.add(marks[(int) i]); }
            i = nxt[(int) i];
        }
        java.util.Collections.reverse(out);
        return out.stream().mapToLong(Long::longValue).toArray();
    }
}
