module.exports = {
  reorder_embers: (marks, nxt) => {
    const order = [];
    let i = nxt.length ? 0 : -1;
    for (let step = 0; step <= nxt.length; step += 1) {
      if (!(i >= 0 && i < nxt.length)) { break; }
      if (i < marks.length) { order.push(marks[i]); }
      i = nxt[i];
    }
    const half = Math.ceil(order.length / 2);
    const front = order.slice(0, half), back = order.slice(half).reverse();
    const out = [];
    for (let k = 0; k < front.length; k += 1) {
      out.push(front[k]);
      if (k < back.length) { out.push(back[k]); }
    }
    return out;
  },
};
