/* Checks every level in play/levels.js: valid, solvable (solver finds a full solution),
   and rated by the casual-player bot. Run: node glowjar/tools/check-levels.js */
'use strict';
const L = require('../play/logic.js');
const LEVELS = require('../play/levels.js');
const { winRate } = require('./bot.js');

let bad = 0;
const rows = [];
LEVELS.forEach((lv, idx) => {
  const n = idx + 1;
  const problems = [];
  const s = L.parse(lv);
  const counts = {};
  s.jars.forEach((j) => j.c.forEach((c) => { counts[c] = (counts[c] || 0) + 1; }));
  for (const c in counts) if (counts[c] !== s.cap) problems.push('color ' + c + ' has ' + counts[c]);
  if (s.jars.length > 14) problems.push('too many jars');
  if (s.jars.some((j) => j.c.length > s.cap)) problems.push('overfull jar');
  if (L.isWon(s)) problems.push('already solved');
  if (lv.m && lv.m < lv.p) problems.push('move limit below par');
  if (s.jars.some((j, i) => L.isSealed(s, i))) problems.push('starts with a closed jar');
  const sol = L.solve(s, { maxNodes: 300000 }) || L.solve(s, { maxNodes: 300000, weight: 4 });
  if (!sol) problems.push('NOT SOLVABLE');
  else {
    // replay the solution with the real rules
    let t = s;
    for (const [a, b] of sol) { const r = L.move(t, a, b); if (!r) { problems.push('bad replay'); break; } t = r.state; }
    if (!L.isWon(t)) problems.push('replay does not win');
  }
  const wr = winRate(lv, 60, 999 + n);
  if (problems.length) bad++;
  rows.push({ n, colors: Object.keys(counts).length, jars: s.jars.length, cap: s.cap, sol: sol ? sol.length : -1, par: lv.p, bot: wr.rate, hard: !!lv.h, problems });
});

const pct = (x) => Math.round(x * 100) + '%';
for (let ch = 0; ch < LEVELS.length / 20; ch++) {
  const r = rows.slice(ch * 20, ch * 20 + 20);
  const avg = r.reduce((a, x) => a + x.bot, 0) / r.length;
  const min = Math.min(...r.map((x) => x.bot));
  console.log('Chapter ' + (ch + 1) + ': levels ' + r[0].n + '-' + r[r.length - 1].n + ', bot wins avg ' + pct(avg) + ', hardest ' + pct(min) +
    ', colors ' + Math.min(...r.map((x) => x.colors)) + '-' + Math.max(...r.map((x) => x.colors)));
}
rows.filter((x) => x.problems.length).forEach((x) => console.log('Level ' + x.n + ': ' + x.problems.join(', ')));
console.log(bad ? bad + ' level(s) with problems' : 'All ' + LEVELS.length + ' levels are valid and solvable.');
process.exit(bad ? 1 : 0);
