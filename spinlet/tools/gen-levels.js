#!/usr/bin/env node
/* Generates spinlet/play/levels.js: board layouts, goals and a move count per level.
   The move count is tuned with a simple greedy bot so each level lands near a target
   win rate (sawtooth difficulty: easy levels after hard ones, a hard level every 10).
   Usage: node spinlet/tools/gen-levels.js [count=180] [runs=150] */
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const L = require(path.join(__dirname, '../play/logic.js'));
const { ROWS, COLS } = L;

const CHAPTERS = [
  { ru: 'Клубничная поляна', en: 'Strawberry Meadow' },
  { ru: 'Лимонная роща', en: 'Lemon Grove' },
  { ru: 'Яблоневый сад', en: 'Apple Orchard' },
  { ru: 'Черничный лес', en: 'Blueberry Woods' },
  { ru: 'Виноградная долина', en: 'Grape Valley' },
  { ru: 'Апельсиновый берег', en: 'Orange Coast' },
  { ru: 'Ягодные холмы', en: 'Berry Hills' },
  { ru: 'Медовая пасека', en: 'Honey Apiary' },
  { ru: 'Радужный сад', en: 'Rainbow Garden' },
];
const PER_CHAPTER = 20;

// When each mechanic first appears (1-based level number) and its tip id.
const INTRO = { ice: 11, holes: 21, crate: 31, ice2: 46, lock: 56, crate2: 71, honey: 101 };

// Hole shapes ('#' = no cell). Symmetric, every column keeps at least 4 cells.
const SHAPES = [
  ['#.....#', '.......', '.......', '.......', '.......', '.......', '.......', '#.....#'],
  ['##...##', '#.....#', '.......', '.......', '.......', '.......', '#.....#', '##...##'],
  ['.......', '.......', '.......', '...#...', '...#...', '.......', '.......', '.......'],
  ['###.###', '##...##', '#.....#', '.......', '.......', '#.....#', '##...##', '###.###'],
  ['.......', '.......', '##...##', '.......', '.......', '##...##', '.......', '.......'],
  ['.......', '.#...#.', '.......', '.......', '.......', '.......', '.#...#.', '.......'],
  ['#.....#', '##...##', '.......', '.......', '.......', '.......', '##...##', '#.....#'],
  ['...#...', '...#...', '.......', '.......', '.......', '.......', '...#...', '...#...'],
];

function tierFor(n) {
  // n is 1-based. Returns { name, target } where target is the bot win rate to aim for.
  if (n <= 3) return { name: 'tutorial', target: 0.97 };
  if (n <= 10) return { name: n === 10 ? 'hard' : 'easy', target: n === 10 ? 0.55 : 0.92 - (n - 4) * 0.02 };
  const p = (n - 1) % PER_CHAPTER; // 0..19 within chapter
  const ch = Math.floor((n - 1) / PER_CHAPTER);
  const slide = Math.min(0.12, ch * 0.015); // later chapters a bit tougher overall
  const slide2 = Math.min(0.16, ch * 0.02);
  if (p === 19) return { name: 'boss', target: 0.2 };
  if (p === 9) return { name: 'hard', target: 0.28 };
  if (p === 0 || p === 10) return { name: 'easy', target: 0.82 - slide2 / 2 };
  const within = (p % 10) / 9; // 0..1 within a half chapter
  return { name: 'normal', target: 0.7 - within * 0.18 - slide2 };
}

// Win rate a novice should get: someone who plays any turn that makes a match, with no
// plan. Real first-time players are close to this, so the first chapter is tuned on it
// (the greedy bot alone made level 1 look easy while new players lost it).
function noviceTarget(n) {
  if (n <= 3) return 0.97;
  if (n <= 9) return 0.92 - (n - 4) * 0.02;
  if (n === 10) return 0.6;
  if (n <= 20) return n === 20 ? 0.35 : 0.8 - ((n - 11) % 10) * 0.03;
  if (n <= 30) return n === 30 ? 0.25 : 0.6 - (n - 21) * 0.03;
  return null;
}

function mirrorSet(rand, count, rowsFrom, rowsTo) {
  // Picks symmetric cells (left-right mirrored) inside a row band.
  const cells = new Set();
  let guard = 0;
  while (cells.size < count && guard++ < 500) {
    const r = rowsFrom + Math.floor(rand() * (rowsTo - rowsFrom + 1));
    const c = Math.floor(rand() * 4);
    cells.add(r * COLS + c);
    cells.add(r * COLS + (COLS - 1 - c));
  }
  return cells;
}

