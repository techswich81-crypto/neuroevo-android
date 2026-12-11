(() => {
  const $ = id => document.getElementById(id);
  const engine = new Engine({
    onUpdate: (s) => {
      $('gen').textContent = s.gen;
      $('best').textContent = s.best.toFixed(1);
      $('avg').textContent = s.avg.toFixed(1);
      if (s.bestEver) $('status').textContent = 'Best: ' + s.bestEver.fitness.toFixed(1);
      drawChart(s.history);
    }
  });

  let currentGame = 'flappy';

  function drawChart(hist) {
    const c = $('chart'), ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    if (!hist || hist.length < 2) return;
    const bests = hist.map(h => h.best);
    const avgs = hist.map(h => h.avg);
    const mx = Math.max(...bests, ...avgs, 1);
    const mn = Math.min(...bests, ...avgs, 0);
    const range = mx - mn || 1;
    const sx = W / (hist.length - 1);
    const line = (arr, color) => {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      arr.forEach((v, i) => {
        const x = i * sx;
        const y = H - ((v - mn) / range) * (H - 10) - 5;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.stroke();
    };
    line(avgs, '#58a6ff');
    line(bests, '#3fb950');
  }

  async function loadSelectedGame() {
    currentGame = $('gameSelect').value;
    engine.currentGame = currentGame;
    $('status').textContent = 'Loading game...';
    try {
      await engine.loadGame($('trainFrame'), currentGame);
      $('status').textContent = 'Ready';
    } catch (e) {
      $('status').textContent = 'Error: ' + e.message;
      console.error(e);
    }
  }

  $('btnStart').onclick = async () => {
    engine.popSize = parseInt($('popSize').value) || 80;
    engine.hidden = ($('hidden').value || '12,12').split(',').map(x => parseInt(x.trim()) || 12);
    $('btnStart').disabled = true;
    $('btnStop').disabled = false;
    $('status').textContent = 'Training...';
    try {
      await engine.start();
    } catch (e) {
      $('status').textContent = e.message;
    }
    $('btnStart').disabled = false;
    $('btnStop').disabled = true;
  };

  $('btnStop').onclick = () => {
    engine.stop();
    $('status').textContent = 'Stopped';
    $('btnStart').disabled = false;
    $('btnStop').disabled = true;
  };

  $('btnWatch').onclick = async () => {
    if (!engine.bestEver) {
      alert('Pehle training chalao, best agent tabhi milega');
      return;
    }
    await engine.watchBest($('watchFrame'));
  };

  $('gameSelect').onchange = loadSelectedGame;

  loadSelectedGame();
})();
