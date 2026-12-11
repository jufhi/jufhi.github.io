/* Tide Pairs: pure game logic (no DOM). Works in the browser and in Node.
   Board cells: EMPTY (-1), ROCK (-2) or a tile type (0..N-1).
   A pair can be removed when both tiles show the same creature and a line with at most
   two turns joins them through empty cells (the line may go round the outside of the board).
   Puffers: fuse[i] > 0 is a tile with a countdown. Every cleared pair counts it down; clear the
   puffer before it reaches 0 or it pops and the level is lost.
   Changing tide: with tideEvery = N the current turns to the next direction every N pairs. */
(function (root) {
  'use strict';

  const EMPTY = -1;
  const ROCK = -2;

  // ---- seeded random ----
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return function () {
      s += 0x6D2B79F5;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffleArr(a, rand) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // ---- board ----
  // b = { rows, cols, cells: Int16Array-like array, cover: array of 0/1, gravity }
  function makeBoard(rows, cols, gravity) {
    const n = rows * cols;
    return { rows, cols, gravity: gravity || 'none', cells: new Array(n).fill(EMPTY), cover: new Array(n).fill(0), fuse: new Array(n).fill(0), tideEvery: 0, pairs: 0 };
  }
  function clone(b) {
    return { rows: b.rows, cols: b.cols, gravity: b.gravity, cells: b.cells.slice(), cover: b.cover.slice(), fuse: b.fuse.slice(), tideEvery: b.tideEvery, pairs: b.pairs };
  }
  const TIDE = ['down', 'left', 'up', 'right'];
  function nextTide(g) { const k = TIDE.indexOf(g); return TIDE[(k + 1) % 4]; }
  function at(b, r, c) {
    if (r < 0 || c < 0 || r >= b.rows || c >= b.cols) return EMPTY; // the outside lane is open
    return b.cells[r * b.cols + c];
  }
  function isTile(v) { return v >= 0; }
  function tilesLeft(b) { let n = 0; for (const v of b.cells) if (v >= 0) n++; return n; }
  function selectable(b, i) { return b.cells[i] >= 0 && !b.cover[i]; }

  // ---- path with at most two turns ----
  // Returns the corner points [[r,c], ...] from a to b, or null.
  const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];
  function findPath(b, i1, i2) {
    if (i1 === i2) return null;
    const R = b.rows, C = b.cols;
    const r1 = Math.floor(i1 / C), c1 = i1 % C, r2 = Math.floor(i2 / C), c2 = i2 % C;
    // BFS over (cell, dir) layered by number of turns, on the board grown by one lane.
    const W = C + 2, H = R + 2;
    const best = new Array(W * H * 4).fill(9);
    const prev = new Array(W * H * 4).fill(-1);
    let frontier = [];
    for (let d = 0; d < 4; d++) {
      // walk straight from the start
      let r = r1 + DIRS[d][0], c = c1 + DIRS[d][1];
      let last = -1;
      while (r >= -1 && c >= -1 && r <= R && c <= C) {
        const k = ((r + 1) * W + (c + 1)) * 4 + d;
        if (r === r2 && c === c2) return [[r1, c1], [r2, c2]];
        if (at(b, r, c) !== EMPTY) break;
        best[k] = 0; prev[k] = last; last = k;
        frontier.push(k);
        r += DIRS[d][0]; c += DIRS[d][1];
      }
    }
    for (let turns = 1; turns <= 2; turns++) {
      const next = [];
      for (const k of frontier) {
        const d0 = k % 4, cell = (k - d0) / 4;
        const cr = Math.floor(cell / W) - 1, cc = (cell % W) - 1;
        for (let d = 0; d < 4; d++) {
          if (d === d0 || d === (d0 + 2) % 4) continue;
          let r = cr + DIRS[d][0], c = cc + DIRS[d][1];
          let last = k;
          while (r >= -1 && c >= -1 && r <= R && c <= C) {
            if (r === r2 && c === c2) {
              // rebuild corners
              const pts = [[r2, c2]];
              let cur = last, curDir = d;
              while (cur !== -1) {
                const dd = cur % 4, ce = (cur - dd) / 4;
                if (dd !== curDir) { pts.push([Math.floor(ce / W) - 1, (ce % W) - 1]); }
                // the corner cell is where direction changes: record the cell we turned at
                curDir = dd;
                cur = prev[cur];
              }
              pts.push([r1, c1]);
              return simplify(pts.reverse());
            }
            if (at(b, r, c) !== EMPTY) break;
            const nk = ((r + 1) * W + (c + 1)) * 4 + d;
            if (best[nk] <= turns) break;
            best[nk] = turns; prev[nk] = last; last = nk;
            next.push(nk);
            r += DIRS[d][0]; c += DIRS[d][1];
          }
        }
      }
      frontier = next;
    }
    return null;
  }
  // Keep only start, corners and end.
  function simplify(pts) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = out[out.length - 1], m = pts[i], n = pts[i + 1];
      const col1 = (a[0] === m[0] && m[0] === n[0]) || (a[1] === m[1] && m[1] === n[1]);
      if (!col1) out.push(m);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  function canMatch(b, i1, i2) {
    if (!selectable(b, i1) || !selectable(b, i2)) return null;
    if (b.cells[i1] !== b.cells[i2]) return null;
    return findPath(b, i1, i2);
  }

  // ---- all available pairs ----
  function allPairs(b, limit) {
    const byType = new Map();
    for (let i = 0; i < b.cells.length; i++) {
      if (!selectable(b, i)) continue;
      const v = b.cells[i];
      if (!byType.has(v)) byType.set(v, []);
      byType.get(v).push(i);
    }
    const out = [];
    for (const list of byType.values()) {
      for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) {
        if (findPath(b, list[x], list[y])) { out.push([list[x], list[y]]); if (limit && out.length >= limit) return out; }
      }
    }
    return out;
  }
  function findPair(b) { const p = allPairs(b, 1); return p.length ? p[0] : null; }

  // ---- remove a pair: clear, open neighbouring shells, then apply gravity ----
  // Returns { opened: [cells], moves: [[from,to], ...], popped: cell or -1, turned: bool }
  function removePair(b, i1, i2) {
    b.cells[i1] = EMPTY; b.cells[i2] = EMPTY;
    b.cover[i1] = 0; b.cover[i2] = 0;
    b.fuse[i1] = 0; b.fuse[i2] = 0;
    b.pairs++;
    let popped = -1;
    for (let i = 0; i < b.fuse.length; i++) if (b.fuse[i] > 0) { b.fuse[i]--; if (b.fuse[i] === 0) { b.fuse[i] = -1; popped = 1; } }
    let turned = false;
    if (b.tideEvery && b.pairs % b.tideEvery === 0) { b.gravity = nextTide(b.gravity); turned = true; }
    const opened = [];
    for (const i of [i1, i2]) {
      const r = Math.floor(i / b.cols), c = i % b.cols;
      for (const [dr, dc] of DIRS) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= b.rows || cc >= b.cols) continue;
        const j = rr * b.cols + cc;
        if (b.cover[j] && b.cells[j] >= 0) { b.cover[j] = 0; opened.push(j); }
      }
    }
    const moves = applyGravity(b);
    if (popped >= 0) { // a popped puffer is marked -1 so we can find it after the tiles drift
      popped = -1;
      for (let i = 0; i < b.fuse.length; i++) if (b.fuse[i] < 0) { if (popped < 0) popped = i; b.fuse[i] = 0; }
    }
    return { opened, moves, popped, turned };
  }

  // Slide tiles toward the gravity direction. Rocks stay and split lines into segments.
  function applyGravity(b) {
    const g = b.gravity;
    if (!g || g === 'none') return [];
    const R = b.rows, C = b.cols, moves = [];
    function compact(idxs) { // idxs ordered from the "floor" outward
      let w = 0;
      const seg = [];
      const flush = () => {
        let k = 0;
        for (const i of seg) {
          if (b.cells[i] >= 0) {
            const to = seg[k++];
            if (to !== i) {
              b.cells[to] = b.cells[i]; b.cover[to] = b.cover[i]; b.fuse[to] = b.fuse[i];
              b.cells[i] = EMPTY; b.cover[i] = 0; b.fuse[i] = 0;
              moves.push([i, to]);
            }
          }
        }
        seg.length = 0;
      };
      for (const i of idxs) {
        if (b.cells[i] === ROCK) { flush(); continue; }
        seg.push(i);
      }
      flush();
      return w;
    }
    const col = (c, from, to) => { const a = []; const s = from <= to ? 1 : -1; for (let r = from; r !== to + s; r += s) a.push(r * C + c); return a; };
    const row = (r, from, to) => { const a = []; const s = from <= to ? 1 : -1; for (let c = from; c !== to + s; c += s) a.push(r * C + c); return a; };
    if (g === 'down') for (let c = 0; c < C; c++) compact(col(c, R - 1, 0));
    else if (g === 'up') for (let c = 0; c < C; c++) compact(col(c, 0, R - 1));
    else if (g === 'left') for (let r = 0; r < R; r++) compact(row(r, 0, C - 1));
    else if (g === 'right') for (let r = 0; r < R; r++) compact(row(r, C - 1, 0));
    else if (g === 'apartV') { // top half rises, bottom half sinks
      const h = Math.floor(R / 2);
      for (let c = 0; c < C; c++) { compact(col(c, 0, h - 1)); compact(col(c, R - 1, h)); }
    } else if (g === 'apartH') { // left half to the left, right half to the right
      const h = Math.floor(C / 2);
      for (let r = 0; r < R; r++) { compact(row(r, 0, h - 1)); compact(row(r, C - 1, h)); }
    } else if (g === 'centerV') { // both halves move toward the middle row
      const h = Math.floor(R / 2);
      for (let c = 0; c < C; c++) { compact(col(c, h - 1, 0)); compact(col(c, h, R - 1)); }
    } else if (g === 'centerH') {
      const h = Math.floor(C / 2);
      for (let r = 0; r < R; r++) { compact(row(r, h - 1, 0)); compact(row(r, h, C - 1)); }
    }
    return moves;
  }

  // ---- shuffle remaining tiles (positions and shells stay) ----
  function shuffleBoard(b, rand) {
    const idx = [];
    for (let i = 0; i < b.cells.length; i++) if (b.cells[i] >= 0) idx.push(i);
    const vals = idx.map((i) => b.cells[i]);
    for (let t = 0; t < 60; t++) {
      shuffleArr(vals, rand);
      idx.forEach((i, k) => { b.cells[i] = vals[k]; });
      if (idx.length === 0 || findPair(b)) return true;
    }
    // last resort: open all shells so a move surely exists
    for (const i of idx) b.cover[i] = 0;
    return !!findPair(b);
  }

  // ---- level generation ----
  // spec: { rows, cols, types, gravity, holes: 'none'|..., rocks: n, shells: n, seed }
  function maskFor(spec) {
    const { rows: R, cols: C } = spec;
    const m = new Array(R * C).fill(1);
    const set0 = (r, c) => { if (r >= 0 && c >= 0 && r < R && c < C) m[r * C + c] = 0; };
    const shape = spec.shape || 'full';
    if (shape === 'corners') { set0(0, 0); set0(0, C - 1); set0(R - 1, 0); set0(R - 1, C - 1); }
    else if (shape === 'diamond') {
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const dr = Math.abs(r - (R - 1) / 2) / (R / 2), dc = Math.abs(c - (C - 1) / 2) / (C / 2);
        if (dr + dc > 1.15) set0(r, c);
      }
    } else if (shape === 'hole') {
      const r0 = Math.floor(R / 2) - 1, c0 = Math.floor(C / 2) - 1;
      set0(r0, c0); set0(r0, c0 + 1); set0(r0 + 1, c0); set0(r0 + 1, c0 + 1);
    } else if (shape === 'cross') {
      const kr = Math.max(1, Math.floor(R / 4)), kc = Math.max(1, Math.floor(C / 4));
      for (let r = 0; r < kr; r++) for (let c = 0; c < kc; c++) { set0(r, c); set0(r, C - 1 - c); set0(R - 1 - r, c); set0(R - 1 - r, C - 1 - c); }
    } else if (shape === 'stripes') {
      for (let c = 1; c < C; c += 3) set0(Math.floor(R / 2), c);
    } else if (shape === 'ring') {
      for (let r = 2; r < R - 2; r++) for (let c = 2; c < C - 2; c++) set0(r, c);
    }
    return m;
  }

  function buildLevel(spec) {
    const rand = rng(spec.seed);
    const b = makeBoard(spec.rows, spec.cols, spec.gravity);
    const mask = maskFor(spec);
    let cells = [];
    for (let i = 0; i < mask.length; i++) if (mask[i]) cells.push(i);
    shuffleArr(cells, rand);
    // rocks: avoid the outer ring so the board does not get sealed
    let rocks = spec.rocks || 0;
    const keep = [];
    for (const i of cells) {
      const r = Math.floor(i / spec.cols), c = i % spec.cols;
      if (rocks > 0 && r > 0 && c > 0 && r < spec.rows - 1 && c < spec.cols - 1) { b.cells[i] = ROCK; rocks--; }
      else keep.push(i);
    }
    cells = keep;
    if (cells.length % 2) { cells.pop(); }
    const pairs = cells.length / 2;
    const types = Math.min(spec.types, pairs);
    // spread the creatures as evenly as possible over the pairs
    const vals = [];
    const order = shuffleArr(Array.from({ length: spec.palette || types }, (_, i) => i), rand).slice(0, types);
    for (let p = 0; p < pairs; p++) { const t = order[p % types]; vals.push(t, t); }
    shuffleArr(vals, rand);
    cells.forEach((i, k) => { b.cells[i] = vals[k]; });
    // shells on inner tiles
    let shells = spec.shells || 0;
    const inner = shuffleArr(cells.slice(), rand);
    for (const i of inner) {
      if (shells <= 0) break;
      b.cover[i] = 1; shells--;
    }
    // puffers on open tiles, each with its own countdown
    let puffers = spec.puffers || 0, k = 0;
    for (const i of shuffleArr(cells.filter((j) => !b.cover[j]), rand)) {
      if (puffers <= 0) break;
      b.fuse[i] = (spec.fuse || 10) + k * (spec.fuseStep || 4); puffers--; k++;
    }
    if (spec.tide) { b.tideEvery = spec.tide; if (b.gravity === 'none' || TIDE.indexOf(b.gravity) < 0) b.gravity = 'down'; }
    return b;
  }

  // Turns a compact entry of levels.js into a buildLevel spec.
  function specOf(lv) {
    return { rows: lv.r, cols: lv.c, shape: lv.sh, gravity: lv.g, rocks: lv.rk, shells: lv.sl, types: lv.t, palette: 20, seed: lv.seed,
      puffers: lv.pf || 0, fuse: lv.fu || 0, fuseStep: 4, tide: lv.td || 0 };
  }

  // Randomized greedy play-through. Returns true if the board can be cleared without a shuffle.
  function solve(b0, rand, tries) {
    for (let t = 0; t < (tries || 20); t++) {
      const b = clone(b0);
      let guard = 0;
      let popped = false;
      while (tilesLeft(b) > 0 && guard++ < 1000) {
        const p = allPairs(b);
        if (!p.length) break;
        // a careful player clears an urgent puffer as soon as it can
        const urgent = p.filter(([x, y]) => (b.fuse[x] > 0 && b.fuse[x] <= 3) || (b.fuse[y] > 0 && b.fuse[y] <= 3));
        const pool = urgent.length ? urgent : p;
        const [x, y] = pool[Math.floor(rand() * pool.length)];
        if (removePair(b, x, y).popped >= 0) { popped = true; break; }
      }
      if (popped) continue;
      if (tilesLeft(b) === 0) return true;
    }
    return false;
  }

  const api = { specOf, TIDE, nextTide, EMPTY, ROCK, rng, shuffleArr, makeBoard, clone, at, isTile, tilesLeft, selectable, findPath, canMatch, allPairs, findPair, removePair, applyGravity, shuffleBoard, maskFor, buildLevel, solve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TideLogic = api;
})(this);
