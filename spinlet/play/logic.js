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

  // Returns an array of [r, c] cells that are part of a match:
  // 3+ in a row or column, or a 2x2 square of one color.
  function findMatches(g) {
    const hit = [];
    for (let r = 0; r < ROWS; r++) hit.push(new Array(COLS).fill(false));

    for (let r = 0; r < ROWS; r++) {
      let start = 0;
      for (let c = 1; c <= COLS; c++) {
        if (c < COLS && same(g, r, c, r, start)) continue;
        if (c - start >= 3 && g[r][start]) for (let k = start; k < c; k++) hit[r][k] = true;
        start = c;
      }
    }
    for (let c = 0; c < COLS; c++) {
      let start = 0;
      for (let r = 1; r <= ROWS; r++) {
        if (r < ROWS && same(g, r, c, start, c)) continue;
        if (r - start >= 3 && g[start][c]) for (let k = start; k < r; k++) hit[k][c] = true;
        start = r;
      }
    }
    for (let r = 0; r < ROWS - 1; r++) {
      for (let c = 0; c < COLS - 1; c++) {
        if (g[r][c] && same(g, r, c, r, c + 1) && same(g, r, c, r + 1, c) && same(g, r, c, r + 1, c + 1)) {
          hit[r][c] = hit[r][c + 1] = hit[r + 1][c] = hit[r + 1][c + 1] = true;
        }
      }
    }

    const out = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (hit[r][c]) out.push([r, c]);
    return out;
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
    return g.map((row) => row.map((t) => (t ? { id: t.id, color: t.color } : null)));
  }

  // Applies a move and resolves all cascades without animation.
  // Returns { cleared: number[] per color, total, cascades }.
  function simulateMove(g, pc, pr, nColors, rand) {
    rotate(g, pc, pr);
    const cleared = new Array(8).fill(0);
    let total = 0;
    let cascades = 0;
    for (;;) {
      const m = findMatches(g);
      if (!m.length) break;
      cascades++;
      for (const [r, c] of m) {
        cleared[g[r][c].color]++;
        g[r][c] = null;
      }
      total += m.length;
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

  const api = { COLS, ROWS, newBoard, findMatches, rotate, collapse, clone, simulateMove, starsFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SpinletLogic = api;
})(this);
