/**
 * Pure JS Neuroevolution Engine
 * Runs entirely in browser – no Python / server needed
 */
window.Engine = class NeuroEvoEngine {
  constructor(opts = {}) {
    this.popSize = opts.popSize || 80;
    this.hidden = opts.hidden || [12, 12];
    this.episodes = opts.episodes || 2;
    this.maxSteps = opts.maxSteps || 2500;
    this.elite = opts.elite || 4;
    this.onUpdate = opts.onUpdate || (() => {});
    this.running = false;
    this.gen = 0;
    this.history = [];
    this.bestEver = null;
    this.pop = null;
    this.sizes = null;
    this.actionSpace = null;
    this.gameAPI = null;
    this.evolver = null;
  }

  async attachGame(iframe) {
    return new Promise((resolve, reject) => {
      iframe.onload = () => {
        try {
          const api = iframe.contentWindow.GameAPI;
          if (!api) return reject(new Error('window.GameAPI not found'));
          for (const m of ['reset', 'step', 'getObservation', 'getFitness', 'isDone', 'getActionSpace']) {
            if (typeof api[m] !== 'function') return reject(new Error('GameAPI.' + m + ' missing'));
          }
          this.gameAPI = api;
          resolve(api);
        } catch (e) { reject(e); }
      };
    });
  }

  loadGame(iframe, gameName) {
    iframe.src = `games/${gameName}/index.html?t=${Date.now()}`;
    return this.attachGame(iframe);
  }

  _initPopulation() {
    const obs = this.gameAPI.getObservation();
    this.actionSpace = this.gameAPI.getActionSpace();
    const out = this.actionSpace.type === 'discrete' ? this.actionSpace.n : (this.actionSpace.shape?.[0] || 1);
    this.sizes = NN.layerSizes(obs.length, this.hidden, out);
    const n = NN.nParams(this.sizes);
    this.evolver = new GA({
      nParams: n,
      popSize: this.popSize,
      elite: this.elite,
      mutRate: 0.12,
      mutSigma: 0.35
    });
    this.pop = [];
    for (let i = 0; i < this.popSize; i++) {
      this.pop.push(NN.initGenome(this.sizes));
    }
    this.gen = 0;
    this.history = [];
    this.bestEver = null;
  }

  _evaluateOne(genome, seeds) {
    let total = 0;
    for (const seed of seeds) {
      if (this.gameAPI.seed) this.gameAPI.seed(seed);
      this.gameAPI.reset();
      const policy = (obs) => NN.toAction(NN.forward(this.sizes, genome, obs), this.actionSpace);
      let steps = 0;
      while (!this.gameAPI.isDone() && steps < this.maxSteps) {
        this.gameAPI.step(policy(this.gameAPI.getObservation()));
        steps++;
      }
      total += this.gameAPI.getFitness();
    }
    return total / seeds.length;
  }

  async _runGeneration() {
    const seeds = [];
    for (let i = 0; i < this.episodes; i++) seeds.push((Math.random() * 1e9) | 0);

    const fitness = new Array(this.popSize);
    for (let i = 0; i < this.popSize; i++) {
      if (!this.running) return false;
      fitness[i] = this._evaluateOne(this.pop[i], seeds);
      if (i % 4 === 0) await new Promise(r => setTimeout(r, 0));
    }

    let bestIdx = 0;
    for (let i = 1; i < fitness.length; i++) if (fitness[i] > fitness[bestIdx]) bestIdx = i;
    const bestFit = fitness[bestIdx];
    const avg = fitness.reduce((a, b) => a + b, 0) / fitness.length;

    this.history.push({ gen: this.gen, best: bestFit, avg });
    if (!this.bestEver || bestFit > this.bestEver.fitness) {
      this.bestEver = {
        fitness: bestFit,
        genome: Array.from(this.pop[bestIdx]),
        sizes: this.sizes,
        action: this.actionSpace,
        gen: this.gen
      };
    }

    this.onUpdate({
      gen: this.gen,
      best: bestFit,
      avg,
      bestEver: this.bestEver,
      history: this.history
    });

    this.pop = this.evolver.evolve(this.pop, fitness);
    this.gen++;
    return true;
  }

  async start() {
    if (this.running) return;
    if (!this.gameAPI) throw new Error('No game loaded');
    this._initPopulation();
    this.running = true;
    while (this.running) {
      const ok = await this._runGeneration();
      if (!ok) break;
      await new Promise(r => setTimeout(r, 10));
    }
  }

  stop() {
    this.running = false;
  }

  async watchBest(iframe) {
    if (!this.bestEver) return;
    await this.loadGame(iframe, this.currentGame);
    const g = this.gameAPI;
    const genome = Float64Array.from(this.bestEver.genome);
    const sizes = this.bestEver.sizes;
    const space = this.bestEver.action;
    g.reset();
    const loop = () => {
      if (g.isDone()) return;
      const act = NN.toAction(NN.forward(sizes, genome, g.getObservation()), space);
      g.step(act);
      if (g.render) g.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
};
