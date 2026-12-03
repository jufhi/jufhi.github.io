/* Level list. goals: { colorIndex: count to collect }. */
(function (root) {
  const LEVELS = [
    { moves: 15, colors: 4, goals: { 0: 20 } },
    { moves: 18, colors: 4, goals: { 1: 20, 3: 15 } },
    { moves: 20, colors: 5, goals: { 2: 20 } },
    { moves: 20, colors: 5, goals: { 0: 15, 4: 15 } },
    { moves: 22, colors: 5, goals: { 1: 20, 2: 20 } },
    { moves: 21, colors: 5, goals: { 3: 30 } },
    { moves: 22, colors: 6, goals: { 0: 20, 5: 15 } },
    { moves: 23, colors: 6, goals: { 1: 20, 3: 20, 4: 15 } },
    { moves: 24, colors: 6, goals: { 2: 25, 5: 20 } },
    { moves: 27, colors: 6, goals: { 0: 25, 1: 25, 3: 25 } },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;
  else root.SpinletLevels = LEVELS;
})(this);
