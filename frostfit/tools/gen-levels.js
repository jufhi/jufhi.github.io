// Generates play/levels.js: 100 levels in 5 chapters, each checked by a bot.
// Run: node tools/gen-levels.js   (about a minute on 4 cores)
// For every level it builds several candidate boards, lets the bot play each one many times, and
// keeps the candidate whose win rate is closest to the target difficulty for that level.
'use strict';
const os = require('os');
const path = require('path');
const fs = require('fs');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const L = require('../play/logic.js');
const B = require('./bot.js');

const COUNT = 100;
const CANDIDATES = 8;
const RUNS = 24;

// Bot win rate we aim for: high at the start, lower later, easier again at each chapter start.
function targetWin(n) {
  if (n <= 3) return 1;
  const inCh = ((n - 1) % 20) / 19;
  return Math.max(0.3, 0.92 - 0.42 * (n / COUNT) - 0.15 * inCh);
}

// Hand-made first levels teach the rules.
const HAND = {
  1: { goal: 'fish', board: ['........', '........', '........', '........', '........', '........', 'aaaF.aaa', 'bbbFbb..'] },
  2: { goal: 'fish', board: ['........', '........', '..c..c..', '..F..F..', '..c..c..', '..c..c..', '..c..c..', '.dFddFd.'] },
  3: { goal: 'score', target: 150, board: ['........', '........', '........', '........', '........', '........', 'e......e', 'ee....ee'] },
};

function makeCandidate(n, seed) {
  const rand = L.rng(seed);
  const ch = Math.floor((n - 1) / 20);
  const inCh = (n - 1) % 20;
  const scoreLevel = n % 10 === 5;
  const fishCount = scoreLevel ? 0 : Math.min(2 + Math.floor(n / 6) + Math.floor(rand() * 2), 12);
  const density = Math.min(0.12 + inCh * 0.008 + ch * 0.035 + rand() * 0.06, 0.42);
  const thick = n >= 16 ? Math.min(2 + Math.floor((n - 16) / 5) + Math.floor(rand() * 2), 10) : 0;
  const thickFish = n >= 46 ? Math.min(1 + Math.floor((n - 46) / 9), 5) : 0;
  // ice bombs from level 41, snowfall from level 61, piece limits from level 11
  let bombs = 0, bt = 0, snow = 0;
  if (n >= 41 && n % 3 === 2) { bombs = 1; bt = 10; }
  if (n >= 61 && n % 3 !== 0) { bombs = 1 + (n % 2); bt = 9; }
  if (n >= 81 && n % 5 !== 0) { bombs = 2; bt = 8; }
  if (n >= 61 && n % 3 === 1) snow = 4;
  if (n >= 81 && n % 2 === 1) snow = 3;
  const limited = n >= 11 && !scoreLevel && n % 4 !== 0;
  const rocks = n >= 31 ? Math.min(2 + Math.floor(rand() * (1 + (n - 31) / 12)), 6) : 0;

  const N = L.N;
  const g = Array.from({ length: N }, () => Array(N).fill('.'));
  // Mostly mirrored fill: looks tidy, like a picture.
  const mirror = rand() < 0.7;
  const bottomBias = rand() < 0.6;
  for (let r = 0; r < N; r++) {
    const rowColor = 'abcdefg'[Math.floor(rand() * 7)];
    const p = density * (bottomBias ? 0.4 + 1.2 * (r / (N - 1)) : 1);
    for (let c = 0; c < (mirror ? N / 2 : N); c++) {
      if (rand() < p) {
        const col = rand() < 0.7 ? rowColor : 'abcdefg'[Math.floor(rand() * 7)];
        g[r][c] = col;
        if (mirror) g[r][N - 1 - c] = col;
      }
    }
  }
  const cellsWhere = (f) => { const out = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (f(g[r][c], r, c)) out.push([r, c]); return out; };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Fish go into filled cells (add blocks if there are too few), spread over different rows.
  let blocks = shuffle(cellsWhere((v) => v !== '.'));
  const usedRows = new Set();
  let fishPlaced = 0;
  for (const [r, c] of blocks) {
    if (fishPlaced >= fishCount) break;
    if (usedRows.has(r) && usedRows.size < N && rand() < 0.75) continue;
    g[r][c] = fishPlaced < thickFish ? 'X' : 'F'; usedRows.add(r); fishPlaced++;
  }
  while (fishPlaced < fishCount) {
    const empty = cellsWhere((v) => v === '.');
    const [r, c] = empty[Math.floor(rand() * empty.length)];
    g[r][c] = fishPlaced < thickFish ? 'X' : 'F'; fishPlaced++;
  }
  // Thick ice on other blocks.
  blocks = shuffle(cellsWhere((v) => v >= 'a' && v <= 'g'));
  for (let i = 0; i < thick && i < blocks.length; i++) g[blocks[i][0]][blocks[i][1]] = 'T';
  // Rocks: at most one per row and column.
  const rr = new Set(), rc = new Set();
  let placedRocks = 0;
  for (const [r, c] of shuffle(cellsWhere((v) => v === '.' || (v >= 'a' && v <= 'g')))) {
    if (placedRocks >= rocks) break;
    if (rr.has(r) || rc.has(c)) continue;
    g[r][c] = '#'; rr.add(r); rc.add(c); placedRocks++;
  }
  // Ice bombs on ordinary blocks, in different rows.
  const br = new Set();
  let placedBombs = 0;
  for (const [r, c] of shuffle(cellsWhere((v) => v >= 'a' && v <= 'g')).concat(shuffle(cellsWhere((v, r2) => v === '.' && r2 >= 2)))) {
    if (placedBombs >= bombs) break;
    if (br.has(r)) continue;
    g[r][c] = 'B'; br.add(r); placedBombs++;
  }
  // No full line at the start.
  for (let r = 0; r < N; r++) if (g[r].every((v) => v !== '.')) { const c = g[r].findIndex((v) => v >= 'a' && v <= 'g'); g[r][c >= 0 ? c : 0] = '.'; }
  for (let c = 0; c < N; c++) if (g.every((row) => row[c] !== '.')) { const r = g.findIndex((row) => row[c] >= 'a' && row[c] <= 'g'); g[r >= 0 ? r : 0][c] = '.'; }

  const board = g.map((row) => row.join(''));
  const lvl = { goal: scoreLevel ? 'score' : 'fish', board };
  if (scoreLevel) lvl.target = Math.round((300 + n * 16) / 10) * 10;
  if (placedBombs) lvl.bt = bt;
  if (snow) lvl.snow = snow;
  if (limited) lvl.limited = true;
  return lvl;
}

