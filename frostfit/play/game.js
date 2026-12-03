/* Frostfit: screens, input, drawing and game flow. Rules live in logic.js. */
(function () {
  'use strict';
  const L = window.FrostLogic, LV = window.FrostLevels, ART = window.FrostArt, SND = window.FrostSound;
  const ADS = window.FrostAds;
  const N = L.N, K = L.K;
  const $ = (id) => document.getElementById(id);

  // ---------- text ----------
  const RU = (navigator.language || '').toLowerCase().startsWith('ru');
  const TXT = {
    tagline: ['Ice block puzzle', 'Ледяная головоломка'],
    play: ['Play', 'Играть'],
    classic: ['Classic', 'Классика'],
    levels: ['Levels', 'Уровни'],
    levelN: ['Level {n}', 'Уровень {n}'],
    best: ['Best: {n}', 'Рекорд: {n}'],
    fish: ['Free the fish', 'Спасите рыбок'],
    scoreGoal: ['Reach', 'Наберите'],
    score: ['Score', 'Очки'],
    bestShort: ['Best', 'Рекорд'],
    bannerStub: ['TEST · banner ad', 'ТЕСТ · баннер'],
    chapters: [['Snowy Shore', 'Снежный берег'], ['Frozen Lake', 'Замёрзшее озеро'], ['Ice Caves', 'Ледяные пещеры'], ['Aurora Peaks', 'Вершины сияния'], ['Crystal Palace', 'Хрустальный дворец']],
    win: ['Level complete!', 'Уровень пройден!'],
    lose: ['Out of space', 'Нет места'],
    loseText: ['None of the pieces fit. Melt some ice and keep going?', 'Ни одна фигура не помещается. Растопить лёд и продолжить?'],
    continueAd: ['Melt ice', 'Растопить лёд'],
    continueCoins: ['Melt ice · {n}', 'Растопить · {n}'],
    retry: ['Retry', 'Заново'],
    next: ['Next', 'Дальше'],
    map: ['Levels', 'Уровни'],
    menu: ['Menu', 'Меню'],
    playAgain: ['Play again', 'Ещё раз'],
    gameOver: ['Game over', 'Игра окончена'],
    newBest: ['New best!', 'Новый рекорд!'],
    double: ['Double it', 'Удвоить'],
    piecesUsed: ['Pieces used: {n}', 'Фигур использовано: {n}'],
    par3: ['3 stars: {n} pieces or fewer', '3 звезды: не больше {n} фигур'],
    settings: ['Settings', 'Настройки'],
    soundOn: ['Sound: on', 'Звук: вкл'],
    soundOff: ['Sound: off', 'Звук: выкл'],
    vibroOn: ['Vibration: on', 'Вибрация: вкл'],
    vibroOff: ['Vibration: off', 'Вибрация: выкл'],
    removeAds: ['Remove ads', 'Убрать рекламу'],
    adsRemoved: ['Ads removed ✓', 'Реклама отключена ✓'],
    restore: ['Restore purchases', 'Восстановить покупки'],
    privacy: ['Privacy settings', 'Настройки конфиденциальности'],
    policy: ['Privacy policy', 'Политика конфиденциальности'],
    close: ['Close', 'Закрыть'],
    buyWeb: ['Purchases work in the Android app', 'Покупки работают в приложении для Android'],
    buyFailed: ['Purchase did not go through', 'Покупка не прошла'],
    thanks: ['Thank you! Ads are off', 'Спасибо! Реклама отключена'],
    noReward: ['Watch to the end to get the reward', 'Досмотрите до конца, чтобы получить награду'],
    notEnough: ['Not enough coins', 'Не хватает монет'],
    hammer: ['Hammer', 'Молот'],
    rotate: ['Turn', 'Поворот'],
    refresh: ['New pieces', 'Новые фигуры'],
    hammerHint: ['Tap a block to break it', 'Нажмите на блок, чтобы разбить его'],
    rotateHint: ['Tap a piece to turn it', 'Нажмите на фигуру, чтобы повернуть её'],
    boosterLocked: ['Opens at level {n}', 'Откроется на уровне {n}'],
    getBooster: ['Get more', 'Получить ещё'],
    boosterText: ['Watch a short video for 1 free, or buy one for {n} coins.', 'Посмотрите короткое видео и получите 1 бесплатно или купите за {n} монет.'],
    watch: ['Watch', 'Смотреть'],
    gotIt: ['Got it!', 'Понятно!'],
    great: ['Great!', 'Отлично!'],
    excellent: ['Excellent!', 'Великолепно!'],
    amazing: ['Amazing!', 'Потрясающе!'],
    combo: ['Combo ×{n}', 'Комбо ×{n}'],
    allClear: ['Board clear!', 'Поле чистое!'],
    fishFree: ['Fish free!', 'Рыбка спасена!'],
    newTip: ['New!', 'Новое!'],
    tipPlay: ['Drag pieces onto the board. Fill a whole row or column to clear it. Clear the lines with frozen fish to set them free!', 'Перетаскивайте фигуры на поле. Заполните ряд или столбец целиком, и он исчезнет. Очистите линии с замёрзшими рыбками, чтобы спасти их!'],
    tipScore: ['Some levels ask for points. Clear several lines at once and keep a combo going to score faster.', 'На некоторых уровнях нужно набрать очки. Убирайте несколько линий сразу и держите комбо, чтобы очков было больше.'],
    tipThick: ['Thick ice! It needs two clears: the first one only cracks it.', 'Толстый лёд! Его нужно убрать дважды: первый раз он только трескается.'],
    tipRock: ['Rocks never melt, but they count as filled. Use them to finish lines!', 'Камни не тают, но считаются заполненными. Используйте их, чтобы закрывать линии!'],
    tipThickFish: ['This fish is frozen in thick ice. Clear its line twice to free it.', 'Эта рыбка вмёрзла в толстый лёд. Очистите её линию дважды.'],
    tipHammer: ['New helper: the Hammer breaks any single block. You get 2 for free!', 'Новый помощник: Молот разбивает любой блок. 2 штуки в подарок!'],
    tipRotate: ['New helper: Turn lets you rotate your pieces. You get 2 for free!', 'Новый помощник: Поворот вращает ваши фигуры. 2 штуки в подарок!'],
    tipRefresh: ['New helper: get three new pieces at any time. You get 2 for free!', 'Новый помощник: три новые фигуры в любой момент. 2 штуки в подарок!'],
    tipClassic: ['Classic mode: no goals, just you and the board. How long can you last?', 'Классика: без целей, только вы и поле. Как долго вы продержитесь?'],
    exitQ: ['Leave the level? Progress on it will be lost.', 'Выйти из уровня? Прогресс на нём пропадёт.'],
    exit: ['Leave', 'Выйти'],
    stay: ['Stay', 'Остаться'],
  };
  function t(k, vars) {
    let s = TXT[k] ? TXT[k][RU ? 1 : 0] : k;
    if (vars) Object.keys(vars).forEach((v) => { s = s.replace('{' + v + '}', vars[v]); });
    return s;
  }
  document.documentElement.lang = RU ? 'ru' : 'en';
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });

  // ---------- save data ----------
  const BOOSTERS = [
    { id: 'hammer', level: 4, icon: 'i-hammer' },
    { id: 'rotate', level: 7, icon: 'i-rotate' },
    { id: 'refresh', level: 10, icon: 'i-refresh' },
  ];
  const BOOSTER_PRICE = 40;
  const CONTINUE_PRICE = 120;
  const SAVE_KEY = 'frostfit.save.v1';
  const defaults = () => ({ unlocked: 1, stars: [], coins: 30, boost: { hammer: 0, rotate: 0, refresh: 0 }, got: {}, best: 0, sound: true, vibro: true, tips: {}, classic: null });
  let S = defaults();
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) S = Object.assign(defaults(), JSON.parse(raw)); } catch (e) { /* fresh start */ }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }
  SND.enabled = S.sound;
  function vibrate(ms) { if (S.vibro && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* ignore */ } } }

  function setCoins(v, bump) {
    S.coins = Math.max(0, v); save();
    document.querySelectorAll('.coin-val').forEach((el) => { el.textContent = S.coins; });
    if (bump) document.querySelectorAll('.coins').forEach((el) => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); });
  }

  // ---------- screens ----------
  let screen = 'menu';
  function show(id) {
    screen = id;
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    if (id === 'game') { ADS.hideBanner(); requestAnimationFrame(() => { resize(); }); }
    else ADS.showBanner();
    if (id === 'menu') renderMenu();
    if (id === 'map') renderMap();
  }

  function renderMenu() {
    setCoins(S.coins);
    const n = Math.min(S.unlocked, LV.LEVELS.length);
    $('menu-level').textContent = t('levelN', { n });
    $('menu-best').textContent = t('best', { n: S.best });
  }

  const CH_BG = [
    'linear-gradient(160deg, #57b8ff, #2a6fd6)',
    'linear-gradient(160deg, #3fd6c8, #1a7fa8)',
    'linear-gradient(160deg, #7f7cff, #3b3ab0)',
    'linear-gradient(160deg, #3fe0a8, #6a3fd0)',
    'linear-gradient(160deg, #ff8fc8, #8a4cf0)',
  ];
  function starRow(n, size) {
    let h = '';
    for (let i = 0; i < 3; i++) h += `<svg class="${i < n ? 'on' : ''}" viewBox="0 0 24 24" ${size ? `width="${size}" height="${size}"` : ''}><use href="#i-star"/></svg>`;
    return h;
  }
  function renderMap() {
    setCoins(S.coins);
    const list = $('map-list');
    let html = '';
    for (let ch = 0; ch < LV.CHAPTERS; ch++) {
      const first = ch * LV.PER_CHAPTER + 1;
      let got = 0;
      for (let i = 0; i < LV.PER_CHAPTER; i++) got += S.stars[first - 1 + i] || 0;
      html += `<div class="chapter ${first > S.unlocked ? 'locked' : ''}" style="--ch-bg:${CH_BG[ch]}"><h2>${TXT.chapters[ch][RU ? 1 : 0]}<small><svg viewBox="0 0 24 24"><use href="#i-star"/></svg>${got}/${LV.PER_CHAPTER * 3}</small></h2><div class="lv-grid">`;
      for (let i = 0; i < LV.PER_CHAPTER; i++) {
        const n = first + i;
        const lvl = LV.LEVELS[n - 1];
        if (n > S.unlocked) { html += `<button class="lv lock" data-n="${n}" aria-label="${n}"><svg viewBox="0 0 24 24"><use href="#i-lock"/></svg></button>`; continue; }
        const st = S.stars[n - 1] || 0;
        const cls = st ? 'done' : 'cur';
        const tag = lvl.goal === 'score' ? '<span class="tag"><svg viewBox="0 0 24 24" style="color:#ffc93c"><use href="#i-star"/></svg></span>' : '';
        html += `<button class="lv ${cls}" data-n="${n}">${n}${tag}<span class="st">${starRow(st)}</span></button>`;
      }
      html += '</div></div>';
    }
    list.innerHTML = html;
    const cur = list.querySelector('.lv.cur') || list.querySelector('.lv.done:last-of-type');
    if (cur) setTimeout(() => cur.scrollIntoView({ block: 'center' }), 30);
  }
  $('map-list').addEventListener('click', (e) => {
    const b = e.target.closest('.lv');
    if (!b || b.classList.contains('lock')) return;
    SND.pick();
    startLevel(+b.dataset.n);
  });

  // ---------- game state ----------
  let G = null;
  const randColor = () => 1 + Math.floor(Math.random() * L.COLORS);

  function newTray(fair) {
    const tier = G.mode === 'level' ? L.levelTier(G.n) : L.classicTier(G.score);
    const help = G.mode === 'level' ? L.levelHelp(G.n) : L.classicHelp(G.score);
    G.tray = L.makeTray(G.board, Math.random, tier, help, fair);
    G.trayColors = G.tray.map(() => randColor());
    G.trayT = performance.now();
  }

  function startLevel(n) {
    const lvl = LV.LEVELS[n - 1];
    G = baseGame('level');
    G.n = n; G.level = lvl;
    G.board = L.boardFromRows(lvl.board, L.rng(n));
    G.fishTotal = L.countFish(G.board);
    G.fishLeft = G.fishTotal;
    newTray(1);
    show('game');
    updateHud(); renderBoosters();
    levelTips();
  }

  function startClassic(resume) {
    G = baseGame('classic');
    if (resume && S.classic) {
      const c = S.classic;
      G.board = { color: Int8Array.from(c.color), kind: Int8Array.from(c.kind) };
      G.score = c.score; G.combo = c.combo || { streak: 0, miss: 0 }; G.pieces = c.pieces || 0;
      G.tray = c.tray; G.trayColors = c.colors; G.trayT = performance.now(); G.continued = !!c.continued;
      if (!G.tray.some((x) => x && L.fits(G.board, x))) { S.classic = null; return startClassic(false); }
    } else {
      G.board = L.emptyBoard();
      newTray(1);
    }
    show('game');
    updateHud(); renderBoosters();
    if (!S.tips.classic) tip('tipClassic', 'classic');
  }

  function baseGame(mode) {
    drag = null;
    return {
      mode, n: 0, level: null, board: null, tray: [], trayColors: [], trayT: 0, score: 0, combo: { streak: 0, miss: 0 },
      pieces: 0, fishTotal: 0, fishLeft: 0, over: false, continued: false, tool: null, anims: [], busy: false,
    };
  }

  function saveClassic() {
    if (!G || G.mode !== 'classic') return;
    if (G.over) { S.classic = null; save(); return; }
    S.classic = { color: Array.from(G.board.color), kind: Array.from(G.board.kind), score: G.score, combo: G.combo, pieces: G.pieces, tray: G.tray, colors: G.trayColors, continued: G.continued };
    save();
  }

  // ---------- HUD ----------
  function updateHud(bump) {
    if (!G) return;
    const gv = $('goal-val'), gl = $('goal-label');
    if (G.mode === 'level') {
      if (G.level.goal === 'fish') {
        gl.textContent = t('fish');
        const done = G.fishTotal - G.fishLeft;
        gv.innerHTML = `<svg viewBox="0 0 48 32"><use href="#i-fish"/></svg><span class="${G.fishLeft ? '' : 'done'}">${done}/${G.fishTotal}</span>`;
      } else {
        gl.textContent = t('scoreGoal');
        gv.innerHTML = `<span class="${G.score >= G.level.target ? 'done' : ''}">${Math.min(G.score, G.level.target)}/${G.level.target}</span>`;
      }
      $('score-label').textContent = t('levelN', { n: G.n });
    } else {
      gl.textContent = t('bestShort');
      gv.textContent = Math.max(S.best, G.score);
      $('score-label').textContent = t('score');
    }
    $('score-val').textContent = G.score;
    if (bump) { gv.classList.remove('bump'); void gv.offsetWidth; gv.classList.add('bump'); }
    const cb = $('combo-bar');
    if (G.combo.streak >= 2) { cb.textContent = t('combo', { n: G.combo.streak }); cb.classList.add('on'); } else cb.classList.remove('on');
  }

  function boosterUnlocked(b) { return S.unlocked >= b.level || (G && G.mode === 'level' && G.n >= b.level); }
  function renderBoosters() {
    const box = $('boosters');
    box.innerHTML = BOOSTERS.map((b) => {
      const unl = boosterUnlocked(b);
      const cnt = S.boost[b.id] || 0;
      const badge = !unl ? '<span class="cnt"><svg viewBox="0 0 24 24"><use href="#i-lock"/></svg></span>' : cnt > 0 ? `<span class="cnt">${cnt}</span>` : '<span class="cnt plus">+</span>';
      return `<button class="booster ${unl ? '' : 'locked'} ${G && G.tool === b.id ? 'active' : ''}" data-id="${b.id}" aria-label="${t(b.id)}"><svg viewBox="0 0 48 48"><use href="#${b.icon}"/></svg>${badge}</button>`;
    }).join('');
  }
  $('boosters').addEventListener('click', (e) => {
    const el = e.target.closest('.booster');
    if (!el || !G || G.over || G.busy) return;
    const b = BOOSTERS.find((x) => x.id === el.dataset.id);
    if (!boosterUnlocked(b)) { toast(t('boosterLocked', { n: b.level })); return; }
    SND.pick();
    if (G.tool === b.id) { G.tool = null; renderBoosters(); return; }
    if ((S.boost[b.id] || 0) <= 0) { buyBooster(b); return; }
    if (b.id === 'refresh') {
      S.boost.refresh--; save();
      SND.whoosh();
      newTray(1);
      saveClassic();
      renderBoosters();
      return;
    }
    G.tool = b.id;
    toast(t(b.id === 'hammer' ? 'hammerHint' : 'rotateHint'));
    renderBoosters();
  });

  function buyBooster(b) {
    modal({
      title: t(b.id), body: `<svg viewBox="0 0 48 48" width="84" height="84" style="margin:0 auto"><use href="#${b.icon}"/></svg><p>${t('boosterText', { n: BOOSTER_PRICE })}</p>`,
      buttons: [
        { text: icoText('i-video', t('watch')), cls: 'green', fn: async () => { closeModal(); if (await ADS.showRewarded()) { S.boost[b.id] = (S.boost[b.id] || 0) + 1; save(); renderBoosters(); SND.coin(); } else toast(t('noReward')); } },
        { text: icoText('i-coin', BOOSTER_PRICE), cls: 'gold', fn: () => { if (S.coins < BOOSTER_PRICE) { toast(t('notEnough')); return; } setCoins(S.coins - BOOSTER_PRICE, true); S.boost[b.id] = (S.boost[b.id] || 0) + 1; save(); closeModal(); renderBoosters(); SND.coin(); } },
        { text: t('close'), cls: 'ghost', fn: closeModal },
      ],
    });
  }

  // ---------- layout ----------
  const stage = $('stage'), sctx = stage.getContext('2d');
  const fx = $('fx'), fctx = fx.getContext('2d');
  const LY = { w: 0, h: 0, cell: 0, bx: 0, by: 0, bs: 0, trayY: 0, trayH: 0, tcell: 0 };
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const r = stage.getBoundingClientRect();
    LY.w = r.width; LY.h = r.height;
    stage.width = Math.round(r.width * dpr); stage.height = Math.round(r.height * dpr);
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fx.width = Math.round(innerWidth * dpr); fx.height = Math.round(innerHeight * dpr);
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pad = 14;
    const trayMin = Math.max(110, LY.h * 0.24);
    const bs = Math.max(160, Math.min(LY.w - 8, LY.h - trayMin - 16, 560));
    LY.cell = Math.floor((bs - pad * 2) / N);
    LY.bs = LY.cell * N + pad * 2;
    LY.bx = Math.round((LY.w - LY.bs) / 2);
    LY.by = 14;
    LY.pad = pad;
    LY.trayY = LY.by + LY.bs + 8;
    LY.trayH = LY.h - LY.trayY;
    LY.tcell = Math.min(LY.cell * 0.6, (LY.w / 3 - 18) / 5, (LY.trayH - 16) / 5);
  }
  window.addEventListener('resize', () => { if (screen === 'game') resize(); sizeSnow(); });

  const gx = (c) => LY.bx + LY.pad + c * LY.cell;
  const gy = (r) => LY.by + LY.pad + r * LY.cell;
  // Size of one block in the tray for a piece (big pieces are drawn a bit smaller).
  function trayCell(cells) {
    const sz = L.size(cells);
    return Math.min(LY.cell * 0.72, (LY.w / 3 - 14) / Math.max(3, sz.w), (LY.trayH - 20) / Math.max(3, sz.h));
  }
  function slotCenter(i) { return { x: LY.w * (i + 0.5) / 3, y: LY.trayY + LY.trayH / 2 }; }

  // ---------- input ----------
  let drag = null;
  function stagePoint(e) { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  stage.addEventListener('pointerdown', (e) => {
    SND.unlock();
    if (!G || G.over || G.busy) return;
    const p = stagePoint(e);
    if (G.tool === 'hammer') {
      const c = Math.floor((p.x - gx(0)) / LY.cell), r = Math.floor((p.y - gy(0)) / LY.cell);
      if (r >= 0 && c >= 0 && r < N && c < N && G.board.color[r * N + c]) useHammer(r * N + c);
      return;
    }
    if (p.y < LY.trayY - 10) return;
    const i = Math.max(0, Math.min(2, Math.floor(p.x / (LY.w / 3))));
    if (!G.tray[i]) return;
    if (G.tool === 'rotate') {
      G.tray[i] = L.rotate(G.tray[i]);
      SND.pick(); vibrate(8);
      G.rotT = { i, t: performance.now() };
      saveClassic();
      return;
    }
    stage.setPointerCapture(e.pointerId);
    const touch = e.pointerType !== 'mouse';
    drag = { i, x: p.x, y: p.y, lift: touch ? LY.cell * 1.9 : LY.cell * 0.4, t: performance.now(), target: null, back: null };
    SND.pick(); vibrate(6);
    updateDrag(p);
  });
  stage.addEventListener('pointermove', (e) => { if (drag && !drag.back) updateDrag(stagePoint(e)); });
  stage.addEventListener('pointerup', (e) => { if (drag && !drag.back) dropDrag(stagePoint(e)); });
  stage.addEventListener('pointercancel', () => { if (drag) drag.back = { t: performance.now() }; });

  function dragGeom() {
    const cells = G.tray[drag.i];
    const sz = L.size(cells);
    const k = Math.min(1, (performance.now() - drag.t) / 120);
    const tc = trayCell(cells);
    const s = tc + (LY.cell - tc) * k;
    const cx = drag.x, cy = drag.y - drag.lift * k;
    return { cells, sz, s, left: cx - sz.w * s / 2, top: cy - sz.h * s / 2 };
  }
  function updateDrag(p) {
    drag.x = p.x; drag.y = p.y;
    const cells = G.tray[drag.i];
    const sz = L.size(cells);
    const left = p.x - sz.w * LY.cell / 2, top = p.y - drag.lift - sz.h * LY.cell / 2;
    const c = Math.round((left - gx(0)) / LY.cell), r = Math.round((top - gy(0)) / LY.cell);
    if (L.canPlace(G.board, cells, r, c)) {
      if (!drag.target || drag.target.r !== r || drag.target.c !== c) {
        drag.target = { r, c, lines: L.linesIfPlaced(G.board, cells, r, c) };
      }
    } else drag.target = null;
  }
  function dropDrag() {
    if (drag.target) { const d = drag; drag = null; placePiece(d.i, d.target.r, d.target.c); }
    else { drag.back = { t: performance.now() }; if (drag.y < LY.trayY) { SND.bad(); } }
  }

  // ---------- moves ----------
  function now() { return performance.now(); }

  function placePiece(i, r, c) {
    const cells = G.tray[i], color = G.trayColors[i];
    if (!cells || !L.canPlace(G.board, cells, r, c)) return;
    if (drag && drag.i === i) drag = null;
    const res = L.place(G.board, cells, r, c, color, G.combo);
    G.tray[i] = null;
    G.pieces++;
    G.combo = res.combo;
    G.score += res.points;
    const t0 = now();
    res.placed.forEach((idx) => G.anims.push({ type: 'pop', i: idx, t0 }));
    SND.place(); vibrate(10);
    // centre of the piece, for the points label
    const sz = L.size(cells);
    const px = gx(c) + sz.w * LY.cell / 2, py = gy(r) + sz.h * LY.cell / 2;
    if (res.lines > 0) {
      res.cleared.forEach((cl, k) => {
        const rr = (cl.i / N) | 0, cc = cl.i % N;
        G.anims.push({ type: 'clear', i: cl.i, color: cl.color, kind: cl.kind, t0: t0 + 40 + ((rr + cc) % 8) * 22 });
        burst(gx(cc) + LY.cell / 2, gy(rr) + LY.cell / 2, cl.kind === K.FISH ? '#ffb15c' : ART.PALETTE[cl.color][1], 5);
      });
      res.cracked.forEach((idx) => { G.anims.push({ type: 'crack', i: idx, t0 }); burst(gx(idx % N) + LY.cell / 2, gy((idx / N) | 0) + LY.cell / 2, '#ffffff', 6); });
      if (res.cracked.length) setTimeout(() => SND.crack(), 80);
      res.rows.forEach((rr) => G.anims.push({ type: 'line', row: rr, t0 }));
      res.cols.forEach((cc) => G.anims.push({ type: 'line', col: cc, t0 }));
      SND.clear(res.lines, res.streak);
      vibrate(res.lines > 1 ? [20, 30, 20] : 18);
      const word = res.allClear ? t('allClear') : res.lines >= 4 ? t('amazing') : res.lines === 3 ? t('excellent') : res.lines === 2 ? t('great') : res.streak >= 3 ? t('combo', { n: res.streak }) : null;
      if (word) floatText(LY.bx + LY.bs / 2, LY.by + LY.bs / 2, word, res.allClear || res.lines >= 3 ? 34 : 28, '#ffe26a');
      if (res.allClear) shake(10);
      else if (res.lines >= 2) shake(4);
      // freed fish swim to the goal counter
      res.fish.forEach((idx, k) => {
        const rr = (idx / N) | 0, cc = idx % N;
        setTimeout(() => flyFish(gx(cc) + LY.cell / 2, gy(rr) + LY.cell / 2), 120 + k * 90);
      });
      if (res.fish.length) setTimeout(() => SND.fish(), 160);
    }
    floatText(px, py - LY.cell * 0.3, '+' + res.points, res.lines ? 24 : 18, '#ffffff');
    if (G.mode === 'level') G.fishLeft -= res.fish.length;
    updateHud(res.fish.length > 0 || (G.mode === 'level' && G.level.goal === 'score'));
    if (G.tray.every((x) => !x)) newTray();
    checkEnd(res.fish.length ? 900 : 450);
    saveClassic();
  }

  function useHammer(idx) {
    const r = (idx / N) | 0, c = idx % N;
    const res = L.smash(G.board, idx);
    if (!res) return;
    S.boost.hammer--; save();
    G.tool = null;
    SND.smash(); vibrate(25); shake(5);
    burst(gx(c) + LY.cell / 2, gy(r) + LY.cell / 2, res.kind === K.ROCK ? '#9aa7b8' : '#ffffff', 14);
    if (!res.cracked) G.anims.push({ type: 'clear', i: idx, color: res.color, kind: res.kind, t0: now() });
    else G.anims.push({ type: 'crack', i: idx, t0: now() });
    if (res.fish) { G.fishLeft--; setTimeout(() => { flyFish(gx(c) + LY.cell / 2, gy(r) + LY.cell / 2); SND.fish(); }, 100); }
    updateHud(res.fish);
    renderBoosters();
    checkEnd(800);
    saveClassic();
  }

  function goalReached() {
    if (G.mode !== 'level') return false;
    return G.level.goal === 'fish' ? G.fishLeft <= 0 : G.score >= G.level.target;
  }
  function stuck() { return !G.tray.some((x) => x && L.fits(G.board, x)); }

  function checkEnd(delay) {
    if (goalReached()) { G.over = true; G.busy = true; setTimeout(winLevel, delay); return; }
    if (stuck()) {
      G.busy = true;
      setTimeout(() => {
        G.busy = false;
        if (!stuck()) return;
        if (G.mode === 'level') loseLevel(); else classicOver();
      }, delay + 250);
    }
  }

  // Melt the 4x4 area with the most ordinary blocks and give three pieces that fit.
  function meltIce() {
    let best = null;
    for (let r = 0; r <= N - 4; r++) for (let c = 0; c <= N - 4; c++) {
      let n = 0;
      for (let dr = 0; dr < 4; dr++) for (let dc = 0; dc < 4; dc++) { const i = (r + dr) * N + c + dc; if (G.board.color[i] && G.board.kind[i] === K.NORMAL) n++; }
      if (!best || n > best.n) best = { r, c, n };
    }
    const t0 = now();
    for (let dr = 0; dr < 4; dr++) for (let dc = 0; dc < 4; dc++) {
      const i = (best.r + dr) * N + best.c + dc;
      if (G.board.color[i] && G.board.kind[i] === K.NORMAL) {
        G.anims.push({ type: 'clear', i, color: G.board.color[i], kind: 0, t0: t0 + (dr + dc) * 30 });
        burst(gx(best.c + dc) + LY.cell / 2, gy(best.r + dr) + LY.cell / 2, '#bff0ff', 4);
        G.board.color[i] = 0;
      }
    }
    SND.whoosh();
    newTray(1);
    G.continued = true;
    G.over = false;
    saveClassic();
  }

  // ---------- end of level ----------
  function winLevel() {
    G.busy = false;
    const n = G.n;
    const stars = L.stars(G.level.par, G.pieces);
    const prev = S.stars[n - 1] || 0;
    S.stars[n - 1] = Math.max(prev, stars);
    if (n === S.unlocked && n < LV.LEVELS.length) S.unlocked = n + 1;
    const coins = 5 + stars * 5;
    setCoins(S.coins + coins, true);
    save();
    SND.win(); confetti();
    modal({
      title: t('win'), ribbon: 'win',
      body: `<div class="stars-big">${[0, 1, 2].map((i) => `<svg viewBox="0 0 24 24" class="${i < stars ? 'on' : ''}" style="animation-delay:${0.15 + i * 0.25}s"><use href="#i-star"/></svg>`).join('')}</div>
        <p class="sub">${t('piecesUsed', { n: G.pieces })} · ${t('par3', { n: G.level.par })}</p>
        <div class="reward"><svg viewBox="0 0 24 24"><use href="#i-coin"/></svg>+<b id="reward-val">${coins}</b></div>`,
      buttons: [
        { text: icoText('i-video', t('double')), cls: 'gold', id: 'btn-double', fn: async (btn) => {
          btn.disabled = true;
          if (await ADS.showRewarded()) { setCoins(S.coins + coins, true); $('reward-val').textContent = coins * 2; SND.coin(); btn.remove(); }
          else { toast(t('noReward')); btn.disabled = false; }
        } },
        { row: [
          { text: t('map'), cls: 'ghost', fn: () => { closeModal(); afterLevel(n, () => show('map')); } },
          { text: t('next'), cls: 'green', fn: () => { closeModal(); afterLevel(n, () => (n < LV.LEVELS.length ? startLevel(n + 1) : show('map'))); } },
        ] },
      ],
    });
  }
  function afterLevel(n, go) { Promise.resolve(ADS.levelFinished(n)).then(go, go); }

  function loseLevel() {
    G.over = true;
    SND.lose(); vibrate([30, 40, 30]);
    const buttons = [];
    if (!G.continued) {
      buttons.push({ text: icoText('i-video', t('continueAd')), cls: 'green', fn: async () => { closeModal(); if (await ADS.showRewarded()) meltIce(); else { toast(t('noReward')); loseLevel(); } } });
      buttons.push({ text: icoText('i-coin', t('continueCoins', { n: CONTINUE_PRICE })), cls: 'gold', fn: () => { if (S.coins < CONTINUE_PRICE) { toast(t('notEnough')); return; } setCoins(S.coins - CONTINUE_PRICE, true); closeModal(); meltIce(); } });
    }
    buttons.push({ row: [
      { text: t('map'), cls: 'ghost', fn: () => { closeModal(); afterLevel(G.n, () => show('map')); } },
      { text: t('retry'), cls: '', fn: () => { const n = G.n; closeModal(); afterLevel(n, () => startLevel(n)); } },
    ] });
    const body = G.level.goal === 'fish'
      ? `<p>${t('loseText')}</p><p class="sub"><svg viewBox="0 0 48 32" width="30" height="20" style="display:inline;vertical-align:-4px"><use href="#i-fish"/></svg> ${G.fishTotal - G.fishLeft}/${G.fishTotal}</p>`
      : `<p>${t('loseText')}</p><p class="sub">${G.score}/${G.level.target}</p>`;
    modal({ title: t('lose'), ribbon: 'lose', body, buttons });
  }

  function classicOver() {
    G.over = true;
    SND.lose(); vibrate([30, 40, 30]);
    const isBest = G.score > S.best;
    const finish = () => {
      if (G.score > S.best) S.best = G.score;
      const coins = Math.min(60, Math.floor(G.score / 40));
      if (coins) setCoins(S.coins + coins, true);
      S.classic = null; save();
      return coins;
    };
    const buttons = [];
    if (!G.continued) buttons.push({ text: icoText('i-video', t('continueAd')), cls: 'green', fn: async () => { closeModal(); if (await ADS.showRewarded()) meltIce(); else { toast(t('noReward')); classicOver(); } } });
    buttons.push({ row: [
      { text: t('menu'), cls: 'ghost', fn: () => { finish(); closeModal(); afterLevel(99, () => show('menu')); } },
      { text: t('playAgain'), cls: '', fn: () => { finish(); closeModal(); afterLevel(99, () => startClassic(false)); } },
    ] });
    modal({
      title: t('gameOver'), ribbon: 'lose',
      body: `<p class="sub">${t('score')}</p><div class="big-num">${G.score}</div>${isBest ? `<div class="new-best">${t('newBest')}</div>` : `<p class="sub">${t('best', { n: S.best })}</p>`}`,
      buttons,
    });
    if (isBest) confetti();
  }

  $('game-back').addEventListener('click', () => {
    if (!G) return;
    SND.pick();
    if (G.mode === 'classic') { saveClassic(); show('menu'); return; }
    if (G.pieces === 0 || G.over) { show('map'); return; }
    modal({ title: t('levelN', { n: G.n }), body: `<p>${t('exitQ')}</p>`, buttons: [{ row: [
      { text: t('exit'), cls: 'ghost', fn: () => { closeModal(); show('map'); } },
      { text: t('stay'), cls: 'green', fn: closeModal },
    ] }] });
  });
  $('map-back').addEventListener('click', () => { SND.pick(); show('menu'); });
  $('btn-levels').addEventListener('click', () => { SND.unlock(); SND.pick(); if (S.unlocked <= 1 && !S.stars[0]) startLevel(1); else show('map'); });
  $('btn-classic').addEventListener('click', () => { SND.unlock(); SND.pick(); startClassic(true); });

  // ---------- tips ----------
  function levelTips() {
    const n = G.n;
    const list = [];
    if (n === 1) list.push(['tipPlay', 'play']);
    if (G.level.goal === 'score' && !S.tips.score) list.push(['tipScore', 'score']);
    if (n >= 16 && !S.tips.thick && G.level.board.some((r) => r.includes('T'))) list.push(['tipThick', 'thick']);
    if (n >= 31 && !S.tips.rock && G.level.board.some((r) => r.includes('#'))) list.push(['tipRock', 'rock']);
    if (n >= 46 && !S.tips.thickFish && G.level.board.some((r) => r.includes('X'))) list.push(['tipThickFish', 'thickFish']);
    BOOSTERS.forEach((b) => {
      if (n >= b.level && !S.got[b.id]) {
        S.got[b.id] = true; S.boost[b.id] = (S.boost[b.id] || 0) + 2; save();
        list.push(['tip' + b.id[0].toUpperCase() + b.id.slice(1), 'b-' + b.id]);
      }
    });
    renderBoosters();
    const nextTip = () => { const x = list.shift(); if (x) tip(x[0], x[1], nextTip); };
    nextTip();
  }
  function tip(textKey, id, then) {
    S.tips[id] = true; save();
    modal({
      title: t('newTip'), body: `<canvas class="tip" width="440" height="240"></canvas><p>${t(textKey)}</p>`,
      buttons: [{ text: t('gotIt'), cls: 'green', fn: () => { closeModal(); if (then) then(); } }],
    });
    const cv = document.querySelector('#modal canvas.tip');
    drawTip(cv.getContext('2d'), id);
  }
  function drawTip(g, id) {
    g.clearRect(0, 0, 440, 240);
    const s = 64;
    const row = (y, kinds) => { const x0 = 220 - kinds.length * s / 2; kinds.forEach((k, i) => { if (k === null) ART.slot(g, x0 + i * s, y, s); else ART.cell(g, x0 + i * s, y, s, k[0], k[1]); }); };
    if (id === 'play') {
      row(150, [[1, 0], [1, 0], [1, 1], null, [1, 0], [1, 0]]);
      ART.cell(g, 220, 18, s, 6, 0);
      g.fillStyle = '#2a64d6'; g.font = '900 40px Nunito, sans-serif'; g.textAlign = 'center'; g.fillText('↓', 252, 130);
    }
    else if (id === 'score') { row(80, [[6, 0], [6, 0], [6, 0], [3, 0], [3, 0]]); }
    else if (id === 'thick') { row(80, [[1, 2], [1, 2], [3, 0], [1, 2]]); }
    else if (id === 'rock') { row(80, [[2, 0], [1, 3], [5, 0], [1, 3]]); }
    else if (id === 'thickFish') { row(80, [[1, 4], [1, 1]]); }
    else if (id === 'classic') { row(48, [[1, 0], [4, 0], [6, 0], [5, 0]]); row(112, [[3, 0], [2, 0], [7, 0], [1, 0]]); }
    else {
      const b = BOOSTERS.find((x) => 'b-' + x.id === id);
      const img = new Image();
      img.onload = () => g.drawImage(img, 160, 60, 120, 120);
      img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">' + document.getElementById(b.icon).innerHTML + '</svg>');
    }
  }

  // ---------- modal / toast ----------
  function icoText(icon, text) { return `<span class="ico"><svg viewBox="0 0 24 24"><use href="#${icon}"/></svg>${text}</span>`; }
  function modal(o) {
    $('modal-title').textContent = o.title;
    $('modal-title').className = 'ribbon' + (o.ribbon ? ' ' + o.ribbon : '');
    $('modal-body').innerHTML = o.body || '';
    const box = $('modal-buttons');
    box.innerHTML = '';
    const mk = (b) => {
      const el = document.createElement('button');
      el.className = 'btn ' + (b.cls || '');
      el.innerHTML = b.text;
      if (b.id) el.id = b.id;
      el.onclick = () => { SND.pick(); b.fn(el); };
      return el;
    };
    (o.buttons || []).forEach((b) => {
      if (b.row) { const r = document.createElement('div'); r.className = 'row'; b.row.forEach((x) => r.appendChild(mk(x))); box.appendChild(r); }
      else box.appendChild(mk(b));
    });
    $('modal').classList.remove('hidden');
  }
  function closeModal() { $('modal').classList.add('hidden'); }
  let toastTimer = 0;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg; el.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2200);
  }

  // ---------- settings ----------
  $('settings').addEventListener('click', () => { SND.unlock(); SND.pick(); openSettings(); });
  function openSettings() {
    const price = ADS.price ? ' · ' + ADS.price : '';
    const buttons = [
      { text: t(S.sound ? 'soundOn' : 'soundOff'), cls: 'ghost', fn: (el) => { S.sound = !S.sound; SND.enabled = S.sound; save(); el.innerHTML = t(S.sound ? 'soundOn' : 'soundOff'); } },
      { text: t(S.vibro ? 'vibroOn' : 'vibroOff'), cls: 'ghost', fn: (el) => { S.vibro = !S.vibro; save(); el.innerHTML = t(S.vibro ? 'vibroOn' : 'vibroOff'); vibrate(20); } },
    ];
    if (ADS.noAds) buttons.push({ text: t('adsRemoved'), cls: 'green', fn: () => {} });
    else buttons.push({ text: t('removeAds') + price, cls: 'gold', fn: async () => {
      if (!ADS.canBuy()) { toast(t('buyWeb')); return; }
      const r = await ADS.buyRemoveAds();
      if (r === 'ok') { toast(t('thanks')); closeModal(); } else if (r === 'failed') toast(t('buyFailed'));
    } });
    if (ADS.native) buttons.push({ text: t('restore'), cls: 'ghost', fn: () => ADS.restore() });
    if (ADS.hasPrivacySettings()) buttons.push({ text: t('privacy'), cls: 'ghost', fn: () => ADS.privacySettings() });
    buttons.push({ text: t('close'), cls: '', fn: closeModal });
    modal({ title: t('settings'), body: `<p class="set-note"><a href="https://jufhi.github.io/frostfit/privacy-policy.html" target="_blank" rel="noopener">${t('policy')}</a> · Spinlet Games</p>`, buttons });
  }
  ADS.onChange(() => { if (ADS.noAds) ADS.hideBanner(); });

  // ---------- effects ----------
  const parts = [];
  function burst(x, y, color, n) {
    const r = stage.getBoundingClientRect();
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 4;
      parts.push({ x: x + r.left, y: y + r.top, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, life: 1, color, size: 3 + Math.random() * 5, shape: Math.random() < 0.4 ? 'flake' : 'sq', rot: Math.random() * 6 });
    }
  }
  function confetti() {
    const cols = ['#4fd8ff', '#ff6fb5', '#ffc93c', '#3fe0a8', '#9b6bff', '#ffffff'];
    for (let k = 0; k < 90; k++) parts.push({ x: innerWidth * Math.random(), y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, life: 2.2, color: cols[k % cols.length], size: 5 + Math.random() * 6, shape: k % 3 ? 'sq' : 'flake', rot: Math.random() * 6, g: 0.05 });
  }
  const texts = [];
  function floatText(x, y, s, size, color) {
    const r = stage.getBoundingClientRect();
    texts.push({ x: x + r.left, y: y + r.top, s, size, color, t0: now() });
  }
  const fishes = [];
  function flyFish(x, y) {
    const r = stage.getBoundingClientRect();
    const goal = $('goal-val').getBoundingClientRect();
    fishes.push({ x0: x + r.left, y0: y + r.top, x1: goal.left + 22, y1: goal.top + goal.height / 2, t0: now() });
    floatText(x, y - 20, t('fishFree'), 18, '#ffd07a');
  }
  let shakeAmt = 0;
  function shake(a) { shakeAmt = Math.max(shakeAmt, a); }

  // ---------- drawing ----------
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function drawStage(time) {
    const g = sctx;
    g.clearRect(0, 0, LY.w, LY.h);
    if (!G) return;
    g.save();
    if (shakeAmt > 0.2) { g.translate((Math.random() - 0.5) * shakeAmt, (Math.random() - 0.5) * shakeAmt); shakeAmt *= 0.88; } else shakeAmt = 0;
    ART.panel(g, LY.bx, LY.by, LY.bs, LY.bs);
    const cs = LY.cell;
    // highlight lines the dragged piece would clear
    const hl = new Set();
    if (drag && drag.target) {
      drag.target.lines.rows.forEach((r) => { for (let c = 0; c < N; c++) hl.add(r * N + c); });
      drag.target.lines.cols.forEach((c) => { for (let r = 0; r < N; r++) hl.add(r * N + c); });
    }
    const pops = new Map();
    G.anims.forEach((a) => { if (a.type === 'pop') pops.set(a.i, a); });
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const i = r * N + c, x = gx(c), y = gy(r);
      ART.slot(g, x, y, cs);
      const col = G.board.color[i];
      if (!col) continue;
      let s = cs, ox = 0, oy = 0;
      const p = pops.get(i);
      if (p) { const k = Math.min(1, (time - p.t0) / 180); const sc = 1 + 0.18 * Math.sin(k * Math.PI); s = cs * sc; ox = oy = (cs - s) / 2; }
      ART.cell(g, x + ox, y + oy, s, col, G.board.kind[i]);
      if (hl.has(i)) { g.save(); g.globalAlpha = 0.35 + 0.15 * Math.sin(time / 90); ART.rr(g, x + 3, y + 3, cs - 6, cs - 6, cs * 0.18); g.fillStyle = '#fff'; g.fill(); g.restore(); }
    }
    // ghost of the dragged piece, and a glow over the lines it would clear
    if (drag && drag.target && G.tray[drag.i]) {
      const cells = G.tray[drag.i];
      const col = G.trayColors[drag.i];
      cells.forEach(([dr, dc]) => ART.cell(g, gx(drag.target.c + dc), gy(drag.target.r + dr), cs, col, 0, 0.45));
      const glow = 0.55 + 0.25 * Math.sin(time / 110);
      g.save();
      g.lineWidth = 3; g.strokeStyle = `rgba(255,240,150,${glow})`; g.fillStyle = `rgba(255,250,210,${glow * 0.22})`;
      g.shadowColor = 'rgba(255,220,90,.9)'; g.shadowBlur = 14;
      drag.target.lines.rows.forEach((r) => { ART.rr(g, gx(0) - 2, gy(r) - 2, cs * N + 4, cs + 4, cs * 0.25); g.fill(); g.stroke(); });
      drag.target.lines.cols.forEach((c) => { ART.rr(g, gx(c) - 2, gy(0) - 2, cs + 4, cs * N + 4, cs * 0.25); g.fill(); g.stroke(); });
      g.restore();
    }
    // animations
    G.anims = G.anims.filter((a) => {
      const k = (time - a.t0) / (a.type === 'clear' ? 360 : a.type === 'line' ? 420 : a.type === 'crack' ? 400 : 200);
      if (k < 0) {
        if (a.type === 'clear') ART.cell(g, gx(a.i % N), gy((a.i / N) | 0), cs, a.color, a.kind);
        return true;
      }
      if (k >= 1) return false;
      if (a.type === 'clear') {
        const x = gx(a.i % N) + cs / 2, y = gy((a.i / N) | 0) + cs / 2, s = cs * (1 - ease(k)) * (1 + 0.2 * Math.sin(k * Math.PI));
        g.save(); g.translate(x, y); g.rotate(k * 1.2);
        ART.cell(g, -s / 2, -s / 2, s, a.color, a.kind, 1 - k * 0.6);
        g.restore();
      } else if (a.type === 'line') {
        g.save(); g.globalAlpha = 0.7 * (1 - k); g.fillStyle = '#e8fbff';
        if (a.row != null) { const h = cs * (1 + k * 0.6); g.fillRect(gx(0) - 4, gy(a.row) + cs / 2 - h / 2, cs * N + 8, h); }
        else { const w = cs * (1 + k * 0.6); g.fillRect(gx(a.col) + cs / 2 - w / 2, gy(0) - 4, w, cs * N + 8); }
        g.restore();
      } else if (a.type === 'crack') {
        g.save(); g.globalAlpha = 1 - k; ART.rr(g, gx(a.i % N), gy((a.i / N) | 0), cs, cs, cs * 0.2); g.fillStyle = '#fff'; g.fill(); g.restore();
      }
      return true;
    });
    // tray
    const appear = Math.min(1, (time - G.trayT) / 260);
    for (let i = 0; i < 3; i++) {
      const cells = G.tray[i];
      if (!cells || (drag && drag.i === i && !drag.back)) continue;
      const sz = L.size(cells);
      const ctr = slotCenter(i);
      let ts = trayCell(cells);
      const fitsNow = L.fits(G.board, cells);
      let sc = ease(appear);
      if (G.rotT && G.rotT.i === i) { const k = Math.min(1, (time - G.rotT.t) / 160); sc *= 0.85 + 0.15 * k; }
      let bx = ctr.x - sz.w * ts / 2, by = ctr.y - sz.h * ts / 2;
      if (drag && drag.back && drag.i === i) {
        const k = Math.min(1, (time - drag.back.t) / 140);
        const dg = dragGeom();
        bx = dg.left + (bx - dg.left) * ease(k); by = dg.top + (by - dg.top) * ease(k);
        ts = dg.s + (ts - dg.s) * ease(k);
        if (k >= 1) drag = null;
      }
      g.save();
      g.translate(bx + sz.w * ts / 2, by + sz.h * ts / 2); g.scale(sc, sc); g.translate(-(bx + sz.w * ts / 2), -(by + sz.h * ts / 2));
      if (G.tool === 'rotate') { g.save(); g.globalAlpha = 0.25 + 0.15 * Math.sin(time / 150); ART.rr(g, ctr.x - LY.w / 6 + 8, LY.trayY + 4, LY.w / 3 - 16, LY.trayH - 8, 18); g.fillStyle = '#ffd24a'; g.fill(); g.restore(); }
      cells.forEach(([dr, dc]) => ART.cell(g, bx + dc * ts, by + dr * ts, ts, G.trayColors[i], 0, fitsNow ? 1 : 0.35));
      g.restore();
    }
    // dragged piece
    if (drag && !drag.back) {
      const dg = dragGeom();
      g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 8;
      dg.cells.forEach(([dr, dc]) => ART.cell(g, dg.left + dc * dg.s, dg.top + dr * dg.s, dg.s, G.trayColors[drag.i], 0));
      g.restore();
    }
    g.restore();
  }

  function drawFx(time) {
    const g = fctx;
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (let k = parts.length - 1; k >= 0; k--) {
      const p = parts[k];
      p.x += p.vx; p.y += p.vy; p.vy += p.g != null ? p.g : 0.18; p.life -= 0.022; p.rot += 0.1;
      if (p.life <= 0 || p.y > innerHeight + 30) { parts.splice(k, 1); continue; }
      g.save(); g.globalAlpha = Math.min(1, p.life); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.color; g.strokeStyle = p.color;
      if (p.shape === 'flake') { g.lineWidth = 2; g.beginPath(); for (let a = 0; a < 3; a++) { g.moveTo(-p.size, 0); g.lineTo(p.size, 0); g.rotate(Math.PI / 3); } g.stroke(); }
      else g.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      g.restore();
    }
    for (let k = texts.length - 1; k >= 0; k--) {
      const tx = texts[k];
      const a = (time - tx.t0) / 1300;
      if (a >= 1) { texts.splice(k, 1); continue; }
      const sc = a < 0.15 ? 0.6 + a / 0.15 * 0.5 : 1.1 - Math.min(0.1, (a - 0.15));
      g.save(); g.globalAlpha = a > 0.8 ? (1 - a) / 0.2 : 1;
      g.translate(tx.x, tx.y - a * 40); g.scale(sc, sc);
      g.font = `900 ${tx.size}px Nunito, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 6; g.strokeStyle = 'rgba(10,30,80,.85)'; g.strokeText(tx.s, 0, 0);
      g.fillStyle = tx.color; g.fillText(tx.s, 0, 0);
      g.restore();
    }
    for (let k = fishes.length - 1; k >= 0; k--) {
      const f = fishes[k];
      const a = (time - f.t0) / 700;
      if (a >= 1) { fishes.splice(k, 1); continue; }
      const e = ease(a);
      const x = f.x0 + (f.x1 - f.x0) * e, y = f.y0 + (f.y1 - f.y0) * e - Math.sin(a * Math.PI) * 60;
      ART.drawFish(g, x, y, 44 - 14 * a, 1, f.x1 > f.x0);
    }
  }

  // falling snow in the background
  const snow = $('snow'), snctx = snow.getContext('2d');
  const flakes = [];
  function sizeSnow() {
    snow.width = innerWidth; snow.height = innerHeight;
    if (!flakes.length) for (let k = 0; k < 46; k++) flakes.push({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.6, s: 0.0005 + Math.random() * 0.0012, d: Math.random() * 6 });
  }
  sizeSnow();
  function drawSnow(time) {
    snctx.clearRect(0, 0, snow.width, snow.height);
    snctx.fillStyle = 'rgba(255,255,255,.8)';
    flakes.forEach((f) => {
      f.y += f.s; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      const x = f.x * snow.width + Math.sin(time / 1500 + f.d) * 14, y = f.y * snow.height;
      snctx.beginPath(); snctx.arc(x, y, f.r, 0, Math.PI * 2); snctx.fill();
    });
  }

  function frame(time) {
    drawSnow(time);
    if (screen === 'game') drawStage(time);
    drawFx(time);
    requestAnimationFrame(frame);
  }

  // ---------- start ----------
  setCoins(S.coins);
  show('menu');
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveClassic(); });

  // Hooks for screenshots and tests (harmless in the real game).
  window.Frost = {
    S, startLevel, startClassic, show, get G() { return G; }, save, resize, placePiece,
    debugFill(rows) { G.board = L.boardFromRows(rows, L.rng(3)); G.fishTotal = G.fishLeft = L.countFish(G.board); updateHud(); },
    setTray(trays, colors) { G.tray = trays.map((r) => (r ? L.fromRows(r) : null)); if (colors) G.trayColors = colors; G.trayT = 0; },
    burstAt(r, c) { burst(gx(c) + LY.cell / 2, gy(r) + LY.cell / 2, '#4fd8ff', 12); },
    floatAt(r, c, s) { floatText(gx(c), gy(r), s, 34, '#ffe26a'); },
    win: () => winLevel(), lose: () => loseLevel(), over: () => classicOver(), settings: openSettings, closeModal,
    // Shows a piece being dragged over (r, c), floating a little above it (for screenshots).
    dragDemo(i, r, c) {
      const cells = G.tray[i];
      drag = { i, x: 0, y: 0, lift: LY.cell * 0.9, t: -1e9, target: null, back: null };
      const sz = L.size(cells);
      updateDrag({ x: gx(c) + sz.w * LY.cell / 2, y: gy(r) + sz.h * LY.cell / 2 + LY.cell * 0.9 });
      drag.target = { r, c, lines: L.linesIfPlaced(G.board, cells, r, c) };
      drag.x += LY.cell * 0.35; drag.y += LY.cell * 0.15;
    },
  };
})();
