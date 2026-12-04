// Quick checks of the rules: node frostfit/tools/test-logic.js
'use strict';
const assert = require('assert');
const L = require('../play/logic.js');
const LV = require('../play/levels.js');

// A full row clears and frees its fish.
let b = L.boardFromRows(['........', '........', '........', '........', '........', '........', '........', 'aaaF.aaa']);
let r = L.place(b, [[0, 0]], 7, 4, 2);
assert.deepStrictEqual(r.rows, [7]); assert.strictEqual(r.fish.length, 1); assert.strictEqual(L.filledCount(b), 0);
assert.strictEqual(r.points, 1 + 10 + 300, 'one cell + one line + board clear');

// Thick ice cracks first, then clears.
b = L.boardFromRows(['........', '........', '........', '........', '........', '........', '........', 'aaaT.aaa']);
r = L.place(b, [[0, 0]], 7, 4, 2);
assert.strictEqual(r.cracked.length, 1); assert.strictEqual(L.filledCount(b), 1);

// Rocks stay and count as filled.
b = L.boardFromRows(['........', '........', '........', '........', '........', '........', '........', 'aaa#.aaa']);
r = L.place(b, [[0, 0]], 7, 4, 2);
assert.strictEqual(r.lines, 1); assert.strictEqual(L.filledCount(b), 1); assert.ok(r.allClear);

// Two lines at once and combos.
assert.strictEqual(L.linePoints(2), 30);
b = L.boardFromRows(['........', '........', '........', '........', '........', '........', 'aaaa.aaa', 'aaaa.aaa']);
r = L.place(b, [[0, 0], [1, 0]], 6, 4, 2, { streak: 2, miss: 0 });
assert.strictEqual(r.lines, 2); assert.strictEqual(r.streak, 3);

// The streak survives two misses and resets on the third.
let c = { streak: 2, miss: 0 };
b = L.emptyBoard();
for (let k = 0; k < 2; k++) { c = L.place(b, [[0, 0]], k, 0, 1, c).combo; assert.strictEqual(c.streak, 2); }
c = L.place(b, [[0, 0]], 3, 3, 1, c).combo; assert.strictEqual(c.streak, 0);

// Can't place over blocks or outside.
assert.ok(!L.canPlace(L.boardFromRows(['a.......', '........', '........', '........', '........', '........', '........', '........']), [[0, 0]], 0, 0));
assert.ok(!L.canPlace(L.emptyBoard(), [[0, 0], [0, 1]], 0, 7));

// Trays: three pieces, at least one fits.
const rand = L.rng(5);
for (let k = 0; k < 200; k++) {
  const bb = L.emptyBoard();
  for (let i = 0; i < 64; i++) if (rand() < 0.5) bb.color[i] = 1;
  const t = L.makeTray(bb, rand, 2, 0.3);
  assert.strictEqual(t.length, 3);
  if (L.SHAPES.some((s) => L.fits(bb, s.cells))) assert.ok(t.some((x) => L.fits(bb, x)));
}

// Levels: 100, valid boards, no full line at start, fish levels have fish.
assert.strictEqual(LV.LEVELS.length, 100);
LV.LEVELS.forEach((lv, i) => {
  assert.strictEqual(lv.board.length, 8, 'level ' + (i + 1));
  lv.board.forEach((row) => assert.ok(/^[.a-gFTXB#]{8}$/.test(row), 'level ' + (i + 1) + ' row ' + row));
  const bb = L.boardFromRows(lv.board);
  for (let k = 0; k < 8; k++) {
    let row = true, col = true;
    for (let j = 0; j < 8; j++) { if (!bb.color[k * 8 + j]) row = false; if (!bb.color[j * 8 + k]) col = false; }
    assert.ok(!row && !col, 'full line in level ' + (i + 1));
  }
  if (lv.goal === 'fish') assert.ok(L.countFish(bb) > 0); else assert.ok(lv.target > 0);
  assert.ok(lv.par > 0);
});
assert.strictEqual(L.stars(10, 10), 3); assert.strictEqual(L.stars(10, 14), 2); assert.strictEqual(L.stars(10, 15), 1);
console.log('all logic checks passed');

// Ice bombs tick per piece and go off at 0; clearing their line defuses them.
{
  const bb = L.boardFromRows(['B.......', '........', '........', '........', '........', '........', '........', '........'], L.rng(1), 2);
  assert.strictEqual(bb.timer[0], 2);
  let r = L.place(bb, [[0, 0]], 7, 7, 1);
  assert.strictEqual(r.boom, -1); assert.strictEqual(bb.timer[0], 1);
  r = L.place(bb, [[0, 0]], 7, 6, 1);
  assert.strictEqual(r.boom, 0);
  const b2 = L.boardFromRows(['Baaaaaa.', '........', '........', '........', '........', '........', '........', '........'], L.rng(1), 2);
  r = L.place(b2, [[0, 0]], 0, 7, 1);
  assert.deepStrictEqual(r.defused, [0]); assert.strictEqual(r.boom, -1); assert.strictEqual(L.countBombs(b2), 0);
  const b3 = L.emptyBoard(); assert.ok(L.snowfall(b3, L.rng(3)) >= 0); assert.strictEqual(L.filledCount(b3), 1);
}
console.log('bomb checks passed');
