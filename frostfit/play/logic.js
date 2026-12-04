/* Frostfit game rules. Pure functions, no DOM: works in the browser and in Node (tests, level tools).
   Board: 8x8. color[i] 0 = empty, 1..7 = block colour. kind[i] marks special cells:
     0 normal block, 1 frozen fish (freed when its line clears), 2 thick ice (first clear cracks it
     into a normal block), 3 rock (never clears, counts as filled), 4 fish inside thick ice,
     5 ice bomb (timer[i] pieces left: clear its line before it reaches 0 or the level is lost). */
(function (root) {
  'use strict';

  const N = 8;
  const COLORS = 7;
  const K = { NORMAL: 0, FISH: 1, THICK: 2, ROCK: 3, THICK_FISH: 4, BOMB: 5 };

  // ---- shapes ----
  // Each shape is a list of [row, col] cells, normalised to start at 0,0.
  function norm(cells) {
    const r0 = Math.min(...cells.map((c) => c[0]));
    const c0 = Math.min(...cells.map((c) => c[1]));
    return cells.map(([r, c]) => [r - r0, c - c0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }
  function fromRows(rows) {
    const cells = [];
    rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'x') cells.push([r, c]); }));
    return norm(cells);
  }
  function rotate(cells) { return norm(cells.map(([r, c]) => [c, -r])); }
  function key(cells) { return cells.map((c) => c.join(',')).join(';'); }
  function size(cells) {
    return { h: Math.max(...cells.map((c) => c[0])) + 1, w: Math.max(...cells.map((c) => c[1])) + 1 };
  }

  // Base shapes with a weight (how often they come) and the level of difficulty they belong to.
  const BASE = [
    // [rows, weight, tier]  tier 0 = easy, 1 = medium, 2 = hard
    [['x'], 3, 0],
    [['xx'], 6, 0],
    [['xxx'], 6, 0],
    [['xx', 'x.'], 6, 0],
    [['xx', 'xx'], 7, 0],
    [['xxxx'], 5, 1],
    [['x..', 'xxx'], 5, 1],
    [['xxx', '.x.'], 4, 1],
    [['xx.', '.xx'], 3, 1],
    [['xxxxx'], 2, 2],
    [['xxx', 'xxx'], 3, 1],
    [['x..', 'x..', 'xxx'], 3, 2],
    [['xxx', 'xxx', 'xxx'], 2, 2],
    [['x.', '.x'], 2, 2],
  ];

  // Expand every base shape into its distinct rotations; the weight is shared between them.
  const SHAPES = [];
  BASE.forEach(([rows, weight, tier]) => {
    const seen = new Set();
    let s = fromRows(rows);
    const rots = [];
    for (let i = 0; i < 4; i++) {
      const k = key(s);
      if (!seen.has(k)) { seen.add(k); rots.push(s); }
      s = rotate(s);
    }
    rots.forEach((cells) => SHAPES.push({ cells, weight: weight / rots.length, tier }));
  });

  // ---- random ----
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- board ----
  function emptyBoard() { return { color: new Int8Array(N * N), kind: new Int8Array(N * N), timer: new Int8Array(N * N) }; }
  function clone(b) { return { color: Int8Array.from(b.color), kind: Int8Array.from(b.kind), timer: b.timer ? Int8Array.from(b.timer) : new Int8Array(N * N) }; }
  const filled = (b, i) => b.color[i] !== 0;

  function canPlace(b, cells, r, c) {
    for (const [dr, dc] of cells) {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || cc < 0 || rr >= N || cc >= N) return false;
      if (b.color[rr * N + cc] !== 0) return false;
    }
    return true;
  }
  function fits(b, cells) {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (canPlace(b, cells, r, c)) return true;
    return false;
  }
  function positions(b, cells) {
    const out = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (canPlace(b, cells, r, c)) out.push([r, c]);
    return out;
  }

  // Rows and columns that would be full if the cells were added (without changing the board).
  function linesIfPlaced(b, cells, r, c) {
    const add = new Set(cells.map(([dr, dc]) => (r + dr) * N + (c + dc)));
    const rows = [], cols = [];
    const touchedR = new Set(cells.map(([dr]) => r + dr));
    const touchedC = new Set(cells.map(([, dc]) => c + dc));
    touchedR.forEach((rr) => {
      let full = true;
      for (let cc = 0; cc < N && full; cc++) { const i = rr * N + cc; if (!b.color[i] && !add.has(i)) full = false; }
      if (full) rows.push(rr);
    });
    touchedC.forEach((cc) => {
      let full = true;
      for (let rr = 0; rr < N && full; rr++) { const i = rr * N + cc; if (!b.color[i] && !add.has(i)) full = false; }
      if (full) cols.push(cc);
    });
    return { rows: rows.sort((a, b2) => a - b2), cols: cols.sort((a, b2) => a - b2) };
  }

  // Points for clearing n lines at once.
  function linePoints(n) { return n <= 0 ? 0 : n * 10 + (n - 1) * n * 5; }

  /* Places a shape and resolves line clears. Changes the board in place.
     Only lines that include a new cell clear (rocks or cracked ice can leave a full line behind).
     combo = {streak, miss}: the streak grows with every clearing move and survives up to two
     moves without a clear. Returns what happened (and the new combo) so the game can animate it. */
  function place(b, cells, r, c, color, combo) {
    combo = combo || { streak: 0, miss: 0 };
    const placed = [];
    for (const [dr, dc] of cells) {
      const i = (r + dr) * N + (c + dc);
      b.color[i] = color; b.kind[i] = K.NORMAL; placed.push(i);
    }
    const { rows, cols } = linesAfter(b, cells, r, c);
    const lines = rows.length + cols.length;
    const hit = new Set();
    rows.forEach((rr) => { for (let cc = 0; cc < N; cc++) hit.add(rr * N + cc); });
    cols.forEach((cc) => { for (let rr = 0; rr < N; rr++) hit.add(rr * N + cc); });
    const cleared = [], fish = [], cracked = [];
    hit.forEach((i) => {
      const k = b.kind[i];
      if (k === K.ROCK) return;
      if (k === K.THICK) { b.kind[i] = K.NORMAL; cracked.push(i); return; }
      if (k === K.THICK_FISH) { b.kind[i] = K.FISH; cracked.push(i); return; }
      if (k === K.FISH) fish.push(i);
      cleared.push({ i, color: b.color[i], kind: k });
      b.color[i] = 0; b.kind[i] = K.NORMAL;
      if (b.timer) b.timer[i] = 0;
    });
    // ice bombs tick once per placed piece
    let boom = -1;
    const defused = cleared.filter((x) => x.kind === K.BOMB).map((x) => x.i);
    if (b.timer) for (let i = 0; i < N * N; i++) {
      if (b.kind[i] !== K.BOMB || !b.color[i]) continue;
      b.timer[i]--;
      if (b.timer[i] <= 0) { b.timer[i] = 0; if (boom < 0) boom = i; }
    }
    let next;
    if (lines > 0) next = { streak: combo.streak + 1, miss: 0 };
    else next = combo.miss + 1 >= 3 ? { streak: 0, miss: 0 } : { streak: combo.streak, miss: combo.miss + 1 };
    let points = cells.length;
    if (lines > 0) points += linePoints(lines) * Math.min(next.streak, 8);
    let allClear = lines > 0;
    if (allClear) for (let i = 0; i < N * N; i++) if (b.color[i] && b.kind[i] !== K.ROCK) { allClear = false; break; }
    if (allClear) points += 300;
    return { placed, rows, cols, lines, cleared, fish, cracked, points, combo: next, streak: next.streak, allClear, boom, defused };
  }

  // Full rows/cols that contain at least one of the just-placed cells.
  function linesAfter(b, cells, r, c) {
    const rows = [], cols = [];
    new Set(cells.map(([dr]) => r + dr)).forEach((rr) => {
      for (let cc = 0; cc < N; cc++) if (!b.color[rr * N + cc]) return;
      rows.push(rr);
    });
    new Set(cells.map(([, dc]) => c + dc)).forEach((cc) => {
      for (let rr = 0; rr < N; rr++) if (!b.color[rr * N + cc]) return;
      cols.push(cc);
    });
    return { rows: rows.sort((a, x) => a - x), cols: cols.sort((a, x) => a - x) };
  }

  // Hammer booster: breaks one block (a fish inside is freed; thick ice cracks first; rocks break too).
  function smash(b, i) {
    const k = b.kind[i];
    if (!b.color[i]) return null;
    if (k === K.THICK) { b.kind[i] = K.NORMAL; return { cracked: true, fish: false, color: b.color[i], kind: k }; }
    if (k === K.THICK_FISH) { b.kind[i] = K.FISH; return { cracked: true, fish: false, color: b.color[i], kind: k }; }
    const res = { cracked: false, fish: k === K.FISH, color: b.color[i], kind: k };
    b.color[i] = 0; b.kind[i] = K.NORMAL;
    if (b.timer) b.timer[i] = 0;
    return res;
  }

  function countFish(b) {
    let n = 0;
    for (let i = 0; i < N * N; i++) if (b.kind[i] === K.FISH || b.kind[i] === K.THICK_FISH) n++;
    return n;
  }
  function countBombs(b) { let n = 0; for (let i = 0; i < N * N; i++) if (b.kind[i] === K.BOMB && b.color[i]) n++; return n; }
  // Gives every bomb n more pieces (rewarded continue).
  function calmBombs(b, n) { for (let i = 0; i < N * N; i++) if (b.kind[i] === K.BOMB && b.color[i]) b.timer[i] = Math.max(b.timer[i], 0) + n; }
  // Snowfall: a snow block lands on a random empty cell. Returns the cell or -1.
  function snowfall(b, rand) {
    const empty = [];
    for (let i = 0; i < N * N; i++) if (!b.color[i]) empty.push(i);
    if (empty.length <= 1) return -1;
    const i = empty[Math.floor(rand() * empty.length)];
    b.color[i] = 1 + Math.floor(rand() * COLORS); b.kind[i] = K.NORMAL;
    return i;
  }
  function filledCount(b) { let n = 0; for (let i = 0; i < N * N; i++) if (b.color[i]) n++; return n; }

  /* Picks three pieces for the tray.
     tier: how hard the pieces may be (0..2). help: chance (0..1) that one piece is chosen because
     it clears a line right now. At least one piece always fits if any piece can, and with chance
     fairChance (default 0.85) all three can be placed one after another. */
  function makeTray(b, rand, tier, help, fairChance) {
    const pool = SHAPES.filter((s) => s.tier <= tier);
    const total = pool.reduce((s, x) => s + x.weight, 0);
    const pick = () => {
      let t = rand() * total;
      for (const s of pool) { t -= s.weight; if (t <= 0) return s.cells; }
      return pool[pool.length - 1].cells;
    };
    let tray = null, fallback = null;
    const fair = fairChance === undefined ? 0.85 : fairChance;
    const wantAll = rand() < fair;
    for (let attempt = 0; attempt < 60; attempt++) {
      const t = [pick(), pick(), pick()];
      if (!t.some((cells) => fits(b, cells))) continue;
      if (!fallback) fallback = t;
      if (!wantAll || allPlaceable(b, t)) { tray = t; break; }
    }
    if (!tray) tray = fallback;
    if (!tray) tray = [pick(), pick(), [[0, 0]]];
    if (help && rand() < help) {
      // Swap one random slot for a piece that clears something, if there is one.
      const helpers = pool.filter((s) => positions(b, s.cells).some(([r, c]) => {
        const l = linesIfPlaced(b, s.cells, r, c); return l.rows.length + l.cols.length > 0;
      }));
      if (helpers.length) tray[Math.floor(rand() * 3)] = helpers[Math.floor(rand() * helpers.length)].cells;
    }
    return tray;
  }

  // Can all pieces be placed one after another? Quick check: every order, each piece goes where it
  // clears the most lines (ties: first spot found).
  function allPlaceable(b, tray) {
    const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    for (const order of orders) {
      const t = clone(b);
      let ok = true;
      for (const ti of order) {
        const cells = tray[ti];
        let best = null;
        for (const [r, c] of positions(t, cells)) {
          const l = linesIfPlaced(t, cells, r, c);
          const v = l.rows.length + l.cols.length;
          if (!best || v > best.v) best = { r, c, v };
        }
        if (!best) { ok = false; break; }
        place(t, cells, best.r, best.c, 1);
      }
      if (ok) return true;
    }
    return false;
  }

  // Score a move for the bot / hint: prefer clears, freed fish, and a tidy board.
  function evaluate(b, cells, r, c) {
    const t = clone(b);
    const res = place(t, cells, r, c, 1);
    let s = res.lines * 40 + res.fish.length * 120 + res.cracked.length * 15 + (res.allClear ? 200 : 0) + res.defused.length * 90;
    if (res.boom >= 0) s -= 5000;
    for (let i = 0; i < N * N; i++) if (t.kind[i] === K.BOMB && t.color[i]) s -= 30 / Math.max(1, t.timer[i]);
    // Penalise isolated empty cells (holes that only a single block fits).
    for (let i = 0; i < N * N; i++) {
      if (t.color[i]) continue;
      const rr = (i / N) | 0, cc = i % N;
      let open = 0;
      if (rr > 0 && !t.color[i - N]) open++;
      if (rr < N - 1 && !t.color[i + N]) open++;
      if (cc > 0 && !t.color[i - 1]) open++;
      if (cc < N - 1 && !t.color[i + 1]) open++;
      if (open === 0) s -= 12; else if (open === 1) s -= 3;
    }
    // Prefer moves near fish lines: count blocks in the fish's row/col.
    for (let i = 0; i < N * N; i++) {
      if (t.kind[i] !== K.FISH && t.kind[i] !== K.THICK_FISH) continue;
      const rr = (i / N) | 0, cc = i % N;
      let rf = 0, cf = 0;
      for (let k = 0; k < N; k++) { if (t.color[rr * N + k]) rf++; if (t.color[k * N + cc]) cf++; }
      s += Math.max(rf, cf) * 1.5;
    }
    return s;
  }

  // Best move for the given tray, or null. Used by the level tool and by the hint.
  function bestMove(b, tray) {
    let best = null;
    tray.forEach((cells, ti) => {
      if (!cells) return;
      for (const [r, c] of positions(b, cells)) {
        const s = evaluate(b, cells, r, c);
        if (!best || s > best.score) best = { ti, r, c, score: s };
      }
    });
    return best;
  }

  // ---- levels ----
  // Board strings: '.' empty, 'a'..'g' block, 'F' fish, 'T' thick ice, 'X' fish in thick ice, '#' rock,
  // 'B' ice bomb (the first gets bombT pieces, each next one 3 more).
  function boardFromRows(rows, rand, bombT) {
    const b = emptyBoard();
    rand = rand || rng(7);
    let bombs = 0;
    rows.forEach((row, r) => [...row].forEach((ch, c) => {
      const i = r * N + c;
      if (ch === '.') return;
      if (ch >= 'a' && ch <= 'g') { b.color[i] = ch.charCodeAt(0) - 96; return; }
      b.color[i] = 1 + Math.floor(rand() * COLORS);
      b.kind[i] = ch === 'F' ? K.FISH : ch === 'T' ? K.THICK : ch === 'X' ? K.THICK_FISH : ch === '#' ? K.ROCK : ch === 'B' ? K.BOMB : K.NORMAL;
      if (ch === 'B') b.timer[i] = (bombT || 9) + 3 * bombs++;
    }));
    return b;
  }
  function boardToRows(b) {
    const rows = [];
    for (let r = 0; r < N; r++) {
      let s = '';
      for (let c = 0; c < N; c++) {
        const i = r * N + c;
        if (!b.color[i]) s += '.';
        else s += ['', 'F', 'T', '#', 'X', 'B'][b.kind[i]] || String.fromCharCode(96 + b.color[i]);
      }
      rows.push(s);
    }
    return rows;
  }

  // Tier and helpfulness of pieces for a level number (1-based).
  function levelTier(n) { return n < 6 ? 0 : n < 25 ? 1 : 2; }
  function levelHelp(n) { return n < 6 ? 0.6 : n < 25 ? 0.35 : n < 60 ? 0.25 : 0.18; }
  function classicTier(score) { return score < 150 ? 0 : score < 900 ? 1 : 2; }
  function classicHelp(score) { return score < 600 ? 0.3 : 0.15; }

  // Stars for a won level: fewer pieces used than the par means more stars.
  function stars(par, used) { return used <= par ? 3 : used <= Math.ceil(par * 1.4) ? 2 : 1; }

  const api = {
    N, COLORS, K, SHAPES, rng, rotate, size, fromRows, emptyBoard, clone, canPlace, fits, positions,
    linesIfPlaced, place, allPlaceable, smash, countFish, countBombs, calmBombs, snowfall, filledCount, makeTray, evaluate, bestMove, boardFromRows,
    boardToRows, levelTier, levelHelp, classicTier, classicHelp, stars, linePoints,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FrostLogic = api;
})(this);
