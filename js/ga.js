/**
 * Genetic Algorithm with elitism, tournament, crossover, mutation, immigrants
 * + adaptive mutation sigma
 */
window.GA = class Evolver {
  constructor({ nParams, popSize = 80, elite = 4, tournament = 3,
                crossoverRate = 0.7, mutRate = 0.12, mutSigma = 0.35,
                immigrants = 0.08, seed = null }) {
    this.n = nParams;
    this.popSize = popSize;
    this.elite = Math.min(elite, popSize);
    this.k = Math.max(1, tournament);
    this.cr = crossoverRate;
    this.mutRate = mutRate;
    this.sigma = mutSigma;
    this.sigmaMin = 0.03;
    this.sigmaMax = 1.2;
    this.immigrants = immigrants;
    this.bestSeen = -Infinity;
    this.stagnation = 0;
    this.rng = this._mulberry(seed || (Date.now() % 1e9));
  }

  _mulberry(a) {
    return () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  _rand() { return this.rng(); }
  _randn() {
    const u = 1 - this._rand(), v = this._rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  _crossover(a, b) {
    if (this._rand() < 0.5) {
      const child = new Float64Array(this.n);
      for (let i = 0; i < this.n; i++) child[i] = this._rand() < 0.5 ? a[i] : b[i];
      return child;
    }
    const alpha = this._rand();
    const child = new Float64Array(this.n);
    for (let i = 0; i < this.n; i++) child[i] = alpha * a[i] + (1 - alpha) * b[i];
    return child;
  }

  _mutate(g) {
    const out = new Float64Array(g);
    for (let i = 0; i < this.n; i++) {
      if (this._rand() < this.mutRate) out[i] += this._randn() * this.sigma;
    }
    return out;
  }

  _adapt(best) {
    if (best > this.bestSeen) {
      this.bestSeen = best;
      this.stagnation = 0;
      this.sigma = Math.max(this.sigmaMin, this.sigma * 0.96);
    } else {
      this.stagnation++;
      if (this.stagnation >= 6) {
        this.sigma = Math.min(this.sigmaMax, this.sigma * 1.18);
        this.stagnation = 0;
      }
    }
  }

  evolve(pop, fitness) {
    const idx = fitness.map((f, i) => [f, i]).sort((a, b) => b[0] - a[0]);
    const sortedPop = idx.map(([, i]) => pop[i]);
    const sortedFit = idx.map(([f]) => f);

    this._adapt(sortedFit[0]);

    const next = new Array(this.popSize);
    for (let i = 0; i < this.elite; i++) next[i] = new Float64Array(sortedPop[i]);

    const nImm = Math.floor(this.popSize * this.immigrants);
    for (let i = this.elite; i < this.popSize - nImm; i++) {
      let a = 0, b = 0;
      for (let t = 0; t < this.k; t++) {
        const r1 = Math.floor(this._rand() * this.popSize);
        const r2 = Math.floor(this._rand() * this.popSize);
        if (sortedFit[r1] > sortedFit[a]) a = r1;
        if (sortedFit[r2] > sortedFit[b]) b = r2;
      }
      let child = this._rand() < this.cr
        ? this._crossover(sortedPop[a], sortedPop[b])
        : new Float64Array(sortedPop[a]);
      next[i] = this._mutate(child);
    }
    for (let i = this.popSize - nImm; i < this.popSize; i++) {
      next[i] = new Float64Array(this.n);
      for (let j = 0; j < this.n; j++) next[i][j] = (this._rand() * 2 - 1) * 0.5;
    }
    return next;
  }
};
