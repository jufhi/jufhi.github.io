// Generates tidepool/play/levels.js: 100 levels in 5 chapters, with the move limit of each
// level calibrated by a bot (logic.bestMove) over many random piece sequences.
// Run: node tidepool/tools/gen-levels.js
'use strict';
const path = require('path');
const fs = require('fs');
const L = require(path.join(__dirname, '../play/logic.js'));

let seed = 20261203;
function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function pick(a) { return a[Math.floor(rand() * a.length)]; }

const CHAPTERS = [
  { key: 'shallows', from: 1 },
  { key: 'coral', from: 21 },
  { key: 'kelp', from: 41 },
  { key: 'wreck', from: 61 },
  { key: 'deep', from: 81 },
  { key: 'abyss', from: 101 },
];
const TOTAL = 120;

// Board shapes for 6x6 (indexes of missing cells)
const idx = (c, r, cols) => r * cols + c;
function shape6(name) {
  const h = [];
  const add = (c, r) => h.push(idx(c, r, 6));
  if (name === 'corners') { add(0, 0); add(5, 0); add(0, 5); add(5, 5); }
  if (name === 'center') { add(2, 2); add(3, 2); add(2, 3); add(3, 3); }
  if (name === 'notch') { add(0, 0); add(1, 0); add(4, 0); add(5, 0); }
  if (name === 'ring') { add(0, 0); add(5, 0); add(0, 5); add(5, 5); add(2, 2); add(3, 3); }
  if (name === 'sides') { add(0, 2); add(0, 3); add(5, 2); add(5, 3); }
  if (name === 'diag') { add(0, 0); add(1, 0); add(0, 1); add(5, 5); add(4, 5); add(5, 4); }
  return h;
}

function freeCells(cols, rows, taken) {
  const out = [];
  for (let i = 0; i < cols * rows; i++) if (!taken.has(i)) out.push(i);
  return out;
}
// Places n obstacles roughly mirrored left-right
function scatter(cols, rows, taken, n) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 500) {
    const c = Math.floor(rand() * Math.ceil(cols / 2)), r = Math.floor(rand() * rows);
    const a = idx(c, r, cols), b = idx(cols - 1 - c, r, cols);
    if (taken.has(a) || taken.has(b)) continue;
    taken.add(a); out.push(a);
    if (b !== a && out.length < n) { taken.add(b); out.push(b); }
  }
  return out;
}

// Frozen creatures: [cell, tier]
function iceAt(cols, rows, taken, n, maxTier) {
  return scatter(cols, rows, taken, n).map((i) => [i, 1 + Math.floor(rand() * maxTier)]);
}

