/* A "casual player" bot: plays by looking only at what a person sees (top colors),
   with some randomness and no undo. Its win rate is our difficulty measure. */
'use strict';
const L = require('../play/logic.js');

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function play(level, rand, maxMoves) {
  let s = L.parse(level);
  let last = null;
  const visits = new Map();
  const limited = !!maxMoves;
  maxMoves = maxMoves || 300;
  for (let step = 0; step < maxMoves; step++) {
    if (L.isWon(s)) return { won: true, moves: step };
    const moves = L.legalMoves(s).filter((m) => !L.isPointless(s, m));
    if (!moves.length) return { won: false, moves: step, stuck: true };
    let best = null, bestScore = -1e9;
    for (const m of moves) {
      const A = s.jars[m[0]], B = s.jars[m[1]];
      let sc = rand() * 6;
      const r = L.move(s, m[0], m[1]);
      if (r.sealed) sc += 12;
      if (B.c.length) sc += 4; else sc -= 3;
      if (m[2] === L.topRun(A) && m[2] === A.c.length) sc += 1; // empties a jar
      if (r.revealed.length) sc += 2;
      if (m[2] < L.topRun(A)) sc -= 2; // splits a group
      if (last && last[0] === m[1] && last[1] === m[0]) sc -= 8;
      const v = visits.get(L.key(r.state)) || 0;
      sc -= v * 5;
      if (sc > bestScore) { bestScore = sc; best = r; best.m = m; }
    }
    s = best.state; last = best.m;
    const k = L.key(s);
    const v = (visits.get(k) || 0) + 1;
    visits.set(k, v);
    if (v > 4) return { won: false, moves: step, loop: true };
  }
  if (limited && L.isWon(s)) return { won: true, moves: maxMoves };
  return { won: false, moves: maxMoves, out: limited };
}

function winRate(level, trials, seed) {
  const rand = rng(seed || 12345);
  let w = 0, mv = 0;
  for (let i = 0; i < trials; i++) {
    const r = play(level, rand, level.m || 0);
    if (r.won) { w++; mv += r.moves; }
  }
  return { rate: w / trials, avgMoves: w ? mv / w : 0 };
}

module.exports = { play, winRate, rng };
