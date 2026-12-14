// Test-only known-correct Java fixture for merge-glow.
public class Solution {
    private static boolean live(long k, long[] marks, long[] nxt) {
        return k >= 0 && k < nxt.length && k < marks.length;
    }

    public static long[] merge_glow(long[] am, long[] an, long[] bm, long[] bn) {
        java.util.List<Long> out = new java.util.ArrayList<>();
        long i = an.length > 0 ? 0 : -1, j = bn.length > 0 ? 0 : -1;
        long left = (long) am.length + bm.length + 1;
        while (live(i, am, an) && live(j, bm, bn) && left > 0) {
            left -= 1;
            if (am[(int) i] <= bm[(int) j]) { out.add(am[(int) i]); i = an[(int) i]; }
            else { out.add(bm[(int) j]); j = bn[(int) j]; }
        }
        while (live(i, am, an) && left > 0) { left -= 1; out.add(am[(int) i]); i = an[(int) i]; }
        while (live(j, bm, bn) && left > 0) { left -= 1; out.add(bm[(int) j]); j = bn[(int) j]; }
        return out.stream().mapToLong(Long::longValue).toArray();
    }
}
