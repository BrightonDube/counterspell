// Test-only known-correct JavaScript fixture for bit-isolate.
// Arithmetic only: JavaScript bitwise operators work on 32 bits, and n can have 53.
module.exports = {
  bit_isolate: (n) => {
    if (n === 0) {
      return 0;
    }
    let bit = 1;
    while (n % (2 * bit) === 0) {
      bit *= 2;
    }
    return bit;
  },
};
