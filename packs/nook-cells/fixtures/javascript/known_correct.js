module.exports = {
  nook_ways: (grid) => {
    const rows = grid.length, cols = grid[0].length;
    if (!grid[0][0] || !grid[rows - 1][cols - 1]) return 0;
    const line = Array.from({ length: cols }, () => [0, 0]);
    for (let y = 0; y < rows; y += 1) {
      let [lu, lv] = [0, 0];
      for (let x = 0; x < cols; x += 1) {
        const [tu, tv] = line[x];
        if (y === 0 && x === 0) line[x] = [1, 0];
        else if (grid[y][x]) line[x] = [tu + lu, tv + lv];
        else line[x] = [0, tu + lu];
        [lu, lv] = line[x];
      }
    }
    return line[cols - 1][0] + line[cols - 1][1];
  },
};
