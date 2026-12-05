// Test-only known-correct Java fixture for tail-mark.
public class Solution {
    public static long tail_mark(long[] marks, long[] nxt) {
        long i = nxt.length > 0 ? 0 : -1, last = -1;
        for (int step = 0; step <= nxt.length; step += 1) {
            if (!(i >= 0 && i < nxt.length)) { break; }
            last = i;
            i = nxt[(int) i];
        }
        return (last >= 0 && last < marks.length) ? marks[(int) last] : -1;
    }
}
