module.exports = {
  split_count: (marks) => {
    // Checks every way to choose a group (by position) and keeps the ones with half the total.
    const n = marks.length;
    const total = marks.reduce((a, b) => a + b, 0);
    let count = 0;
    for (let mask = 1; mask < (1 << n) - 1; mask += 1) {
      let chosen = 0;
      for (let i = 0; i < n; i += 1) {
        if ((mask >> i) & 1) chosen += marks[i];
      }
      if (2 * chosen === total) count += 1;
    }
    return Math.floor(count / 2);
  },
};