function buildLevel(n, salt) {
  const rand = L.seeded(n * 7919 + 17 + (salt || 0) * 100003);
  const tier = Object.values(INTRO).includes(n) ? { name: 'easy', target: 0.85 } : tierFor(n);
  const has = (m) => n >= INTRO[m];
  const isIntro = (m) => n === INTRO[m];
  let colors = 5;
  if (n > 40 && (tier.name === 'hard' || tier.name === 'boss')) colors = 6;
  if (n > 80 && tier.name === 'normal' && rand() < Math.min(0.6, (n - 80) / 120)) colors = 6;

  const rows = [];
  for (let r = 0; r < ROWS; r++) rows.push('.'.repeat(COLS).split(''));

  // board shape
  if (has('holes') && (isIntro('holes') || rand() < 0.45)) {
    const shape = SHAPES[isIntro('holes') ? 0 : Math.floor(rand() * SHAPES.length)];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (shape[r][c] === '#') rows[r][c] = '#';
  }
  const free = (r, c) => rows[r][c] === '.';

  // which mechanic this level is about
  const pool = ['collect'];
  if (has('ice')) pool.push('ice', 'ice');
  if (has('crate')) pool.push('crate', 'crate');
  if (has('lock')) pool.push('lock');
  if (has('honey')) pool.push('honey', 'honey');
  let kind = pool[Math.floor(rand() * pool.length)];
  for (const m of ['ice', 'crate', 'lock', 'honey']) if (isIntro(m)) kind = m;
  if (isIntro('ice2')) kind = 'ice';
  if (isIntro('crate2')) kind = 'crate';
  if (n <= 10) kind = 'collect';

  const goals = {};
  const big = tier.name === 'hard' || tier.name === 'boss';
  if (kind === 'ice') {
    const count = Math.min(20, 6 + Math.floor(n / 12) + (big ? 3 : 0));
    const cells = mirrorSet(rand, count, isIntro('ice') ? 4 : 2, 6);
    const dbl = has('ice2') && (isIntro('ice2') || rand() < 0.5);
    for (const k of cells) {
      const r = Math.floor(k / COLS), c = k % COLS;
      if (free(r, c)) rows[r][c] = dbl && (r + c) % 2 === 0 ? 'I' : 'i';
    }
  }
  if (kind === 'crate' || (has('crate') && kind !== 'crate' && rand() < 0.2)) {
    const count = Math.min(18, (kind === 'crate' ? 6 : 2) + Math.floor(n / 15) + (big ? 2 : 0));
    const cells = mirrorSet(rand, count, kind === 'crate' ? 4 : 6, 7);
    const strong = has('crate2') && (isIntro('crate2') || rand() < 0.4);
    for (const k of cells) {
      const r = Math.floor(k / COLS), c = k % COLS;
      if (free(r, c)) rows[r][c] = strong && r === 7 ? 'C' : 'c';
    }
  }
  if (kind === 'lock' || (has('lock') && kind !== 'lock' && rand() < 0.25)) {
    const count = Math.min(14, (kind === 'lock' ? 6 : 2) + Math.floor(n / 25));
    const cells = mirrorSet(rand, count, 1, 6);
    for (const k of cells) {
      const r = Math.floor(k / COLS), c = k % COLS;
      if (free(r, c)) rows[r][c] = 'l';
    }
  }
  if (kind === 'honey' || (has('honey') && kind !== 'honey' && rand() < 0.15)) {
    const count = isIntro('honey') ? 2 : Math.min(8, (kind === 'honey' ? 2 : 2) + Math.floor((n - 100) / 30) + (big ? 2 : 0));
    const cells = mirrorSet(rand, count, isIntro('honey') ? 6 : 3, 7);
    for (const k of cells) {
      const r = Math.floor(k / COLS), c = k % COLS;
      if (free(r, c)) rows[r][c] = 'h';
    }
  }
  const layout = rows.map((r) => r.join(''));
  const iceCount = layout.join('').replace(/[^iI]/g, '').length;
  const crateCount = layout.join('').replace(/[^cC]/g, '').length;
  if (iceCount) goals.ice = iceCount;
  if (crateCount) goals.crate = crateCount;
  const honeyCount = layout.join('').replace(/[^h]/g, '').length;
  if (honeyCount) goals.honey = honeyCount;

  // color goals: always one on collect levels, sometimes alongside obstacles
  const wantColors = kind === 'lock' ? 1 + (rand() < 0.4 ? 1 : 0) : kind === 'collect' ? (n <= 3 ? 1 : 1 + Math.floor(rand() * Math.min(3, 1 + n / 15)))
    : (rand() < 0.3 ? 1 : 0);
  const picked = new Set();
  while (picked.size < wantColors) picked.add(Math.floor(rand() * colors));
  const perColor = n <= 3 ? 9 + n : Math.round((kind === 'collect' ? 14 : 10) + Math.min(16, n / 8) + (big ? 5 : 0));
  for (const k of picked) goals[k] = perColor - (picked.size - 1) * 3;

  const tip = Object.keys(INTRO).find((m) => INTRO[m] === n) || null;
  return {
    n, chapter: Math.floor((n - 1) / PER_CHAPTER), tier: tier.name, target: tier.target,
    colors, goals, layout: layout.every((r) => r === '.......') ? null : layout, seed: n * 104729 + 3, tip,
    novice: noviceTarget(n),
  };
}

