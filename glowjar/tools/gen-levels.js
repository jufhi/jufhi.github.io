/* Generates glowjar/play/levels.js. Every level is proven solvable by the solver and
   rated by the casual-player bot. Run: node glowjar/tools/gen-levels.js  (about a minute) */
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const L = require('../play/logic.js');
const { winRate, rng } = require('./bot.js');

const TOTAL = 200;
const PER_CHAPTER = 20;

// Hand-made first levels (tutorial).
const FIXED = {
  1: { c: 4, j: ['aaab', 'abbb', ''] },
  2: { c: 4, j: ['abca', 'bcab', 'cabc', '', ''] },
};

// Level recipe by number.
function recipe(n) {
  const ch = Math.floor((n - 1) / PER_CHAPTER);       // 0..9
  const i = (n - 1) % PER_CHAPTER;                     // 0..19
  const hard = i % 5 === 4;                            // every 5th level is harder
  const t = i / (PER_CHAPTER - 1);
  const r = { colors: 4, empties: 2, cap: 4, hidden: 0, lock: 0, lockEmpty: false, hard, tint: 0, tintFull: false, limit: false };
  const span = (a, b) => Math.round(a + (b - a) * t) + (hard ? 1 : 0);
  switch (ch) {
    case 0: r.colors = n <= 5 ? 3 : n <= 10 ? 4 : span(4, 6); break;
    case 1: r.colors = span(5, 7); r.hidden = i === 0 ? 0.35 : 0.5; break;
    case 2: r.colors = span(6, 8); r.lock = 1; r.lockEmpty = i % 2 === 0; r.hidden = i % 3 === 2 ? 0.5 : 0; break;
    case 3: r.colors = span(4, 6); r.cap = 5; r.hidden = i % 4 === 3 ? 0.5 : 0; break;
    case 4: r.colors = span(7, 9); r.hidden = 0.6; r.lock = i % 3 === 1 ? 1 : 0; break;
    case 5: r.colors = span(8, 10); r.lock = i % 2 ? 2 : 1; r.lockEmpty = true; r.hidden = i % 2 ? 0.4 : 0; break;
    case 6: r.colors = span(6, 8); r.cap = 5; r.hidden = 0.6; break;
    case 7: r.colors = span(9, 11); r.hidden = 0.7; r.lock = i % 2 ? 1 : 2; r.lockEmpty = i % 3 === 0; break;
    case 8: r.colors = span(10, 12); r.hidden = i % 2 ? 1 : 0.6; break;
    default: r.colors = span(10, 12); r.cap = i % 3 === 0 ? 5 : 4; r.hidden = 0.8; r.lock = i % 2 ? 2 : 0; r.lockEmpty = i % 4 === 1; break;
  }
  // Colored jars (only one color may enter) from chapter 5, move limits from level 26.
  if (ch === 4) r.tint = i % 2 === 0 ? 1 : 0;
  if (ch === 5) { r.tint = i % 3 !== 1 ? 1 : 0; r.tintFull = i % 3 === 2; }
  if (ch === 6) { r.tint = 1; r.tintFull = i % 2 === 1; }
  if (ch >= 7) { r.tint = i % 4 === 3 ? 2 : i % 4 === 1 ? 0 : 1; r.tintFull = i % 2 === 0; }
  if (n >= 26) r.limit = hard || (ch >= 2 && i % 3 === 2) || (ch >= 5 && i % 2 === 1) || (ch >= 8 && i % 4 !== 0);
  if (r.cap === 5 && r.colors > 9) r.colors = 9;
  r.colors = Math.min(r.colors, 12);
  // Target win rate of the casual bot: slowly harder, hard levels much harder.
  const prog = (n - 1) / (TOTAL - 1);
  r.target = Math.max(0.08, 0.88 - 0.72 * Math.pow(prog, 0.6) - 0.1 * t);
  if (hard) r.target *= 0.55;
  if (i === 0) r.target = Math.min(0.95, r.target + 0.25); // new mechanic: gentle start
  return r;
}

