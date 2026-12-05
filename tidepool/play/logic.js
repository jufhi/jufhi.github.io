/* Tidepool Trio: pure game rules (no DOM). Works in the browser and in Node (tools/gen-levels.js).

   The board is a grid of integers:
     0      empty water
     1..10  a sea creature of that tier (1 bubble ... 10 golden pearl)
     -1     no cell (board shape gap)
     -2     rock (breaks after 1 nearby merge)
     -3     sunken chest (2 hits: turns into a rock first)
     -4     sea urchin (1 hit; every second move without breaking an urchin, one spreads
            into a free cell next to it)
     21..30 a creature of tier (v - 20) frozen in ice: it can't merge until a merge next
            to it breaks the ice
   The player places the current piece on an empty cell. If 3 or more equal creatures touch
   (up, down, left, right) including the placed one, they merge into one creature of the next
   tier on the placed cell. The new creature can merge again (chain). A merge of 5 or more
   gives a Wild Pearl as the next piece. A Wild Pearl becomes whatever tier merges best. */
(function (root) {
  'use strict';

  const MAX_TIER = 10;
  const EMPTY = 0, HOLE = -1, ROCK = -2, CHEST = -3, URCHIN = -4, ICE = 20;
  const isIce = (v) => v > ICE && v <= ICE + MAX_TIER;
  const breakable = (v) => v === ROCK || v === CHEST || v === URCHIN || isIce(v);
  const WILD = 99;

  function rng(seed) {
    // mulberry32, returns [value, nextSeed]
    let t = (seed + 0x6D2B79F5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return [((r ^ (r >>> 14)) >>> 0) / 4294967296, t];
  }

  function newGame(level, seedOverride) {
    const cols = level.cols, rows = level.rows;
    const cells = new Array(cols * rows).fill(EMPTY);
    (level.holes || []).forEach((i) => { cells[i] = HOLE; });
    (level.rocks || []).forEach((i) => { cells[i] = ROCK; });
    (level.chests || []).forEach((i) => { cells[i] = CHEST; });
    (level.start || []).forEach((p) => { cells[p[0]] = p[1]; });
    (level.urchins || []).forEach((i) => { cells[i] = URCHIN; });
    (level.ice || []).forEach((p) => { cells[p[0]] = ICE + p[1]; });
    const s = {
      cols, rows, cells,
      seed: (seedOverride != null ? seedOverride : (level.seed || 1)) >>> 0,
      dist: level.dist || [70, 22, 8],
      wildChance: level.wild == null ? 0.03 : level.wild,
      goals: (level.goals || []).map((g) => Object.assign({ have: 0 }, g)),
      movesLeft: level.moves == null ? Infinity : level.moves,
      moves: 0,
      score: 0,
      made: {},
      queue: [],
      best: 0,
      over: null, // 'won' | 'full' | 'moves'
    };
    s.queue.push(draw(s), draw(s));
    updateGoals(s);
    return s;
  }

  function clone(s) {
    return {
      cols: s.cols, rows: s.rows, cells: s.cells.slice(), seed: s.seed, dist: s.dist, wildChance: s.wildChance,
      goals: s.goals.map((g) => Object.assign({}, g)), movesLeft: s.movesLeft, moves: s.moves, score: s.score,
      made: Object.assign({}, s.made), queue: s.queue.slice(), best: s.best, over: s.over, calm: s.calm || 0,
    };
  }

  function draw(s) {
    let r;
    [r, s.seed] = rng(s.seed);
    if (r < s.wildChance) return WILD;
    [r, s.seed] = rng(s.seed);
    const total = s.dist.reduce((a, b) => a + b, 0);
    let x = r * total;
    for (let i = 0; i < s.dist.length; i++) { x -= s.dist[i]; if (x < 0) return i + 1; }
    return 1;
  }

  function neighbors(s, i) {
    const c = i % s.cols, r = (i / s.cols) | 0, out = [];
    if (c > 0) out.push(i - 1);
    if (c < s.cols - 1) out.push(i + 1);
    if (r > 0) out.push(i - s.cols);
    if (r < s.rows - 1) out.push(i + s.cols);
    return out;
  }

  function group(s, i, tier) {
    const seen = new Set([i]), stack = [i];
    while (stack.length) {
      const k = stack.pop();
      for (const n of neighbors(s, k)) if (!seen.has(n) && s.cells[n] === tier) { seen.add(n); stack.push(n); }
    }
    return Array.from(seen);
  }

  // Tier a Wild Pearl becomes at cell i: the one that gives the highest final tier.
  function wildTier(s, i) {
    const cand = new Set();
    for (const n of neighbors(s, i)) if (s.cells[n] >= 1 && s.cells[n] <= MAX_TIER) cand.add(s.cells[n]);
    let bestT = 1, bestScore = -1;
    for (const t of cand) {
      const sim = clone(s);
      sim.cells[i] = t;
      const steps = resolveAt(sim, i, true);
      const score = steps.length ? sim.cells[i] * 10 + steps.length : 0;
      if (score > bestScore || (score === bestScore && t > bestT)) { bestScore = score; bestT = t; }
    }
    return bestScore > 0 ? bestT : (cand.size ? Math.max.apply(null, Array.from(cand)) : 1);
  }

  // Merges at cell i until nothing more merges. Returns the steps for animation.
  function resolveAt(s, i, dry) {
    const steps = [];
    let chain = 0;
    for (;;) {
      const tier = s.cells[i];
      if (tier < 1 || tier >= MAX_TIER) break;
      const g = group(s, i, tier);
      if (g.length < 3) break;
      chain++;
      const hit = new Set();
      for (const k of g) for (const n of neighbors(s, k)) if (breakable(s.cells[n])) hit.add(n);
      const broken = [];
      for (const k of g) s.cells[k] = EMPTY;
      for (const n of hit) {
        if (s.cells[n] === CHEST) { s.cells[n] = ROCK; broken.push([n, ROCK]); }
        else if (isIce(s.cells[n])) { s.cells[n] -= ICE; broken.push([n, s.cells[n]]); }
        else if (s.cells[n] === URCHIN) { s.cells[n] = EMPTY; broken.push([n, EMPTY, URCHIN]); }
        else { s.cells[n] = EMPTY; broken.push([n, EMPTY]); }
      }
      s.cells[i] = tier + 1;
      const gained = Math.round(10 * Math.pow(tier + 1, 2) * (g.length / 3) * chain);
      if (!dry) {
        s.made[tier + 1] = (s.made[tier + 1] || 0) + 1;
        s.score += gained;
        s.best = Math.max(s.best, tier + 1);
      }
      steps.push({ tier, to: tier + 1, at: i, cells: g, broken, chain, gained, big: g.length >= 5 });
    }
    return steps;
  }

  function canPlace(s, i) { return !s.over && s.cells[i] === EMPTY; }

  function emptyCount(s) { let n = 0; for (const v of s.cells) if (v === EMPTY) n++; return n; }
  function rocksLeft(s) { let n = 0; for (const v of s.cells) if (v === ROCK || v === CHEST) n++; return n; }
  function urchinsLeft(s) { let n = 0; for (const v of s.cells) if (v === URCHIN) n++; return n; }
  function iceLeft(s) { let n = 0; for (const v of s.cells) if (isIce(v)) n++; return n; }

  // An urchin grows into a free neighbor cell. Returns the new cell or -1.
  function spreadUrchin(s) {
    const opts = [];
    s.cells.forEach((v, i) => {
      if (v !== URCHIN) return;
      for (const n of neighbors(s, i)) if (s.cells[n] === EMPTY && opts.indexOf(n) < 0) opts.push(n);
    });
    if (!opts.length) return -1;
    let r;
    [r, s.seed] = rng(s.seed);
    const at = opts[Math.floor(r * opts.length)];
    s.cells[at] = URCHIN;
    return at;
  }

  function updateGoals(s) {
    for (const g of s.goals) {
      if (g.type === 'make') g.have = Math.min(g.n, s.made[g.tier] || 0);
      else if (g.type === 'rocks') g.have = g.n - rocksLeft(s);
      else if (g.type === 'ice') g.have = g.n - iceLeft(s);
      else if (g.type === 'urchins') { const u = urchinsLeft(s); g.left = u; g.have = u ? Math.max(0, Math.min(g.n - 1, g.n - u)) : g.n; }
      else if (g.type === 'score') g.have = Math.min(g.n, s.score);
    }
  }
  function goalsDone(s) { return s.goals.length > 0 && s.goals.every((g) => g.have >= g.n); }

  // Places the current piece at cell i. Returns { placed, wildAs, steps } or null.
  function place(s, i) {
    if (!canPlace(s, i)) return null;
    let piece = s.queue[0];
    let wildAs = null;
    if (piece === WILD) { piece = wildTier(s, i); wildAs = piece; }
    s.cells[i] = piece;
    const steps = resolveAt(s, i, false);
    s.moves++;
    if (s.movesLeft !== Infinity) s.movesLeft--;
    s.queue.shift();
    // urchins spread every second move unless one was broken this move
    let spread = -1;
    const brokeUrchin = steps.some((st) => st.broken.some((b) => b[2] === URCHIN));
    if (brokeUrchin) s.calm = 0;
    else if (urchinsLeft(s)) { s.calm = (s.calm || 0) + 1; if (s.calm >= 2) { s.calm = 0; spread = spreadUrchin(s); } }
    const bigMerge = steps.some((st) => st.big);
    s.queue.push(bigMerge ? WILD : draw(s));
    updateGoals(s);
    checkOver(s);
    return { placed: piece, wildAs, steps, bonusWild: bigMerge, spread };
  }

  function checkOver(s) {
    if (goalsDone(s)) s.over = 'won';
    else if (emptyCount(s) === 0) s.over = 'full';
    else if (s.movesLeft <= 0) s.over = 'moves';
    else s.over = null;
    return s.over;
  }

  // ---- boosters ----
  function netRemove(s, i) {
    const v = s.cells[i];
    if (v === EMPTY || v === HOLE) return false;
    s.cells[i] = EMPTY;
    updateGoals(s);
    checkOver(s);
    return true;
  }
  function swapQueue(s) { const a = s.queue[0]; s.queue[0] = s.queue[1]; s.queue[1] = a; }
  // Clears up to n of the smallest creatures (used by the rewarded "Big wave" continue).
  function wave(s, n) {
    const list = [];
    s.cells.forEach((v, i) => { if (v >= 1 && v <= MAX_TIER) list.push([v, i]); });
    list.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const removed = list.slice(0, n).map((x) => x[1]);
    removed.forEach((i) => { s.cells[i] = EMPTY; });
    checkOver(s);
    return removed;
  }
  function addMoves(s, n) { if (s.movesLeft !== Infinity) s.movesLeft += n; checkOver(s); }

  // ---- simple bot (used by the level tool and for hints) ----
  function evalPlacement(s, i) {
    const sim = clone(s);
    const res = place(sim, i);
    let v = 0;
    for (const st of res.steps) v += Math.pow(3, st.to) + st.broken.length * 30;
    // prefer keeping equal creatures together
    const t = sim.cells[i];
    if (t >= 1 && t <= MAX_TIER) {
      let same = 0, smaller = 0;
      for (const n of neighbors(sim, i)) {
        if (sim.cells[n] === t) same++;
        else if (sim.cells[n] >= 1 && sim.cells[n] < t) smaller++;
      }
      v += same * Math.pow(2, t) * 0.9 - smaller * 0.4;
      // growing groups next to rocks and chests breaks them sooner
      for (const n of neighbors(sim, i)) if (breakable(sim.cells[n])) v += (sim.cells[n] === URCHIN ? 4 : 2.5) * (same + 1);
    }
    // prefer edges for big creatures, keep open space
    const c = i % s.cols, r = (i / s.cols) | 0;
    const edge = (c === 0 || c === s.cols - 1 ? 1 : 0) + (r === 0 || r === s.rows - 1 ? 1 : 0);
    v += edge * 0.3 * (t || 1);
    v += emptyCount(sim) * 0.5;
    if (sim.over === 'won') v += 1e6;
    if (sim.over === 'full') v -= 1e5;
    return v;
  }
  function bestMove(s) {
    let best = -1, bestV = -Infinity;
    for (let i = 0; i < s.cells.length; i++) {
      if (s.cells[i] !== EMPTY) continue;
      const v = evalPlacement(s, i);
      if (v > bestV) { bestV = v; best = i; }
    }
    return best;
  }

  const api = {
    MAX_TIER, EMPTY, HOLE, ROCK, CHEST, URCHIN, ICE, WILD, isIce, urchinsLeft, iceLeft,
    newGame, clone, place, canPlace, neighbors, group, emptyCount, rocksLeft, goalsDone, checkOver,
    netRemove, swapQueue, wave, addMoves, bestMove, wildTier,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TideLogic = api;
})(this);
