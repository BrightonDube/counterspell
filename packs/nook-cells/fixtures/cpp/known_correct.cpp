long long nook_ways(std::vector<std::vector<long long>> grid) {
    size_t h = grid.size(), w = grid[0].size();
    if (!grid[0][0] || !grid[h - 1][w - 1]) return 0;
    std::vector<long long> unused(w, 0), used(w, 0);
    for (size_t y = 0; y < h; ++y) {
        long long lu = 0, lv = 0;
        for (size_t x = 0; x < w; ++x) {
            long long u = unused[x] + lu, v = used[x] + lv;
            if (y == 0 && x == 0) {
                unused[x] = 1;
            } else if (grid[y][x]) {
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

JSONValue counterspell_call(const std::vector<JSONValue>& args) {
    return to_json(nook_ways(from_json<std::vector<std::vector<long long>>>(args[0])));
}
