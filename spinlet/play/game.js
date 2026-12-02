(function () {
  'use strict';
  const L = window.SpinletLogic;
  const LEVELS = window.SpinletLevels;
  const COLS = L.COLS, ROWS = L.ROWS;

  // ---------- text ----------
  const LANG = (navigator.language || 'en').toLowerCase().startsWith('ru') ? 'ru' : 'en';
  const TEXT = {
    en: {
      subtitle: 'Twist & Match Puzzle', level: 'Level', moves: 'moves', map: 'Levels',
      howto: 'Tap between four tiles to twist them clockwise. Line up 3 of a color, or make a 2×2 square, to clear them.',
      tap: 'Tap between four tiles to twist them',
      win: 'Level complete!', lose: 'Out of moves', next: 'Next', retry: 'Try again',
      winText: 'Moves left: ', loseText: 'So close! Give it another try.', allDone: 'You finished every level of the prototype!',
    },
    ru: {
      subtitle: 'Головоломка «Поверни и собери»', level: 'Уровень', moves: 'ходов', map: 'Уровни',
      howto: 'Нажмите между четырьмя фишками, чтобы повернуть их по часовой стрелке. Соберите 3 одного цвета в ряд или квадрат 2×2.',
      tap: 'Нажмите между четырьмя фишками, чтобы повернуть их',
      win: 'Уровень пройден!', lose: 'Ходы закончились', next: 'Дальше', retry: 'Ещё раз',
      winText: 'Осталось ходов: ', loseText: 'Почти получилось! Попробуйте ещё раз.', allDone: 'Вы прошли все уровни прототипа!',
    },
  };
  const t = (k) => TEXT[LANG][k];
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });

  // ---------- tile look ----------
  const COLORS = ['#ff5d73', '#ffc23d', '#3fcf83', '#4d9bff', '#b57bff', '#ff8f3d'];
  function polygon(n, rOuter, rInner, rot) {
    const pts = [];
    const steps = rInner ? n * 2 : n;
    for (let i = 0; i < steps; i++) {
      const r = rInner && i % 2 ? rInner : rOuter;
      const a = rot + (i * Math.PI * 2) / steps;
      pts.push((50 + r * Math.cos(a)).toFixed(1) + ' ' + (50 + r * Math.sin(a)).toFixed(1));
    }
    return 'M' + pts.join(' L') + ' Z';
  }
  const SHAPES = [
    'M50 24 A26 26 0 1 1 49.99 24 Z',
    'M50 18 L80 50 L50 82 L20 50 Z',
    'M28 28 H72 V72 H28 Z',
    'M50 22 L80 74 H20 Z',
    polygon(5, 31, 14, -Math.PI / 2),
    polygon(6, 28, 0, 0),
  ];
  const SHAPE_PATHS = SHAPES.map((d) => new Path2D(d));

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
    return 'rgb(' + ch(n >> 16) + ',' + ch((n >> 8) & 255) + ',' + ch(n & 255) + ')';
  }
  function tileSVG(color) {
    return '<svg viewBox="0 0 100 100"><rect x="4" y="4" width="92" height="92" rx="24" fill="' + COLORS[color] +
      '"/><path d="' + SHAPES[color] + '" fill="#fff" fill-opacity=".9"/></svg>';
  }

  // ---------- save ----------
  const SAVE_KEY = 'spinlet.v1';
  let save = { unlocked: 1, stars: [] };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) save = Object.assign(save, JSON.parse(raw));
  } catch (e) { /* storage unavailable */ }
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  }

  // ---------- screens ----------
  const $ = (id) => document.getElementById(id);
  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
  }
  function renderMenu() {
    const box = $('levels');
    box.innerHTML = '';
    LEVELS.forEach((lv, i) => {
      const b = document.createElement('button');
      b.className = 'lvl' + (i + 1 === save.unlocked ? ' current' : '');
      b.disabled = i + 1 > save.unlocked;
      const s = save.stars[i] || 0;
      b.innerHTML = '<span>' + (i + 1) + '</span><span class="st">' + (s ? '★'.repeat(s) + '☆'.repeat(3 - s) : '') + '</span>';
      b.addEventListener('click', () => startLevel(i));
      box.appendChild(b);
    });
    show('menu');
  }

  // ---------- game state ----------
  const canvas = $('board');
  const ctx = canvas.getContext('2d');
  let cell = 48, dpr = 1;
  let state = null; // { idx, lv, grid, movesLeft, need, busy, over }
  let hover = null; // {pc, pr}

  function startLevel(idx) {
    const lv = LEVELS[idx];
    const grid = L.newBoard(lv.colors);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const tl = grid[r][c];
      tl.x = c; tl.y = r - ROWS - 1; tl.scale = 1; tl.anim = null;
    }
    state = { idx, lv, grid, movesLeft: lv.moves, need: Object.assign({}, lv.goals), busy: true, over: false };
    $('lvl-num').textContent = idx + 1;
    renderGoals();
    renderMoves();
    hideModal();
    show('game');
    resize();
    // Drop-in intro.
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      moveTo(grid[r][c], c, r, 380 + (ROWS - r) * 30 + c * 15, easeOutBack);
    }
    wait(380 + ROWS * 30 + COLS * 15).then(() => { state.busy = false; });
  }

  function renderGoals() {
    const box = $('goals');
    box.innerHTML = '';
    for (const k of Object.keys(state.need)) {
      const left = Math.max(0, state.need[k]);
      const d = document.createElement('div');
      d.className = 'goal' + (left === 0 ? ' done' : '');
      d.dataset.color = k;
      d.innerHTML = tileSVG(+k) + '<span>' + (left === 0 ? '✓' : left) + '</span>';
      box.appendChild(d);
    }
  }
  function bumpGoal(k) {
    const el = document.querySelector('.goal[data-color="' + k + '"]');
    if (!el) return;
    el.classList.add('bump');
    setTimeout(() => el.classList.remove('bump'), 150);
  }
  function renderMoves() {
    $('moves').textContent = state.movesLeft;
    $('moves').parentElement.classList.toggle('low', state.movesLeft <= 5);
  }

  // ---------- animation ----------
  const now = () => performance.now();
  const wait = (ms) => new Promise((res) => setTimeout(res, ms));
  const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
  const easeIn = (p) => p * p;
  const easeOutBack = (p) => { const c = 1.4; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };

  function moveTo(tile, x, y, dur, ease) {
    tile.anim = { type: 'move', fx: tile.x, fy: tile.y, tx: x, ty: y, t0: now(), dur, ease: ease || easeInOut };
  }
  function rotateAround(tile, px, py, dur) {
    const cx = tile.x + 0.5 - px, cy = tile.y + 0.5 - py;
    tile.anim = { type: 'rot', px, py, a0: Math.atan2(cy, cx), rad: Math.hypot(cx, cy), t0: now(), dur };
  }
  function pop(tile, dur) {
    tile.anim = { type: 'pop', t0: now(), dur };
  }
  function stepAnim(tile, tnow) {
    const a = tile.anim;
    if (!a) return;
    const p = Math.min(1, Math.max(0, (tnow - a.t0) / a.dur));
    if (a.type === 'move') {
      const e = a.ease(p);
      tile.x = a.fx + (a.tx - a.fx) * e;
      tile.y = a.fy + (a.ty - a.fy) * e;
    } else if (a.type === 'rot') {
      const ang = a.a0 + (Math.PI / 2) * easeInOut(p);
      tile.x = a.px + a.rad * Math.cos(ang) - 0.5;
      tile.y = a.py + a.rad * Math.sin(ang) - 0.5;
      tile.scale = 1 - 0.12 * Math.sin(Math.PI * p);
    } else if (a.type === 'pop') {
      tile.scale = p < 0.3 ? 1 + p : 1.3 * (1 - (p - 0.3) / 0.7);
    }
    if (p >= 1) {
      if (a.type === 'move') { tile.x = a.tx; tile.y = a.ty; }
      if (a.type === 'rot') { tile.x = Math.round(tile.x); tile.y = Math.round(tile.y); tile.scale = 1; }
      tile.anim = null;
    }
  }

  // Tiles currently being removed are drawn until their pop finishes.
  let dying = [];
  let particles = [];

  function resize() {
    const wrap = $('board-wrap');
    const w = wrap.clientWidth, h = wrap.clientHeight;
    cell = Math.floor(Math.min(w / COLS, h / ROWS, 64));
    dpr = window.devicePixelRatio || 1;
    canvas.style.width = cell * COLS + 'px';
    canvas.style.height = cell * ROWS + 'px';
    canvas.width = Math.round(cell * COLS * dpr);
    canvas.height = Math.round(cell * ROWS * dpr);
  }
  window.addEventListener('resize', () => { if (state) resize(); });

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawTile(tile) {
    const s = tile.scale == null ? 1 : tile.scale;
    if (s <= 0) return;
    const pad = cell * 0.06;
    const size = (cell - pad * 2) * s;
    const x = tile.x * cell + cell / 2 - size / 2;
    const y = tile.y * cell + cell / 2 - size / 2;
    const col = COLORS[tile.color];
    const g = ctx.createLinearGradient(0, y, 0, y + size);
    g.addColorStop(0, shade(col, 1.12));
    g.addColorStop(1, shade(col, 0.82));
    ctx.fillStyle = g;
    roundRect(x, y, size, size, size * 0.26);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    roundRect(x + size * 0.1, y + size * 0.06, size * 0.8, size * 0.3, size * 0.14);
    ctx.fill();
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 100, size / 100);
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.fill(SHAPE_PATHS[tile.color]);
    ctx.restore();
  }

  function frame() {
    requestAnimationFrame(frame);
    if (!state || !$('game').classList.contains('active')) return;
    const tnow = now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cell * COLS, cell * ROWS);

    // board background
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    roundRect(0, 0, cell * COLS, cell * ROWS, cell * 0.3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.035)';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if ((r + c) % 2) ctx.fillRect(c * cell, r * cell, cell, cell);
    }

    // hover / pivot highlight
    if (hover && !state.busy && !state.over) {
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      roundRect((hover.pc - 1) * cell + 2, (hover.pr - 1) * cell + 2, cell * 2 - 4, cell * 2 - 4, cell * 0.3);
      ctx.fill();
    }

    ctx.save();
    roundRect(0, 0, cell * COLS, cell * ROWS, cell * 0.3);
    ctx.clip();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const tl = state.grid[r][c];
      if (!tl) continue;
      stepAnim(tl, tnow);
      drawTile(tl);
    }
    dying = dying.filter((tl) => { stepAnim(tl, tnow); drawTile(tl); return !!tl.anim; });
    ctx.restore();

    // pivot marker
    if (hover && !state.busy && !state.over) {
      const x = hover.pc * cell, y = hover.pr * cell;
      ctx.fillStyle = 'rgba(27,20,48,.85)';
      ctx.beginPath(); ctx.arc(x, y, cell * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, cell * 0.05);
      ctx.beginPath(); ctx.arc(x, y, cell * 0.12, -Math.PI * 0.9, Math.PI * 0.4); ctx.stroke();
      const ax = x + cell * 0.12 * Math.cos(Math.PI * 0.4), ay = y + cell * 0.12 * Math.sin(Math.PI * 0.4);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(ax + cell * 0.07, ay - cell * 0.02); ctx.lineTo(ax - cell * 0.06, ay + cell * 0.07); ctx.lineTo(ax - cell * 0.04, ay - cell * 0.07); ctx.fill();
    }

    // particles
    particles = particles.filter((p) => {
      const k = (tnow - p.t0) / 450;
      if (k >= 1) return false;
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc((p.x + p.vx * k) * cell, (p.y + p.vy * k + 0.6 * k * k) * cell, cell * 0.07 * (1 - k), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      return true;
    });
  }
  requestAnimationFrame(frame);

  // ---------- input ----------
  function pivotAt(ev) {
    const rect = canvas.getBoundingClientRect();
    const fx = (ev.clientX - rect.left) / cell;
    const fy = (ev.clientY - rect.top) / cell;
    if (fx < -0.3 || fy < -0.3 || fx > COLS + 0.3 || fy > ROWS + 0.3) return null;
    return {
      pc: Math.min(COLS - 1, Math.max(1, Math.round(fx))),
      pr: Math.min(ROWS - 1, Math.max(1, Math.round(fy))),
    };
  }
  let downPivot = null;
  canvas.addEventListener('pointerdown', (e) => { downPivot = pivotAt(e); hover = downPivot; });
  canvas.addEventListener('pointermove', (e) => {
    const p = pivotAt(e);
    if (e.pointerType === 'mouse' || downPivot) hover = p;
  });
  canvas.addEventListener('pointerleave', () => { hover = null; downPivot = null; });
  canvas.addEventListener('pointerup', (e) => {
    const p = pivotAt(e);
    if (p && downPivot && p.pc === downPivot.pc && p.pr === downPivot.pr) doMove(p.pc, p.pr);
    downPivot = null;
    if (e.pointerType !== 'mouse') hover = null;
  });

  // ---------- turn ----------
  async function doMove(pc, pr) {
    if (!state || state.busy || state.over) return;
    const st = state;
    st.busy = true;
    const g = st.grid;
    const four = [g[pr - 1][pc - 1], g[pr - 1][pc], g[pr][pc], g[pr][pc - 1]];
    four.forEach((tl) => rotateAround(tl, pc, pr, 220));
    L.rotate(g, pc, pr);
    st.movesLeft--;
    renderMoves();
    await wait(230);
    if (state !== st) return;
    await resolve(st);
    if (state !== st) return;
    st.busy = false;
    checkEnd();
  }

  // Clears matches and drops tiles until the board is stable.
  // Stops early if the player left this level meanwhile.
  async function resolve(st) {
    const g = st.grid;
    let combo = 0;
    for (;;) {
      const m = L.findMatches(g);
      if (!m.length) break;
      combo++;
      const counts = {};
      for (const [r, c] of m) {
        const tl = g[r][c];
        counts[tl.color] = (counts[tl.color] || 0) + 1;
        pop(tl, 220);
        dying.push(tl);
        for (let i = 0; i < 4; i++) {
          particles.push({ x: c + 0.5, y: r + 0.5, vx: (Math.random() - 0.5) * 1.6, vy: (Math.random() - 0.8) * 1.4, color: COLORS[tl.color], t0: now() });
        }
        g[r][c] = null;
      }
      if (navigator.vibrate) { try { navigator.vibrate(combo > 1 ? 25 : 12); } catch (e) { /* ignore */ } }
      let changed = false;
      for (const k of Object.keys(counts)) {
        if (k in state.need && state.need[k] > 0) { state.need[k] -= counts[k]; changed = true; }
      }
      if (changed) {
        renderGoals();
        Object.keys(counts).forEach(bumpGoal);
      }
      await wait(200);
      if (state !== st) return;
      const res = L.collapse(g, state.lv.colors);
      let longest = 0;
      for (const f of res.falls) {
        const dur = 120 + 55 * (f.toR - f.fromR);
        longest = Math.max(longest, dur);
        moveTo(f.tile, f.c, f.toR, dur, easeIn);
      }
      for (const s of res.spawns) {
        s.tile.x = s.c; s.tile.y = s.fromR; s.tile.scale = 1;
        const dur = 120 + 55 * (s.toR - s.fromR);
        longest = Math.max(longest, dur);
        moveTo(s.tile, s.c, s.toR, dur, easeIn);
      }
      await wait(longest + 30);
      if (state !== st) return;
    }
  }

  function goalsMet() {
    return Object.values(state.need).every((v) => v <= 0);
  }

  function checkEnd() {
    if (goalsMet()) {
      state.over = true;
      const stars = L.starsFor(state.movesLeft, state.lv.moves);
      const i = state.idx;
      save.stars[i] = Math.max(save.stars[i] || 0, stars);
      save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, i + 2));
      persist();
      const last = i === LEVELS.length - 1;
      setTimeout(() => showModal(true, stars, last), 350);
    } else if (state.movesLeft <= 0) {
      state.over = true;
      setTimeout(() => showModal(false, 0, false), 350);
    }
  }

  // ---------- modal ----------
  function showModal(won, stars, last) {
    $('modal-title').textContent = won ? t('win') : t('lose');
    $('modal-stars').innerHTML = won ? [1, 2, 3].map((n) => '<span class="' + (n <= stars ? '' : 'off') + '">★</span>').join('') : '';
    $('modal-text').textContent = won ? (last ? t('allDone') : t('winText') + state.movesLeft) : t('loseText');
    const main = $('modal-main');
    main.textContent = won && !last ? t('next') : t('retry');
    main.onclick = () => startLevel(won && !last ? state.idx + 1 : state.idx);
    $('modal').classList.remove('hidden');
  }
  function hideModal() { $('modal').classList.add('hidden'); }
  $('modal-map').addEventListener('click', () => { hideModal(); renderMenu(); });
  $('back').addEventListener('click', () => { if (state) state.over = true; renderMenu(); });

  renderMenu();
})();
