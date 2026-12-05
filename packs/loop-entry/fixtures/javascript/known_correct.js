module.exports = {
  loop_entry: (nxt) => {
    const seen = new Set();
    let i = nxt.length ? 0 : -1;
    while (i >= 0 && i < nxt.length && !seen.has(i)) { seen.add(i); i = nxt[i]; }
    return i;
  },
};