function design(n) {
  const ch = Math.min(5, Math.floor((n - 1) / 20));
  const k = (n - 1) % 20; // 0..19 inside chapter
  const lv = { cols: 6, rows: 6, dist: [70, 24, 6], wild: 0.03, goals: [] };
  const hard = n % 10 === 0 && n > 9;
  const taken = new Set();
  // tutorials
  if (n === 1) return Object.assign(lv, { cols: 5, rows: 5, dist: [100], wild: 0, goals: [{ type: 'make', tier: 2, n: 3 }] });
  if (n === 2) return Object.assign(lv, { cols: 5, rows: 5, dist: [100], wild: 0, goals: [{ type: 'make', tier: 3, n: 1 }] });
  if (n === 3) return Object.assign(lv, { cols: 5, rows: 5, dist: [75, 25], wild: 0, goals: [{ type: 'make', tier: 3, n: 2 }] });
  if (n === 4) return Object.assign(lv, { cols: 5, rows: 5, dist: [75, 25], wild: 0.12, goals: [{ type: 'make', tier: 3, n: 3 }] });
  if (n <= 7) return Object.assign(lv, { cols: 5, rows: 6, dist: [72, 28], goals: [{ type: 'make', tier: 3, n: n - 2 }] });

  if (ch === 0) {
    lv.goals.push({ type: 'make', tier: k < 12 ? 3 : 4, n: k < 12 ? 3 + (k % 4) : 1 + (k % 3 === 0 ? 1 : 0) });
    if (n >= 8) {
      const rocks = scatter(6, 6, taken, 2 + Math.floor(k / 4));
      lv.rocks = rocks;
      if (n % 3 === 2) lv.goals = [{ type: 'rocks', n: rocks.length }];
    }
  } else if (ch === 1) {
    lv.holes = shape6(pick(['corners', 'center', 'notch', 'sides', 'diag']));
    lv.holes.forEach((h) => taken.add(h));
    lv.rocks = scatter(6, 6, taken, 2 + (k % 5));
    lv.goals.push({ type: 'make', tier: 4, n: 1 + (k % 3) });
    if (k % 3 === 1) lv.goals.push({ type: 'rocks', n: lv.rocks.length });
    if (k >= 10) {
      lv.rocks = lv.rocks.slice(0, Math.max(1, lv.rocks.length - 2));
      lv.ice = iceAt(6, 6, taken, 2 + (k % 3), 2);
      if (k % 2 === 0) lv.goals = [{ type: 'ice', n: lv.ice.length }, { type: 'make', tier: 4, n: 1 }];
    }
    lv.dist = [66, 26, 8];
  } else if (ch === 2) {
    if (k % 2) { lv.holes = shape6(pick(['corners', 'ring', 'sides', 'notch'])); lv.holes.forEach((h) => taken.add(h)); }
    lv.chests = scatter(6, 6, taken, 2 + (k % 4));
    lv.rocks = scatter(6, 6, taken, k % 3);
    lv.goals.push({ type: k % 4 === 3 ? 'rocks' : 'make', tier: 4, n: k % 4 === 3 ? lv.chests.length + lv.rocks.length : 2 + (k % 2) });
    if (k % 5 === 4) lv.goals = [{ type: 'make', tier: 5, n: 1 }];
    if (k % 3 === 0) { lv.ice = iceAt(6, 6, taken, 3 + (k % 2), 3); lv.goals.push({ type: 'ice', n: lv.ice.length }); }
    lv.dist = [62, 28, 10];
  } else if (ch === 3) {
    lv.holes = shape6(pick(['corners', 'center', 'diag', 'ring']));
    lv.holes.forEach((h) => taken.add(h));
    lv.chests = scatter(6, 6, taken, 3 + (k % 4));
    lv.rocks = scatter(6, 6, taken, 1 + (k % 3));
    lv.goals.push({ type: 'rocks', n: lv.chests.length + lv.rocks.length });
    lv.goals.push({ type: 'make', tier: k % 3 === 2 ? 5 : 4, n: k % 3 === 2 ? 1 : 2 });
    if (k % 2 === 0) {
      // sea urchins arrive
      lv.chests = lv.chests.slice(0, 2);
      lv.urchins = scatter(6, 6, taken, k === 0 ? 1 : 1 + (k % 4 === 0 ? 1 : 0));
      lv.goals = [{ type: 'urchins', n: lv.urchins.length }, lv.goals[1]];
      lv.goals[0].n = lv.urchins.length;
    }
    lv.dist = [58, 28, 12, 2];
  } else if (ch === 4) {
    if (k % 3) { lv.holes = shape6(pick(['corners', 'center', 'diag', 'ring', 'sides'])); lv.holes.forEach((h) => taken.add(h)); }
    lv.chests = scatter(6, 6, taken, 2 + (k % 5));
    lv.rocks = scatter(6, 6, taken, k % 3);
    lv.goals.push({ type: 'make', tier: k % 4 === 3 ? 6 : 5, n: 1 });
    if (k % 2) lv.goals.push({ type: 'rocks', n: lv.chests.length + lv.rocks.length });
    if (k % 3 === 0) { lv.urchins = scatter(6, 6, taken, 2); lv.goals.push({ type: 'urchins', n: 2 }); }
    if (k % 3 === 1) { lv.ice = iceAt(6, 6, taken, 3, 4); lv.goals.push({ type: 'ice', n: 3 }); }
    lv.dist = [48, 30, 16, 6];
    lv.wild = 0.04;
  } else {
    // Frozen Abyss: ice everywhere, urchins, big creatures
    if (k % 2) { lv.holes = shape6(pick(['corners', 'center', 'diag', 'sides'])); lv.holes.forEach((h) => taken.add(h)); }
    lv.ice = iceAt(6, 6, taken, 3 + (k % 3), 4);
    lv.goals.push({ type: 'ice', n: lv.ice.length });
    if (k % 3 !== 1) { lv.urchins = scatter(6, 6, taken, 1 + (k % 2)); lv.goals.push({ type: 'urchins', n: lv.urchins.length }); }
    else { lv.chests = scatter(6, 6, taken, 2 + (k % 4)); }
    lv.goals.push({ type: 'make', tier: k % 5 === 4 ? 6 : 5, n: 1 });
    lv.dist = [46, 30, 17, 7];
    lv.wild = 0.04;
  }
  if (hard) lv.hard = true;
  return lv;
}

