module.exports = {
  tail_mark: (marks, nxt) => {
    let i = nxt.length ? 0 : -1, last = -1;
    for (let step = 0; step <= nxt.length; step += 1) {
      if (!(i >= 0 && i < nxt.length)) { break; }
      last = i;
      i = nxt[i];
    }
    return last >= 0 && last < marks.length ? marks[last] : -1;
  },
};
