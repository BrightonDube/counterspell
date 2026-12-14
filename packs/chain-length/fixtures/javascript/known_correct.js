module.exports = {
  chain_length: (nxt) => {
    // Stops at -1, at an index out of range, or after nxt.length + 1 steps.
    let i = nxt.length ? 0 : -1, count = 0, budget = nxt.length ? nxt.length + 1 : 0;
    while (i >= 0 && i < nxt.length && budget) { budget -= 1; count += 1; i = nxt[i]; }
    return count;
  },
};