function makeCandidate(r, rand) {
  const items = [];
  for (let c = 0; c < r.colors; c++) for (let k = 0; k < r.cap; k++) items.push(c);
  for (let k = items.length - 1; k > 0; k--) {
    const x = Math.floor(rand() * (k + 1));
    [items[k], items[x]] = [items[x], items[k]];
  }
  const jars = [];
  for (let c = 0; c < r.colors; c++) jars.push(items.slice(c * r.cap, (c + 1) * r.cap));
  // no jar may start (nearly) sorted
  for (const j of jars) {
    const cnt = {};
    for (const x of j) cnt[x] = (cnt[x] || 0) + 1;
    if (Math.max(...Object.values(cnt)) >= r.cap - (r.cap === 5 ? 1 : 0)) return null;
  }
  for (let e = 0; e < r.empties; e++) jars.push([]);
  const lv = { c: r.cap, j: null };
  const strs = jars.map((j) => j.map((x, k) => {
    const ch = String.fromCharCode(97 + x);
    return (k < j.length - 1 && rand() < r.hidden) ? ch.toUpperCase() : ch;
  }).join(''));
  const tints = {};
  if (r.tint) {
    // a colored jar: one empty jar (or a full one, from chapter 6) lets in only one color
    const pick = [];
    if (r.tintFull) pick.push(Math.floor(rand() * r.colors));
    if (!r.tintFull || r.tint > 1) pick.push(strs.length - 1);
    if (r.tint > 1 && pick.length < 2) pick.push(Math.floor(rand() * r.colors));
    const used = new Set();
    for (const idx of pick) {
      if (tints[idx] != null) continue;
      let c; do { c = Math.floor(rand() * r.colors); } while (used.has(c));
      used.add(c); tints[idx] = c;
    }
  }
  if (r.lock) {
    // cover one jar with a leaf: either an empty one or a full one
    const idx = r.lockEmpty ? strs.length - 1 : Math.floor(rand() * r.colors);
    lv.l = { [idx]: r.lock };
  }
  // shuffle jar order so empty / leaf jars are not always last
  const order = strs.map((_, k) => k);
  for (let k = order.length - 1; k > 0; k--) {
    const x = Math.floor(rand() * (k + 1));
    [order[k], order[x]] = [order[x], order[k]];
  }
  lv.j = order.map((k) => strs[k]);
  if (r.tint) { lv.k = {}; for (const idx in tints) lv.k[order.indexOf(+idx)] = tints[idx]; }
  if (lv.l) {
    const old = +Object.keys(lv.l)[0];
    lv.l = { [order.indexOf(old)]: r.lock };
  }
  return lv;
}

function buildLevel(n) {
  if (FIXED[n]) {
    const lv = FIXED[n];
    const sol = L.solve(L.parse(lv));
    const wr = winRate(lv, 40, n);
    return Object.assign({}, lv, { p: sol.length, _rate: wr.rate });
  }
  const r = recipe(n);
  const rand = rng(n * 7919 + 17);
  let best = null, bestErr = 1e9;
  let tries = 0, ok = 0;
  while (ok < 30 && tries < 800) {
    tries++;
    const lv = makeCandidate(r, rand);
    if (!lv) continue;
    let sol = L.solve(L.parse(lv), { maxNodes: 150000 });
    if (!sol) sol = L.solve(L.parse(lv), { maxNodes: 150000, weight: 4 });
    if (!sol) continue;
    ok++;
    if (r.limit) lv.m = Math.round(sol.length * (r.hard ? 1.12 : 1.25)) + (r.hard ? 2 : 3);
    const wr = winRate(lv, 30, n * 31 + tries);
    const err = Math.abs(wr.rate - r.target);
    if (err < bestErr) { bestErr = err; best = Object.assign({}, lv, { p: sol.length, _rate: wr.rate }); }
  }
  if (r.hard) best.h = 1;
  best._target = r.target;
  return best;
}

if (isMainThread) {
  const t0 = Date.now();
  const nums = [];
  for (let n = 1; n <= TOTAL; n++) nums.push(n);
  const out = new Array(TOTAL + 1);
  const W = Math.max(1, os.cpus().length);
  let next = 0, done = 0;
  const finish = () => {
    const lines = [];
    for (let n = 1; n <= TOTAL; n++) {
      const lv = out[n];
      const clean = { c: lv.c, j: lv.j };
      if (lv.l) clean.l = lv.l;
      if (lv.k) clean.k = lv.k;
      if (lv.m) clean.m = lv.m;
      clean.p = lv.p;
      if (lv.h) clean.h = 1;
      lines.push('  ' + JSON.stringify(clean) + ', // ' + n + ' bot ' + Math.round(lv._rate * 100) + '%');
    }
    const src = '/* Generated by glowjar/tools/gen-levels.js. Do not edit by hand. */\n' +
      '(function (root) {\n  const LEVELS = [\n' + lines.join('\n') + '\n  ];\n' +
      "  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;\n  else root.GLOW_LEVELS = LEVELS;\n})(this);\n";
    fs.writeFileSync(path.join(__dirname, '../play/levels.js'), src);
    console.log('wrote', TOTAL, 'levels in', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  };
  for (let w = 0; w < W; w++) {
    const worker = new Worker(__filename, { workerData: null });
    const feed = () => { if (next < nums.length) worker.postMessage(nums[next++]); else worker.terminate(); };
    worker.on('message', ({ n, lv }) => {
      out[n] = lv; done++;
      if (done % 20 === 0) console.log(done + '/' + TOTAL);
      if (done === TOTAL) finish();
      feed();
    });
    feed();
  }
} else {
  parentPort.on('message', (n) => parentPort.postMessage({ n, lv: buildLevel(n) }));
}

module.exports = { recipe };
