/* Spinlet core logic: pure functions, no DOM. Works in the browser and in Node. */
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

  // A board with no ready-made matches.
  function newBoard(nColors, rand) {
    rand = rand || Math.random;
    const g = [];
    for (let r = 0; r < ROWS; r++) {
      g.push(new Array(COLS).fill(null));
      for (let c = 0; c < COLS; c++) {
        let color;
        let guard = 0;
        do {
          color = randColor(nColors, rand);
          g[r][c] = makeTile(color);
          guard++;
        } while (guard < 50 && wouldMatchAt(g, r, c));
      }
    }
    return g;
  }

  function same(g, r1, c1, r2, c2) {
    const a = g[r1] && g[r1][c1];
    const b = g[r2] && g[r2][c2];
    return !!(a && b && a.color === b.color);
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
        if (c - start >= 3 && g[r][start]) {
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
        if (r - start >= 3 && g[start][c]) {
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
        if (g[r][c] && same(g, r, c, r, c + 1) && same(g, r, c, r + 1, c) && same(g, r, c, r + 1, c + 1)) {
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

  // Cells a special tile hits when it goes off.
  function specialTargets(g, r, c, tile) {
    const out = [];
    if (tile.special === 'row') for (let k = 0; k < COLS; k++) out.push([r, k]);
    else if (tile.special === 'col') for (let k = 0; k < ROWS; k++) out.push([k, c]);
    else if (tile.special === 'bomb') {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr, cc = c + dc;
        if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) out.push([rr, cc]);
      }
    } else if (tile.special === 'rainbow') {
      for (let rr = 0; rr < ROWS; rr++) for (let cc = 0; cc < COLS; cc++) {
        const t = g[rr][cc];
        if (t && t.color === tile.color) out.push([rr, cc]);
      }
    }
    return out;
  }

  // One clearing step. Works out which tiles clear, which new special tiles
  // appear (4 in a line: rocket, L/T shape: bomb, 5 in a line: rainbow) and
  // which existing specials go off, chaining into each other.
  // prefer: Set of r*COLS+c keys where new specials should appear (the moved tiles).
  // Returns null when nothing matches, else
  // { clear: [[r, c]], create: [{ r, c, special }], activated: [{ r, c, special, color, targets }] }.
  function resolveStep(g, prefer) {
    const runs = findRuns(g);
    const squares = findSquares(g);
    if (!runs.length && !squares.length) return null;
    const key = (r, c) => r * COLS + c;
    const clear = new Map();
    runs.forEach((run) => run.cells.forEach(([r, c]) => clear.set(key(r, c), [r, c])));
    squares.forEach((sq) => sq.forEach(([r, c]) => clear.set(key(r, c), [r, c])));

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

    // Chain reactions from specials caught in the clear.
    const activated = [];
    const fired = new Set();
    const queue = [];
    for (const [k, [r, c]] of clear) if (g[r][c] && g[r][c].special) queue.push([r, c]);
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
        if (!clear.has(tk)) clear.set(tk, [tr, tc]);
        const t = g[tr][tc];
        if (t && t.special && !fired.has(tk)) queue.push([tr, tc]);
      }
    }
    for (const k of create.keys()) clear.delete(k);
    return { clear: [...clear.values()], create: [...create.values()], activated: activated };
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

  // Drops tiles into empty cells and fills the top with new ones.
  // Returns { falls: [{tile, fromR, toR, c}], spawns: [{tile, fromR, toR, c}] }
  // where fromR for spawned tiles is negative (above the board).
  function collapse(g, nColors, rand) {
    rand = rand || Math.random;
    const falls = [];
    const spawns = [];
    for (let c = 0; c < COLS; c++) {
      let write = ROWS - 1;
      for (let r = ROWS - 1; r >= 0; r--) {
        const t = g[r][c];
        if (!t) continue;
        if (r !== write) {
          g[write][c] = t;
          g[r][c] = null;
          falls.push({ tile: t, fromR: r, toR: write, c: c });
        }
        write--;
      }
      const missing = write + 1;
      for (let r = write; r >= 0; r--) {
        const t = makeTile(randColor(nColors, rand));
        g[r][c] = t;
        spawns.push({ tile: t, fromR: r - missing, toR: r, c: c });
      }
    }
    return { falls: falls, spawns: spawns };
  }

  function clone(g) {
    return g.map((row) => row.map((t) => (t ? { id: t.id, color: t.color, special: t.special } : null)));
  }

  // Applies a move and resolves all cascades without animation.
  // Returns { cleared: number[] per color, total, cascades }.
  function simulateMove(g, pc, pr, nColors, rand) {
    rotate(g, pc, pr);
    const cleared = new Array(8).fill(0);
    let total = 0;
    let cascades = 0;
    let prefer = new Set([(pr - 1) * COLS + pc - 1, (pr - 1) * COLS + pc, pr * COLS + pc, pr * COLS + pc - 1]);
    for (;;) {
      const step = resolveStep(g, prefer);
      if (!step) break;
      prefer = null;
      cascades++;
      for (const [r, c] of step.clear) {
        if (!g[r][c]) continue;
        cleared[g[r][c].color]++;
        g[r][c] = null;
        total++;
      }
      for (const cr of step.create) {
        const t = g[cr.r][cr.c];
        if (t.special !== cr.special) cleared[t.color]++;
        t.special = cr.special;
      }
      collapse(g, nColors, rand);
    }
    return { cleared: cleared, total: total, cascades: cascades };
  }

  // 1 to 3 stars from the share of moves left when the goals are met.
  function starsFor(movesLeft, moves) {
    if (movesLeft >= moves * 0.3) return 3;
    if (movesLeft >= moves * 0.12) return 2;
    return 1;
  }

  const api = { COLS, ROWS, newBoard, findMatches, findRuns, resolveStep, specialTargets, rotate, collapse, clone, simulateMove, starsFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SpinletLogic = api;
})(this);
