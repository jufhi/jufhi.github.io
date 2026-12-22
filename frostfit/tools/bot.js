// A simple bot that plays Frostfit, used to measure how hard levels are.
'use strict';
const L = require('../play/logic.js');

const BIG = [L.fromRows(['xxx', 'xxx', 'xxx']), L.fromRows(['xxxxx']), L.fromRows(['x', 'x', 'x', 'x', 'x'])];

// Board quality after a move: room for big pieces, few holes.
function quality(b) {
  let s = 0;
  BIG.forEach((cells) => { if (L.fits(b, cells)) s += 14; });
  const N = L.N;
  for (let i = 0; i < N * N; i++) {
    if (b.color[i]) continue;
    const r = (i / N) | 0, c = i % N;
    let open = 0;
    if (r > 0 && !b.color[i - N]) open++;
    if (r < N - 1 && !b.color[i + N]) open++;
    if (c > 0 && !b.color[i - 1]) open++;
    if (c < N - 1 && !b.color[i + 1]) open++;
    if (open === 0) s -= 14; else if (open === 1) s -= 4;
  }
  // Fewer filled cells is better.
  s -= L.filledCount(b) * 0.8;
  return s;
}

function fishPull(b) {
  const N = L.N; let s = 0;
  for (let i = 0; i < N * N; i++) {
    if (b.kind[i] !== L.K.FISH && b.kind[i] !== L.K.THICK_FISH) continue;
    const r = (i / N) | 0, c = i % N; let rf = 0, cf = 0;
    for (let k = 0; k < N; k++) { if (b.color[r * N + k]) rf++; if (b.color[k * N + c]) cf++; }
    s += Math.max(rf, cf) * 2;
  }
  return s;
}

// Bombs close to going off pull the bot toward their lines.
function bombPull(b) {
  const N = L.N; let s = 0;
  for (let i = 0; i < N * N; i++) {
    if (b.kind[i] !== L.K.BOMB || !b.color[i]) continue;
    const r = (i / N) | 0, c = i % N; let rf = 0, cf = 0;
    for (let k = 0; k < N; k++) { if (b.color[r * N + k]) rf++; if (b.color[k * N + c]) cf++; }
    s += Math.max(rf, cf) * 3 - 60 / Math.max(1, b.timer[i]);
  }
  return s;
}

const ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

// Plays one tray: tries every order, greedy placement inside each order. Returns the moves in order.
function playTray(b, tray, combo) {
  let best = null;
  for (const order of ORDERS) {
    let t = L.clone(b), score = 0, moves = [], st = combo, ok = true, fish = 0;
    for (const ti of order) {
      const cells = tray[ti];
      if (!cells) continue;
      let pick = null;
      for (const [r, c] of L.positions(t, cells)) {
        const u = L.clone(t);
        const res = L.place(u, cells, r, c, 1, st);
        const v = res.lines * 30 + res.fish.length * 150 + res.cracked.length * 10 + quality(u) + fishPull(u) +
          res.defused.length * 120 + bombPull(u) - (res.boom >= 0 ? 1e5 : 0);
        if (!pick || v > pick.v) pick = { v, r, c, u, res };
      }
      if (!pick) { ok = false; break; }
      t = pick.u; st = pick.res.combo; fish += pick.res.fish.length;
      moves.push({ ti, r: pick.r, c: pick.c });
      score = pick.v;
    }
    const total = (ok ? 1000 : moves.length * 100) + score + fish * 150;
    if (!best || total > best.total) best = { total, moves, ok };
  }
  return best;
}

// Runs a game. level: {board rows, goal, target}. Returns {won, pieces, score}.
function run(level, seed, maxPieces) {
  const rand = L.rng(seed);
  const b = L.boardFromRows(level.board, L.rng(level.n || 1), level.bt);
  let calm = 0;
  let fishLeft = L.countFish(b), score = 0, combo = { streak: 0, miss: 0 }, pieces = 0;
  const need = level.goal === 'score' ? level.target : 0;
  maxPieces = maxPieces || 300;
  while (pieces < maxPieces) {
    const tray = L.makeTray(b, rand, L.levelTier(level.n), L.levelHelp(level.n));
    const plan = playTray(b, tray, combo);
    for (const m of plan.moves) {
      const res = L.place(b, tray[m.ti], m.r, m.c, 1 + (pieces % 7), combo);
      combo = res.combo; score += res.points; pieces++;
      fishLeft -= res.fish.length;
      if (level.goal === 'score' ? score >= need : fishLeft <= 0) return { won: true, pieces, score };
      if (res.boom >= 0) return { won: false, pieces, score, boom: true };
      if (level.snow) { if (res.lines) calm = 0; else if (++calm >= level.snow) { calm = 0; L.snowfall(b, rand); } }
    }
    if (!plan.ok) return { won: false, pieces, score };
  }
  return { won: false, pieces, score };
}

module.exports = { run, playTray };