function botMoves(lv, runs) {
  const res = [];
  for (let r = 0; r < runs; r++) {
    const s = L.newGame(Object.assign({}, lv, { moves: null }), 1000 + r * 7919);
    while (!s.over && s.moves < 600) L.place(s, L.bestMove(s));
    res.push(s.over === 'won' ? s.moves : Infinity);
  }
  return res.sort((a, b) => a - b);
}

const levels = [];
for (let n = 1; n <= TOTAL; n++) {
  let lv = design(n);
  // target share of bot runs that win within the limit
  const k = (n - 1) % 20;
  // tighter than before: limits sit near the bot's median, later chapters below it
  let rate = n <= 7 ? 0.95 : Math.max(0.3, 0.74 - k * 0.012 - Math.floor((n - 1) / 20) * 0.05);
  if (lv.hard) rate = 0.25;
  // Eases a level one notch: fewer creatures to make, then lower tier, then softer obstacles.
  function ease() {
    const mk = lv.goals.find((g) => g.type === 'make');
    if (mk && mk.n > 1) { mk.n--; return true; }
    if (lv.chests && lv.chests.length) { lv.rocks = (lv.rocks || []).concat(lv.chests.splice(0, 2)); return true; }
    if (mk && mk.tier > 3) { mk.tier--; return true; }
    if (lv.urchins && lv.urchins.length > 1) { lv.urchins.pop(); return true; }
    if (lv.ice && lv.ice.length > 2) { lv.ice.pop(); return true; }
    const rk = lv.goals.find((g) => g.type === 'rocks');
    if (rk && lv.rocks && lv.rocks.length > 2) { lv.rocks.splice(0, 2); return true; }
    return false;
  }
  function sync() {
    const rk = lv.goals.find((g) => g.type === 'rocks'); if (rk) rk.n = (lv.rocks || []).length + (lv.chests || []).length;
    const ig = lv.goals.find((g) => g.type === 'ice'); if (ig) ig.n = (lv.ice || []).length;
    const ug = lv.goals.find((g) => g.type === 'urchins'); if (ug) ug.n = (lv.urchins || []).length;
  }
  const quant = () => res[Math.min(res.length - 1, Math.floor(rate * res.length))];
  let res = botMoves(lv, 40);
  sync();
  const cap = n <= 20 ? 45 : 60;
  let tries = 0;
  while ((quant() === Infinity || quant() > cap) && tries++ < 8 && ease()) { sync(); res = botMoves(lv, 40); }
  let m = quant();
  if (m === Infinity) m = res.filter((x) => x !== Infinity).pop() || 40;
  // people plan ahead better than the bot, keep limits tidy
  lv.moves = Math.max(8, Math.ceil(m * 1.0 / 1) + (n <= 7 ? 3 : 0));
  const wins = res.filter((x) => x <= lv.moves).length;
  lv.seed = 5000 + n * 101;
  levels.push(lv);
  console.log(n, JSON.stringify(lv.goals), 'moves', lv.moves, 'bot win', wins + '/40', lv.hard ? 'HARD' : '');
}

const out = '/* Generated by tools/gen-levels.js. Do not edit by hand. */\n' +
  '(function (root) {\n  const LEVELS = ' + JSON.stringify(levels) + ';\n' +
  '  const CHAPTERS = ' + JSON.stringify(CHAPTERS) + ';\n' +
  "  if (typeof module !== 'undefined' && module.exports) module.exports = { LEVELS, CHAPTERS };\n" +
  '  else { root.TideLevels = LEVELS; root.TideChapters = CHAPTERS; }\n})(this);\n';
fs.writeFileSync(path.join(__dirname, '../play/levels.js'), out);
console.log('wrote', levels.length, 'levels');
