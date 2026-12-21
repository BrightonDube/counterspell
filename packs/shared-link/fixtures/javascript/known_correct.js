module.exports = {
  shared_link: (nxt, ha, hb) => {
    const inNxt = (k) => k >= 0 && k < nxt.length;
    const seen = new Set();
    let i = ha;
    while (inNxt(i) && !seen.has(i)) { seen.add(i); i = nxt[i]; }
    const walked = new Set();
    let j = hb;
    while (inNxt(j) && !seen.has(j) && !walked.has(j)) { walked.add(j); j = nxt[j]; }
    return seen.has(j) ? j : -1;
  },
};