// Bot: the greedy one plays the best-looking turn; the novice one plays any turn that
// makes a match. Turns without a match spring back for free in the game, so neither
// bot wastes moves; a stuck board is shuffled for free, as in the game.
// Returns moves needed, or Infinity.
function botRun(lv, cap, novice) {
  const g = L.newBoard(lv.colors, L.seeded(lv.seed), lv.layout);
  L.ensureMove(g);
  const need = Object.assign({}, lv.goals);
  const rand = Math.random;
  for (let m = 1; m <= cap; m++) {
    let best = null, bestV = 0;
    const any = [];
    for (let pr = 1; pr < ROWS; pr++) for (let pc = 1; pc < COLS; pc++) {
      if (!L.canRotate(g, pc, pr)) continue;
      const v0 = L.moveValue(g, pc, pr, need);
      if (v0 <= 0) continue;
      any.push([pc, pr]);
      const v = v0 + Math.random() * 0.5;
      if (v > bestV) { bestV = v; best = [pc, pr]; }
    }
    if (novice && any.length) best = any[Math.floor(Math.random() * any.length)];
    if (!best) return Infinity;
    const res = L.simulateMove(g, best[0], best[1], lv.colors);
    for (const k of Object.keys(need)) {
      if (k === 'ice') need.ice -= res.iceCleared;
      else if (k === 'crate') need.crate -= res.cratesBroken;
      else if (k === 'honey') need.honey -= res.honeyBroken;
      else need[k] -= res.colors[k];
    }
    if (need.honey > 0 && !res.honeyBroken && L.spreadHoney(g, rand)) need.honey++;
    if (Object.values(need).every((v) => v <= 0)) return m;
    if (!L.hasMove(g)) L.ensureMove(g);
  }
  return Infinity;
}

const MIN_MOVES = { tutorial: 12, easy: 15, normal: 17, hard: 20, boss: 22 };

// Takes away two obstacle cells of the given kinds (ice or crates) to make a level easier.
function thinOut(lv, chars, goalKey) {
  if (!lv.layout) return false;
  const rows = lv.layout.map((r) => r.split(''));
  let removed = 0;
  for (let r = 0; r < ROWS && removed < 2; r++) {
    for (let c = 0; c < COLS && removed < 2; c++) {
      if (chars.includes(rows[r][c])) { rows[r][c] = '.'; removed++; }
    }
  }
  if (!removed) return false;
  lv.layout = rows.map((r) => r.join(''));
  lv.goals[goalKey] -= removed;
  if (lv.goals[goalKey] <= 0) delete lv.goals[goalKey];
  return true;
}

