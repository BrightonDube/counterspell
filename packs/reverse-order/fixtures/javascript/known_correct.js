module.exports = {
  reverse_order: (marks, nxt) => {
    const out = [];
    let i = nxt.length ? 0 : -1;
    for (let step = 0; step <= nxt.length; step += 1) {
      if (!(i >= 0 && i < nxt.length)) { break; }
      if (i < marks.length) { out.push(marks[i]); }
      i = nxt[i];
    }
    return out.reverse();
  },
};
