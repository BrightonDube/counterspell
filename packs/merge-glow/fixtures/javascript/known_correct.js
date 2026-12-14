module.exports = {
  merge_glow: (am, an, bm, bn) => {
    const live = (k, marks, nxt) => k >= 0 && k < nxt.length && k < marks.length;
    const out = [];
    let i = an.length ? 0 : -1, j = bn.length ? 0 : -1;
    let left = am.length + bm.length + 1;
    while (live(i, am, an) && live(j, bm, bn) && left > 0) {
      left -= 1;
      if (am[i] <= bm[j]) { out.push(am[i]); i = an[i]; }
      else { out.push(bm[j]); j = bn[j]; }
    }
    while (live(i, am, an) && left > 0) { left -= 1; out.push(am[i]); i = an[i]; }
    while (live(j, bm, bn) && left > 0) { left -= 1; out.push(bm[j]); j = bn[j]; }
    return out;
  },
};
