(function (root) {
  'use strict';
  const limit = 12, goal = 6;
  const start = () => ({ score: 0, water: 3, beat: 0, status: 'running', message: '' });
  const zone = (progress) => progress >= .29 && progress < .71 ? 'hit' : 'turn';
  function step(s, action, progress) {
    if (s.status !== 'running') return s;
    let { score, water, beat, status } = s;
    let message = '見送り';
    if (action === 'hit' && zone(progress) !== 'hit') message = '合図より先。打ち直そう';
    else if (action === 'turn' && zone(progress) !== 'turn') message = '返すのは帯の端だけ';
    else if (action === 'hit' && water === 0) message = '乾いている。返して水を足そう';
    else if (action === 'hit') { score++; water--; message = 'ぺたん！'; }
    else if (action === 'turn') { water = Math.min(5, water + 2); message = 'くるり。水分＋'; }
    beat++;
    if (score >= goal) { status = 'win'; message = 'つき上がり！'; }
    else if (beat >= limit) { status = 'lose'; message = '12拍終了。もう一度！'; }
    return { score, water, beat, status, message };
  }
  const api = { limit, goal, start, zone, step };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Mochi = api;
})(typeof globalThis === 'undefined' ? this : globalThis);
