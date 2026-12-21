public class Solution {
    public static long nook_ways(long[][] grid) {
        int h = grid.length, w = grid[0].length;
        if (grid[0][0] == 0 || grid[h - 1][w - 1] == 0) return 0;
        long[] unused = new long[w];
        long[] used = new long[w];
        for (int y = 0; y < h; ++y) {
            long lu = 0, lv = 0;
            for (int x = 0; x < w; ++x) {
                long u = unused[x] + lu, v = used[x] + lv;
                if (y == 0 && x == 0) {
                    unused[x] = 1;
                } else if (grid[y][x] == 1) {
                    unused[x] = u;
                    used[x] = v;
                } else {
                    unused[x] = 0;
                    used[x] = u;
                }
                lu = unused[x];
                lv = used[x];
            }
        }
        return unused[w - 1] + used[w - 1];
    }
}
