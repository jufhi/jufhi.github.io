/* Twisty Orchard core logic: pure functions, no DOM. Works in the browser and in Node.
   The board is a ROWS x COLS array of tiles (or null) with two extra layers attached:
   g.hole[r][c] (true = no cell here) and g.ice[r][c] (0, 1 or 2 layers under the tile).
   A tile is { id, color, special?, lock? }; a crate is { id, color: -1, crate: hp }.
   Honey is a crate that spreads: { id, color: -1, crate: 1, honey: true }. After a move that
   breaks no honey, one honey cell takes over a plain fruit next to it. */
(function (root) {
  'use strict';

  const COLS = 7;
  const ROWS = 8;

  let nextId = 1;
  function makeTile(color) {
    return { id: nextId++, color: color };
  }
  function randColor(nColors, rand) {
    return Math.floor(rand() * nColors);
  }
  function grid2(v) {
    const a = [];
    for (let r = 0; r < ROWS; r++) a.push(new Array(COLS).fill(v));
    return a;
  }

  // Seeded random numbers, so a level's board is the same for everyone.
  function seeded(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // layout: 8 strings of 7 chars. '.' plain, '#' hole, 'i' ice, 'I' double ice,
  // 'c' crate, 'C' strong crate, 'l' vine lock, 'h' honey. Missing layout = all plain.
  function newBoard(nColors, rand, layout) {
    rand = rand || Math.random;
    const g = grid2(null);
    g.hole = grid2(false);
    g.ice = grid2(0);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = layout ? layout[r][c] : '.';
        if (ch === '#') { g.hole[r][c] = true; continue; }
        if (ch === 'i') g.ice[r][c] = 1;
        if (ch === 'I') g.ice[r][c] = 2;
        if (ch === 'c' || ch === 'C') {
          g[r][c] = { id: nextId++, color: -1, crate: ch === 'C' ? 2 : 1 };
          continue;
        }
        if (ch === 'h') { g[r][c] = { id: nextId++, color: -1, crate: 1, honey: true }; continue; }
        let guard = 0;
        do {
          g[r][c] = makeTile(randColor(nColors, rand));
          guard++;
        } while (guard < 50 && wouldMatchAt(g, r, c));
        if (ch === 'l') g[r][c].lock = true;
      }
    }
    return g;
  }

  function same(g, r1, c1, r2, c2) {
    const a = g[r1] && g[r1][c1];
    const b = g[r2] && g[r2][c2];
    return !!(a && b && a.color >= 0 && a.color === b.color);
  }

  // Checks only cells above / to the left (used while filling top-left to bottom-right).
  function wouldMatchAt(g, r, c) {
    if (c >= 2 && same(g, r, c, r, c - 1) && same(g, r, c, r, c - 2)) return true;
    if (r >= 2 && same(g, r, c, r - 1, c) && same(g, r, c, r - 2, c)) return true;
    if (r >= 1 && c >= 1 && same(g, r, c, r - 1, c) && same(g, r, c, r, c - 1) && same(g, r, c, r - 1, c - 1)) return true;
    return false;
  }

  // Straight runs of 3+ same-colored tiles: [{ dir: 'h' | 'v', cells: [[r, c], ...] }].
  function findRuns(g) {
    const runs = [];
    for (let r = 0; r < ROWS; r++) {
      let start = 0;
      for (let c = 1; c <= COLS; c++) {
        if (c < COLS && same(g, r, c, r, start)) continue;
        if (c - start >= 3 && same(g, r, start, r, start)) {
          const cells = [];
          for (let k = start; k < c; k++) cells.push([r, k]);
          runs.push({ dir: 'h', cells: cells });
        }
        start = c;
      }
    }
    for (let c = 0; c < COLS; c++) {
      let start = 0;
      for (let r = 1; r <= ROWS; r++) {
        if (r < ROWS && same(g, r, c, start, c)) continue;
        if (r - start >= 3 && same(g, start, c, start, c)) {
          const cells = [];
          for (let k = start; k < r; k++) cells.push([k, c]);
          runs.push({ dir: 'v', cells: cells });
        }
        start = r;
      }
    }
    return runs;
  }

  // 2x2 squares of one color, each as four [r, c] cells.
  function findSquares(g) {
    const out = [];
    for (let r = 0; r < ROWS - 1; r++) {
      for (let c = 0; c < COLS - 1; c++) {
        if (same(g, r, c, r, c + 1) && same(g, r, c, r + 1, c) && same(g, r, c, r + 1, c + 1)) {
          out.push([[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]]);
        }
      }
    }
    return out;
  }

  // All matched cells (3+ in a row or column, or a 2x2 square), as [r, c].
  function findMatches(g) {
    const seen = new Set();
    const out = [];
    const add = (cells) => {
      for (const [r, c] of cells) {
        const k = r * COLS + c;
        if (!seen.has(k)) { seen.add(k); out.push([r, c]); }
      }
    };
    findRuns(g).forEach((run) => add(run.cells));
    findSquares(g).forEach(add);
    return out;
  }

  function isHole(g, r, c) { return !!(g.hole && g.hole[r][c]); }

  // Cells a special tile hits when it goes off.
  function specialTargets(g, r, c, tile) {
    const out = [];
    const push = (rr, cc) => { if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && !isHole(g, rr, cc)) out.push([rr, cc]); };
    if (tile.special === 'row') for (let k = 0; k < COLS; k++) push(r, k);
    else if (tile.special === 'col') for (let k = 0; k < ROWS; k++) push(k, c);
    else if (tile.special === 'bomb') {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) push(r + dr, c + dc);
    } else if (tile.special === 'rainbow') {
      for (let rr = 0; rr < ROWS; rr++) for (let cc = 0; cc < COLS; cc++) {
        const t = g[rr][cc];
        if (t && t.color === tile.color) push(rr, cc);
      }
    }
    return out;
  }

  // One clearing step. Works out which cells are hit, which new special tiles
  // appear (4 in a line: rocket, L/T shape: bomb, 5 in a line: rainbow) and
  // which existing specials go off, chaining into each other.
  // prefer: Set of r*COLS+c keys where new specials should appear (the moved tiles).
  // Returns null when nothing matches, else
  // { hit: [[r, c]], matched: [[r, c]], create: [{ r, c, special }], activated: [{ r, c, special, color, targets }] }.
  function resolveStep(g, prefer) {
    const runs = findRuns(g);
    const squares = findSquares(g);
    if (!runs.length && !squares.length) return null;
    const key = (r, c) => r * COLS + c;
    const hit = new Map();
    runs.forEach((run) => run.cells.forEach(([r, c]) => hit.set(key(r, c), [r, c])));
    squares.forEach((sq) => sq.forEach(([r, c]) => hit.set(key(r, c), [r, c])));
    const matched = [...hit.values()];

    const create = new Map();
    const pick = (cells) => {
      const free = cells.filter(([r, c]) => !create.has(key(r, c)));
      if (!free.length) return null;
      if (prefer) for (const cell of free) if (prefer.has(key(cell[0], cell[1]))) return cell;
      return free[Math.floor(free.length / 2)];
    };
    const used = new Set();
    runs.forEach((run, i) => {
      if (run.cells.length >= 5) {
        const p = pick(run.cells);
        if (p) { create.set(key(p[0], p[1]), { r: p[0], c: p[1], special: 'rainbow' }); used.add(i); }
      }
    });
    runs.forEach((h, i) => {
      if (h.dir !== 'h' || used.has(i)) return;
      runs.forEach((v, j) => {
        if (v.dir !== 'v' || used.has(j) || used.has(i)) return;
        const cross = h.cells.find(([r, c]) => v.cells.some(([r2, c2]) => r2 === r && c2 === c));
        if (cross && !create.has(key(cross[0], cross[1]))) {
          create.set(key(cross[0], cross[1]), { r: cross[0], c: cross[1], special: 'bomb' });
          used.add(i); used.add(j);
        }
      });
    });
    runs.forEach((run, i) => {
      if (used.has(i) || run.cells.length !== 4) return;
      const p = pick(run.cells);
      if (p) create.set(key(p[0], p[1]), { r: p[0], c: p[1], special: run.dir === 'h' ? 'row' : 'col' });
    });

    const activated = chain(g, hit, create);
    for (const k of create.keys()) hit.delete(k);
    return { hit: [...hit.values()], matched: matched, create: [...create.values()], activated: activated };
  }

  // Sets off the special tiles inside hit (a Map of key -> [r, c]), chaining into
  // each other. Adds the cells they hit to the map and returns the activations.
  function chain(g, hit, create) {
    const key = (r, c) => r * COLS + c;
    const activated = [];
    const fired = new Set();
    const queue = [];
    for (const [, [r, c]] of hit) if (g[r][c] && g[r][c].special && !g[r][c].lock) queue.push([r, c]);
    while (queue.length) {
      const [r, c] = queue.shift();
      const k = key(r, c);
      if (fired.has(k)) continue;
      fired.add(k);
      const tile = g[r][c];
      const targets = specialTargets(g, r, c, tile);
      activated.push({ r: r, c: c, special: tile.special, color: tile.color, targets: targets });
      for (const [tr, tc] of targets) {
        const tk = key(tr, tc);
        if (create.has(tk)) continue;
        if (!hit.has(tk)) hit.set(tk, [tr, tc]);
        const t = g[tr][tc];
        if (t && t.special && !t.lock && !fired.has(tk)) queue.push([tr, tc]);
      }
    }
    return activated;
  }

  // ---- boosters ----
  // Hammer: smashes one cell. A crate breaks at once, vines go with the fruit,
  // a special tile goes off. Returns a step for applyStep, or null.
  function hammerStep(g, r, c) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS || isHole(g, r, c)) return null;
    const t = g[r][c];
    if (!t) return null;
    if (t.crate) t.crate = 1;
    if (t.lock) t.lock = false;
    const hit = new Map([[r * COLS + c, [r, c]]]);
    const activated = chain(g, hit, new Map());
    return { hit: [...hit.values()], matched: [], create: [], activated: activated };
  }

  function canSwap(g, r1, c1, r2, c2) {
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return false;
    for (const [r, c] of [[r1, c1], [r2, c2]]) {
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS || isHole(g, r, c)) return false;
      const t = g[r][c];
      if (!t || t.crate || t.lock) return false;
    }
    return true;
  }
  function swap(g, r1, c1, r2, c2) {
    const a = g[r1][c1];
    g[r1][c1] = g[r2][c2];
    g[r2][c2] = a;
  }

  // Shuffle: moves the free tiles (not crates, not in vines) to new places so that
  // nothing matches right away. Returns [{ tile, r, c }] for the tiles that moved.
  function shuffle(g, rand) {
    rand = rand || Math.random;
    const cells = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const t = g[r][c];
      if (t && !t.crate && !t.lock && !isHole(g, r, c)) cells.push([r, c]);
    }
    const tiles = cells.map(([r, c]) => g[r][c]);
    for (let tries = 0; tries < 200; tries++) {
      for (let i = tiles.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const x = tiles[i]; tiles[i] = tiles[j]; tiles[j] = x;
      }
      cells.forEach(([r, c], i) => { g[r][c] = tiles[i]; });
      if (!findMatches(g).length) break;
    }
    return cells.map(([r, c]) => ({ tile: g[r][c], r: r, c: c }));
  }

  // Applies a step to the board. Locked tiles lose their vine instead of clearing,
  // crates next to a match (or hit by a special) lose one strength, ice under a
  // matched cell loses one layer. Returns what changed, for animation and goals:
  // { removed: [{r,c,tile}], created: [{r,c,tile}], unlocked: [{r,c,tile}],
  //   crates: [{r,c,tile,broken}], ice: [{r,c,left}], colors: number[], iceCleared, cratesBroken }
  function applyStep(g, step) {
    const out = { removed: [], created: [], unlocked: [], crates: [], ice: [], colors: new Array(8).fill(0), iceCleared: 0, cratesBroken: 0, honeyBroken: 0 };
    const key = (r, c) => r * COLS + c;
    const crateHit = new Set();
    const hitCrate = (r, c) => {
      const t = g[r] && g[r][c];
      if (!t || !t.crate || crateHit.has(key(r, c))) return;
      crateHit.add(key(r, c));
      t.crate--;
      const broken = t.crate <= 0;
      out.crates.push({ r: r, c: c, tile: t, broken: broken });
      if (broken) { g[r][c] = null; if (t.honey) out.honeyBroken++; else out.cratesBroken++; }
    };
    const crackIce = (r, c) => {
      if (g.ice && g.ice[r][c] > 0) {
        g.ice[r][c]--;
        out.ice.push({ r: r, c: c, left: g.ice[r][c] });
        if (g.ice[r][c] === 0) out.iceCleared++;
      }
    };
    const cleared = [];
    for (const [r, c] of step.hit) {
      const t = g[r][c];
      if (!t) continue;
      if (t.crate) { hitCrate(r, c); continue; }
      if (t.lock) { t.lock = false; out.unlocked.push({ r: r, c: c, tile: t }); crackIce(r, c); continue; }
      cleared.push([r, c]);
      out.removed.push({ r: r, c: c, tile: t });
      out.colors[t.color]++;
      g[r][c] = null;
      crackIce(r, c);
    }
    for (const cr of step.create) {
      const t = g[cr.r][cr.c];
      if (!t) continue;
      if (t.special !== cr.special) out.colors[t.color]++;
      t.special = cr.special;
      if (t.lock) { t.lock = false; out.unlocked.push({ r: cr.r, c: cr.c, tile: t }); }
      out.created.push({ r: cr.r, c: cr.c, tile: t });
      crackIce(cr.r, cr.c);
      cleared.push([cr.r, cr.c]);
    }
    // crates next to matched cells
    for (const [r, c] of step.matched) {
      hitCrate(r - 1, c); hitCrate(r + 1, c); hitCrate(r, c - 1); hitCrate(r, c + 1);
    }
    return out;
  }

  // A pivot can turn only if its four cells exist and none is held by a vine.
  function canRotate(g, pc, pr) {
    const cells = [[pr - 1, pc - 1], [pr - 1, pc], [pr, pc], [pr, pc - 1]];
    for (const [r, c] of cells) {
      if (isHole(g, r, c)) return false;
      const t = g[r][c];
      if (t && t.lock) return false;
    }
    return true;
  }

  // Pivot (pc, pr) is a grid corner with 1 <= pc <= COLS-1, 1 <= pr <= ROWS-1.
  // Rotates the four surrounding cells clockwise.
  function rotate(g, pc, pr) {
    const tl = g[pr - 1][pc - 1];
    const tr = g[pr - 1][pc];
    const br = g[pr][pc];
    const bl = g[pr][pc - 1];
    g[pr - 1][pc] = tl;
    g[pr][pc] = tr;
    g[pr][pc - 1] = br;
    g[pr - 1][pc - 1] = bl;
  }

  // Drops tiles into empty cells (passing over holes) and fills the top with new ones.
  // Returns { falls: [{tile, fromR, toR, c}], spawns: [{tile, fromR, toR, c}] }
  // where fromR for spawned tiles is negative (above the board).
  function collapse(g, nColors, rand) {
    rand = rand || Math.random;
    const falls = [];
    const spawns = [];
    for (let c = 0; c < COLS; c++) {
      const cells = [];
      for (let r = 0; r < ROWS; r++) if (!isHole(g, r, c)) cells.push(r);
      let write = cells.length - 1;
      for (let i = cells.length - 1; i >= 0; i--) {
        const r = cells[i];
        const t = g[r][c];
        if (!t) continue;
        const to = cells[write];
        if (r !== to) {
          g[to][c] = t;
          g[r][c] = null;
          falls.push({ tile: t, fromR: r, toR: to, c: c });
        }
        write--;
      }
      const m = write + 1;
      for (let j = 0; j < m; j++) {
        const r = cells[j];
        const t = makeTile(randColor(nColors, rand));
        g[r][c] = t;
        spawns.push({ tile: t, fromR: j - m - 0.2, toR: r, c: c });
      }
    }
    return { falls: falls, spawns: spawns };
  }

  function clone(g) {
    const n = g.map((row) => row.map((t) => (t ? Object.assign({}, t) : null)));
    n.hole = g.hole ? g.hole.map((row) => row.slice()) : grid2(false);
    n.ice = g.ice ? g.ice.map((row) => row.slice()) : grid2(0);
    return n;
  }

  function countIce(g) {
    let n = 0;
    if (g.ice) for (const row of g.ice) for (const v of row) if (v > 0) n++;
    return n;
  }
  function countCrates(g) {
    let n = 0;
    for (const row of g) for (const t of row) if (t && t.crate && !t.honey) n++;
    return n;
  }
  function countHoney(g) {
    let n = 0;
    for (const row of g) for (const t of row) if (t && t.honey) n++;
    return n;
  }
  // Honey takes over one plain fruit next to it. Returns { r, c, tile, old } or null.
  function spreadHoney(g, rand) {
    rand = rand || Math.random;
    const opts = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const t = g[r][c];
      if (!t || !t.honey) continue;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS || isHole(g, rr, cc)) continue;
        const n = g[rr][cc];
        if (n && n.color >= 0 && !n.special && !n.lock) opts.push([rr, cc]);
      }
    }
    if (!opts.length) return null;
    const [r, c] = opts[Math.floor(rand() * opts.length)];
    const old = g[r][c];
    const tile = { id: nextId++, color: -1, crate: 1, honey: true };
    g[r][c] = tile;
    return { r, c, tile, old };
  }

  // Applies a move and resolves all cascades without animation.
  // Returns { colors: number[], iceCleared, cratesBroken, cascades }.
  function simulateMove(g, pc, pr, nColors, rand) {
    rotate(g, pc, pr);
    const res = { colors: new Array(8).fill(0), iceCleared: 0, cratesBroken: 0, honeyBroken: 0, cascades: 0 };
    let prefer = new Set([(pr - 1) * COLS + pc - 1, (pr - 1) * COLS + pc, pr * COLS + pc, pr * COLS + pc - 1]);
    for (let guard = 0; guard < 60; guard++) {
      const step = resolveStep(g, prefer);
      if (!step) break;
      prefer = null;
      res.cascades++;
      const out = applyStep(g, step);
      for (let k = 0; k < 8; k++) res.colors[k] += out.colors[k];
      res.iceCleared += out.iceCleared;
      res.cratesBroken += out.cratesBroken;
      res.honeyBroken += out.honeyBroken;
      collapse(g, nColors, rand);
    }
    return res;
  }

  // Quick score of a move for hints and the test bot: how much of what the
  // level still needs would the first match of this move take.
  function moveValue(g, pc, pr, need) {
    const n = clone(g);
    rotate(n, pc, pr);
    const step = resolveStep(n, null);
    if (!step) return 0;
    let s = 0;
    for (const [r, c] of step.matched) {
      const t = n[r][c];
      s += need[t.color] > 0 ? 3 : 1;
      if (n.ice[r][c] > 0 && need.ice > 0) s += 4;
      if (t.lock) s += 2;
    }
    if (need.crate > 0 || need.honey > 0) {
      for (const [r, c] of step.matched) {
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const t = n[r + dr] && n[r + dr][c + dc];
          if (t && t.crate) s += t.honey ? (need.honey > 0 ? 5 : 0) : (need.crate > 0 ? 4 : 0);
        }
      }
    }
    s += step.create.length * 3 + step.activated.length * 4;
    return s;
  }

  // True if turning this pivot makes at least one match (a real move).
  function isMatchMove(g, pc, pr) {
    if (!canRotate(g, pc, pr)) return false;
    const n = clone(g);
    rotate(n, pc, pr);
    return !!resolveStep(n, null);
  }
  function hasMove(g) {
    for (let pr = 1; pr < ROWS; pr++) for (let pc = 1; pc < COLS; pc++) if (isMatchMove(g, pc, pr)) return true;
    return false;
  }
  // Shuffles a stuck board until some turn makes a match. Returns the moved tiles or null.
  function ensureMove(g, rand) {
    if (hasMove(g)) return null;
    let moved = null;
    for (let i = 0; i < 30; i++) {
      moved = shuffle(g, rand);
      if (hasMove(g)) break;
    }
    return moved;
  }

  // 1 to 3 stars from the share of moves left when the goals are met.
  function starsFor(movesLeft, moves) {
    if (movesLeft >= moves * 0.3) return 3;
    if (movesLeft >= moves * 0.12) return 2;
    return 1;
  }

  const api = {
    COLS, ROWS, seeded, newBoard, findMatches, findRuns, resolveStep, applyStep, specialTargets,
    canRotate, rotate, collapse, hammerStep, canSwap, swap, shuffle, clone, simulateMove, moveValue, countIce, countCrates, countHoney, spreadHoney, starsFor, isMatchMove, hasMove, ensureMove,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SpinletLogic = api;
})(this);