function tune(lv, runs) {
  const cap = 60;
  const minMoves = MIN_MOVES[lv.tier] || 16;
  const maxMoves = 32;
  const colorKeys = () => Object.keys(lv.goals).filter((k) => k !== 'ice' && k !== 'crate' && k !== 'honey');
  for (let attempt = 0; attempt < 12; attempt++) {
    const needed = [];
    for (let i = 0; i < runs; i++) needed.push(botRun(lv, cap));
    needed.sort((a, b) => a - b);
    const idx = Math.min(runs - 1, Math.floor(lv.target * runs));
    let moves = needed[idx];
    let nov = null;
    if (lv.novice) {
      nov = [];
      for (let i = 0; i < runs; i++) nov.push(botRun(lv, cap, true));
      nov.sort((a, b) => a - b);
      const nm = nov[Math.min(runs - 1, Math.floor(lv.novice * runs))];
      if (!(nm <= moves)) moves = nm;
    }
    const ok = Number.isFinite(moves) && moves >= minMoves && moves <= maxMoves;
    if (ok || (attempt >= 9 && Number.isFinite(moves) && moves <= 40)) {
      lv.moves = Math.max(moves, Math.min(minMoves, 40));
      lv.botWin = Math.round(needed.filter((x) => x <= lv.moves).length / runs * 100);
      if (nov) lv.noviceWin = Math.round(nov.filter((x) => x <= lv.moves).length / runs * 100);
      return lv;
    }
    if (Number.isFinite(moves) && moves < minMoves) {
      // too easy for a decent move budget: ask for more fruit
      const f = Math.min(1.6, (minMoves + 1) / Math.max(1, moves));
      if (!colorKeys().length) lv.goals[Math.floor(Math.random() * lv.colors)] = 8;
      for (const k of colorKeys()) lv.goals[k] = Math.round(lv.goals[k] * f);
      continue;
    }
    // too hard: less fruit first, then fewer obstacles, then fewer colors
    if (colorKeys().length && (attempt < 2 || !(lv.goals.ice || lv.goals.crate || lv.goals.honey))) {
      for (const k of colorKeys()) lv.goals[k] = Math.max(6, Math.round(lv.goals[k] * 0.8));
    } else if (!lv.tip && lv.goals.ice && thinOut(lv, 'Ii', 'ice')) {
      // thinned ice
    } else if (!lv.tip && lv.goals.crate && thinOut(lv, 'Cc', 'crate')) {
      // thinned crates
    } else if (!lv.tip && lv.goals.honey > 2 && thinOut(lv, 'h', 'honey')) {
      // thinned honey
    } else {
      for (const k of colorKeys()) lv.goals[k] = Math.max(6, Math.round(lv.goals[k] * 0.8));
      if (attempt >= 4 || lv.colors > 5) lv.colors = Math.max(4, lv.colors - 1);
    }
  }
  lv.moves = 36;
  lv.botWin = -1;
  return lv;
}

if (!isMainThread) {
  const { list, runs } = workerData;
  for (const n of list) {
    // a layout the bot can't finish at all gets rebuilt from another seed
    let lv = tune(buildLevel(n), runs);
    for (let salt = 1; lv.botWin < 0 && salt <= 3; salt++) lv = tune(buildLevel(n, salt), runs);
    parentPort.postMessage(lv);
  }
  parentPort.postMessage(null);
} else {
  const count = +process.argv[2] || 180;
  const runs = +process.argv[3] || 150;
  const nWorkers = Math.max(1, os.cpus().length);
  const lists = Array.from({ length: nWorkers }, () => []);
  for (let n = 1; n <= count; n++) lists[(n - 1) % nWorkers].push(n);
  const out = [];
  let alive = nWorkers;
  const t0 = Date.now();
  lists.forEach((list) => {
    const w = new Worker(__filename, { workerData: { list, runs } });
    w.on('message', (lv) => {
      if (lv === null) {
        if (--alive === 0) finish();
        return;
      }
      out.push(lv);
      if (out.length % 20 === 0) console.error(out.length + '/' + count + ' levels, ' + Math.round((Date.now() - t0) / 1000) + 's');
    });
    w.on('error', (e) => { console.error(e); process.exit(1); });
  });
  function finish() {
    out.sort((a, b) => a.n - b.n);
    const levels = out.map((lv) => {
      const o = { moves: lv.moves, colors: lv.colors, goals: lv.goals, seed: lv.seed, chapter: lv.chapter, tier: lv.tier };
      if (lv.layout) o.layout = lv.layout;
      if (lv.tip) o.tip = lv.tip;
      o.botWin = lv.botWin;
      if (lv.noviceWin != null) o.noviceWin = lv.noviceWin;
      return o;
    });
    const js = '/* Generated by spinlet/tools/gen-levels.js. Do not edit by hand; tune the generator instead.\n' +
      '   botWin = % of greedy-bot runs that pass with this many moves; noviceWin = same for a bot\n' +
      '   that plays any turn making a match (first 30 levels are tuned on it). */\n' +
      '(function (root) {\n  const CHAPTERS = ' + JSON.stringify(CHAPTERS) + ';\n  const LEVELS = [\n' +
      levels.map((l) => '    ' + JSON.stringify(l)).join(',\n') +
      '\n  ];\n  if (typeof module !== \'undefined\' && module.exports) module.exports = LEVELS;\n' +
      '  else { root.SpinletLevels = LEVELS; root.SpinletChapters = CHAPTERS; }\n})(this);\n';
    fs.writeFileSync(path.join(__dirname, '../play/levels.js'), js);
    const bad = levels.filter((l) => l.botWin < 0).length;
    console.error('done: ' + levels.length + ' levels in ' + Math.round((Date.now() - t0) / 1000) + 's, untuned: ' + bad);
  }
}
