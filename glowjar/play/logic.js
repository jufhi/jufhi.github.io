/* Glowjar game rules. Pure functions, no DOM: used by the game, the level
   generator and the level checker (Node). */
(function (root) {
  'use strict';

  // Level format: { c: capacity, j: ["abcd", "ABcd", ""], l: {jarIndex: jarsToSeal}, k: {jarIndex: color}, m: moveLimit, p: par }
  // Lowercase letter = awake firefly of that color, uppercase = sleeping (color hidden).
  // Strings go bottom -> top. l: jar covered by a leaf until that many jars are sealed.
  function parse(lv) {
    const jars = lv.j.map((s, i) => {
      const c = [], h = [];
      for (const ch of s) {
        const lo = ch.toLowerCase();
        c.push(lo.charCodeAt(0) - 97);
        h.push(ch !== lo);
      }
      // the top firefly is always awake
      if (h.length) h[h.length - 1] = false;
      const jar = { c, h, lock: (lv.l && lv.l[i]) || 0 };
      // k: a tinted jar that only lets in fireflies of one color
      if (lv.k && lv.k[i] != null) jar.t = lv.k[i];
      return jar;
    });
    return { cap: lv.c || 4, jars };
  }

  function clone(s) {
    return { cap: s.cap, jars: s.jars.map((j) => { const o = { c: j.c.slice(), h: j.h.slice(), lock: j.lock }; if (j.t != null) o.t = j.t; return o; }) };
  }

  function isFullMono(s, j) {
    const c = j.c;
    if (c.length !== s.cap) return false;
    for (let k = 1; k < c.length; k++) if (c[k] !== c[0]) return false;
    return true;
  }
  function sealedCount(s) {
    let n = 0;
    for (const j of s.jars) if (isFullMono(s, j)) n++;
    return n;
  }
  function isSealed(s, i) { return isFullMono(s, s.jars[i]); }
  function isLocked(s, i, sealed) {
    const j = s.jars[i];
    if (!j.lock) return false;
    return (sealed === undefined ? sealedCount(s) : sealed) < j.lock;
  }

  // Size of the awake same-color run on top of a jar.
  function topRun(j) {
    const n = j.c.length;
    if (!n) return 0;
    const t = j.c[n - 1];
    let k = 1;
    while (k < n && j.c[n - 1 - k] === t && !j.h[n - 1 - k]) k++;
    return k;
  }

  // How many fireflies would move from jar a to jar b (0 = not allowed).
  function moveCount(s, a, b, sealed) {
    if (a === b) return 0;
    if (sealed === undefined) sealed = sealedCount(s);
    const A = s.jars[a], B = s.jars[b];
    if (!A.c.length || isLocked(s, a, sealed) || isLocked(s, b, sealed)) return 0;
    if (isFullMono(s, A)) return 0;
    const space = s.cap - B.c.length;
    if (space <= 0) return 0;
    if (B.c.length && B.c[B.c.length - 1] !== A.c[A.c.length - 1]) return 0;
    if (B.t != null && B.t !== A.c[A.c.length - 1]) return 0;
    return Math.min(topRun(A), space);
  }

  // Returns { state, n, revealed: [jar], sealed: bool, unlocked: [jar] } or null.
  function move(s, a, b) {
    const before = sealedCount(s);
    const n = moveCount(s, a, b, before);
    if (!n) return null;
    const t = clone(s);
    const A = t.jars[a], B = t.jars[b];
    for (let k = 0; k < n; k++) { B.c.push(A.c.pop()); A.h.pop(); B.h.push(false); }
    const revealed = [];
    if (A.h.length && A.h[A.h.length - 1]) { A.h[A.h.length - 1] = false; revealed.push(a); }
    const after = sealedCount(t);
    const unlocked = [];
    if (after > before) {
      t.jars.forEach((j, i) => {
        if (j.lock && j.lock > before && j.lock <= after) {
          unlocked.push(i);
          if (j.h.length && j.h[j.h.length - 1]) j.h[j.h.length - 1] = false;
        }
      });
    }
    return { state: t, n, revealed, sealed: after > before, unlocked };
  }

  function legalMoves(s) {
    const sealed = sealedCount(s);
    const out = [];
    for (let a = 0; a < s.jars.length; a++) {
      for (let b = 0; b < s.jars.length; b++) {
        const n = moveCount(s, a, b, sealed);
        if (n) out.push([a, b, n]);
      }
    }
    return out;
  }

  // A move that achieves nothing: a whole single-color jar poured into an empty one.
  function isPointless(s, m) {
    const A = s.jars[m[0]], B = s.jars[m[1]];
    if (B.c.length) return false;
    for (let k = 1; k < A.c.length; k++) if (A.c[k] !== A.c[0]) return false;
    return true;
  }

  function isWon(s) {
    const sealed = sealedCount(s);
    for (let i = 0; i < s.jars.length; i++) {
      const j = s.jars[i];
      if (!j.c.length) continue;
      if (!isFullMono(s, j)) return false;
    }
    return sealed > 0 || s.jars.every((j) => !j.c.length);
  }

  function key(s) {
    const sealed = sealedCount(s);
    const open = [], locked = [];
    s.jars.forEach((j, i) => {
      const str = (j.t != null ? '#' + j.t + ':' : '') + String.fromCharCode.apply(null, j.c.map((x) => x + 97));
      if (isLocked(s, i, sealed)) locked.push(i + ':' + str); else open.push(str);
    });
    open.sort();
    return open.join(',') + '|' + locked.join(',');
  }

  // Estimate of the moves still needed.
  function heuristic(s) {
    let h = 0;
    const bottoms = {};
    for (const j of s.jars) {
      const c = j.c;
      if (!c.length) continue;
      let run = 1;
      while (run < c.length && c[run] === c[0]) run++;
      // every color break above the bottom run needs at least one move
      let breaks = 0;
      for (let k = run; k < c.length; k++) if (k === run || c[k] !== c[k - 1]) breaks++;
      h += breaks;
      bottoms[c[0]] = (bottoms[c[0]] || 0) + 1;
    }
    for (const k in bottoms) h += bottoms[k] - 1;
    return h;
  }

  // Weighted best-first search. Returns a list of [from, to] moves, or null if no
  // solution was found within maxNodes (null with .exhausted=true means proven unsolvable).
  function solve(s0, opts) {
    opts = opts || {};
    const maxNodes = opts.maxNodes || 200000;
    const w = opts.weight || 2;
    const start = { s: s0, g: 0, parent: null, m: null };
    const seen = new Map();
    seen.set(key(s0), 0);
    // binary heap on f
    const heap = [];
    function push(n) {
      heap.push(n);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p].f <= heap[i].f) break;
        [heap[p], heap[i]] = [heap[i], heap[p]]; i = p;
      }
    }
    function pop() {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1, r = l + 1;
          let m = i;
          if (l < heap.length && heap[l].f < heap[m].f) m = l;
          if (r < heap.length && heap[r].f < heap[m].f) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
        }
      }
      return top;
    }
    start.f = w * heuristic(s0);
    push(start);
    let nodes = 0;
    while (heap.length) {
      const n = pop();
      if (isWon(n.s)) {
        const path = [];
        for (let x = n; x.parent; x = x.parent) path.push(x.m);
        path.reverse();
        path.nodes = nodes;
        return path;
      }
      if (++nodes > maxNodes) return null;
      for (const m of legalMoves(n.s)) {
        if (isPointless(n.s, m)) continue;
        const r = move(n.s, m[0], m[1]);
        const k = key(r.state);
        const g = n.g + 1;
        const old = seen.get(k);
        if (old !== undefined && old <= g) continue;
        seen.set(k, g);
        push({ s: r.state, g, parent: n, m: [m[0], m[1]], f: g + w * heuristic(r.state) });
      }
    }
    return null;
  }

  // Proven-unsolvable check: exhaustive search (small boards only).
  function unsolvable(s0, maxNodes) {
    const seen = new Set([key(s0)]);
    const stack = [s0];
    let nodes = 0;
    while (stack.length) {
      const s = stack.pop();
      if (isWon(s)) return false;
      if (++nodes > (maxNodes || 300000)) return null;
      for (const m of legalMoves(s)) {
        if (isPointless(s, m)) continue;
        const t = move(s, m[0], m[1]).state;
        const k = key(t);
        if (seen.has(k)) continue;
        seen.add(k);
        stack.push(t);
      }
    }
    return true;
  }

  const api = { parse, clone, move, moveCount, legalMoves, isPointless, isWon, isSealed, isLocked, sealedCount, topRun, solve, unsolvable, heuristic, key };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GlowLogic = api;
})(this);