function measure(n, lvl) {
  const res = [];
  for (let i = 0; i < RUNS; i++) res.push(B.run({ ...lvl, n }, 1000 * n + i * 17 + 3, 300));
  const wins = res.filter((r) => r.won).map((r) => r.pieces).sort((a, b) => a - b);
  const win = wins.length / RUNS;
  const med = wins.length ? wins[Math.floor(wins.length * 0.5)] : 60;
  return { win, med, wins };
}

function buildLevel(n) {
  if (HAND[n]) {
    const lvl = HAND[n];
    const m = measure(n, lvl);
    return { ...lvl, par: Math.max(3, Math.ceil(m.med * 1.15)), win: m.win };
  }
  const target = targetWin(n);
  let best = null;
  for (let k = 0; k < CANDIDATES; k++) {
    const lvl = makeCandidate(n, n * 7919 + k * 104729);
    // A level must be possible to start: at least one fish not locked by rocks, etc.
    if (lvl.goal === 'fish' && L.countFish(L.boardFromRows(lvl.board)) === 0) continue;
    const m = measure(n, lvl);
    const d = Math.abs(m.win - target);
    if (!best || d < best.d) best = { d, lvl, m };
  }
  const out = { ...best.lvl, par: Math.max(4, Math.ceil(best.m.med * 1.15)), win: best.m.win };
  if (out.limited && best.m.wins.length) {
    // piece limit: the number of pieces within which the bot wins as often as the target says
    const w = best.m.wins;
    const k = Math.max(0, Math.min(w.length - 1, Math.ceil(target * RUNS) - 1));
    out.max = Math.max(out.par, w[k] + 1);
    out.win = w.filter((x) => x <= out.max).length / RUNS;
  }
  delete out.limited;
  return out;
}

if (isMainThread) {
  const workers = Math.max(1, os.cpus().length);
  const out = new Array(COUNT);
  let next = 1, done = 0;
  const t0 = Date.now();
  for (let w = 0; w < workers; w++) {
    const wk = new Worker(__filename, { workerData: null });
    const feed = () => { if (next <= COUNT) wk.postMessage(next++); else wk.terminate(); };
    wk.on('message', ({ n, lvl }) => {
      out[n - 1] = lvl; done++;
      process.stdout.write(`\rlevel ${done}/${COUNT}`);
      if (done === COUNT) finish();
      feed();
    });
    feed();
  }
  function finish() {
    const lines = out.map((l, i) => {
      let extra = l.goal === 'score' ? `, target: ${l.target}` : '';
      if (l.max) extra += `, max: ${l.max}`;
      if (l.bt) extra += `, bt: ${l.bt}`;
      if (l.snow) extra += `, snow: ${l.snow}`;
      return `  { goal: '${l.goal}'${extra}, par: ${l.par}, board: ${JSON.stringify(l.board).replace(/"/g, "'").replace(/,/g, ', ')} }, // ${i + 1}: bot wins ${Math.round(l.win * 100)}%`;
    });
    const js = `/* Frostfit levels. Generated by tools/gen-levels.js; edit there, not here.
   board: '.' empty, a-g block, F frozen fish, T thick ice, X fish in thick ice, # rock.
   B ice bomb. goal 'fish': free every fish. goal 'score': reach the target. par: pieces for 3 stars.
   max: piece limit. bt: pieces before the first bomb goes off (+3 for each next). snow: a snow block
   falls after this many pieces in a row without a clear. */
(function (root) {
  'use strict';
  const LEVELS = [
${lines.join('\n')}
  ];
  const CHAPTERS = 5;
  const PER_CHAPTER = 20;
  const api = { LEVELS, CHAPTERS, PER_CHAPTER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FrostLevels = api;
})(this);
`;
    fs.writeFileSync(path.join(__dirname, '..', 'play', 'levels.js'), js);
    console.log(`\nwrote play/levels.js in ${Math.round((Date.now() - t0) / 1000)}s`);
    process.exit(0);
  }
} else {
  parentPort.on('message', (n) => parentPort.postMessage({ n, lvl: buildLevel(n) }));
}
