// Fails if any level in play/levels.js cannot be cleared by the random-greedy bot without a shuffle.
'use strict';
const L = require('../play/logic.js');
const { LEVELS } = require('../play/levels.js');
let bad = 0;
LEVELS.forEach((lv, i) => {
  const b = L.buildLevel(L.specOf(lv));
  if (L.tilesLeft(b) % 2 || !L.solve(b, L.rng(lv.seed * 31 + 7), 12)) { console.log('level', i + 1, 'not solvable'); bad++; }
});
console.log(LEVELS.length + ' levels checked, ' + bad + ' problems');
process.exit(bad ? 1 : 0);
