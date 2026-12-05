module.exports = {
  nth_tail: (marks, nxt, n) => {
    if (!nxt.length || !marks.length) { return -1; }
    const inNxt = (k) => k >= 0 && k < nxt.length;
    let lead = 0, trail = 0;
    const seen = new Set();
    for (let k = 0; k < n; k += 1) {
      if (!inNxt(lead) || seen.has(lead)) { return -1; }
      seen.add(lead);
      lead = nxt[lead];
    }
    if (!inNxt(lead)) { return -1; }
    let left = nxt.length + 1;
    while (inNxt(lead) && nxt[lead] !== -1 && left > 0) {
      left -= 1;
      lead = nxt[lead];
      const step = inNxt(trail) ? nxt[trail] : -1;
      if (!(step >= 0 && step < marks.length)) { break; }
      trail = step;
    }
    return trail >= 0 && trail < marks.length ? marks[trail] : -1;
  },
};
