/**
 * Feed-forward Neural Network for Neuroevolution
 * Genome layout matches original: W (row-major) then b for each layer
 * Hidden: tanh, Output: linear
 */
window.NN = {
  layerSizes(obs, hidden, out) {
    return [obs, ...hidden.map(Number), out];
  },

  nParams(sizes) {
    let n = 0;
    for (let i = 0; i < sizes.length - 1; i++) {
      n += sizes[i] * sizes[i + 1] + sizes[i + 1];
    }
    return n;
  },

  initGenome(sizes, rng = Math.random) {
    const g = new Float64Array(this.nParams(sizes));
    let o = 0;
    for (let i = 0; i < sizes.length - 1; i++) {
      const a = sizes[i], b = sizes[i + 1];
      const scale = 1 / Math.sqrt(a);
      for (let k = 0; k < a * b; k++) g[o++] = (rng() * 2 - 1) * scale;
      for (let k = 0; k < b; k++) g[o++] = 0;
    }
    return g;
  },

  forward(sizes, genome, x) {
    let o = 0;
    let inp = Float64Array.from(x);
    for (let li = 0; li < sizes.length - 1; li++) {
      const a = sizes[li], b = sizes[li + 1];
      const out = new Float64Array(b);
      for (let j = 0; j < b; j++) {
        let s = genome[o + a * b + j]; // bias
        for (let i = 0; i < a; i++) s += inp[i] * genome[o + i * b + j];
        out[j] = (li < sizes.length - 2) ? Math.tanh(s) : s;
      }
      o += a * b + b;
      inp = out;
    }
    return inp;
  },

  toAction(out, space) {
    if (space.type === 'discrete') {
      let best = 0;
      for (let i = 1; i < out.length; i++) if (out[i] > out[best]) best = i;
      return best;
    }
    return Array.from(out, v => Math.tanh(v));
  }
};
