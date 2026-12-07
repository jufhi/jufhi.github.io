(function () {
  'use strict';
  const L = window.SpinletLogic;
  const LEVELS = window.SpinletLevels;
  const COLS = L.COLS, ROWS = L.ROWS;
  const $ = (id) => document.getElementById(id);

  // ---------- text ----------
  const LANG = (navigator.language || 'en').toLowerCase().startsWith('ru') ? 'ru' : 'en';
  const TEXT = {
    en: {
      subtitle: 'Fruit garden puzzle', level: 'Level', moves: 'moves', map: 'Levels', goal: 'Goal',
      play: 'Play · Level ', win: 'Level complete!', lose: 'Out of moves', next: 'Next', retry: 'Retry',
      score: 'Score', loseText: 'So close! Only a little left to collect.', allDone: 'You beat every level so far!',
      hammer: 'Hammer', glove: 'Glove', shuffle: 'Shuffle', pickCell: 'Tap a cell to smash', pickTwo: 'Tap two fruits side by side', coins: 'Coins', buyFor: 'Buy for', watchFree: 'Watch a video: +1', notEnough: 'Not enough coins', lvShort: 'lv ', gotCoins: 'coins',
      extra: '+5 moves', settings: 'Settings', soundOn: 'Sound: on', soundOff: 'Sound: off', removeAds: 'Remove ads', noAdsOwned: 'Ads removed ✓', inAppOnly: 'available in the app', restore: 'Restore purchases', privacy: 'Privacy settings', policy: 'Privacy policy', close: 'Close', chapter: 'Chapter', hardLevel: 'Hard level!', bossLevel: 'Super hard!', gotIt: 'Got it', rocket: 'Rocket!', bomb: 'Bomb!', rainbow: 'Rainbow!', combos: ['', '', 'Nice!', 'Great!', 'Super!', 'Amazing!'],
    },
    ru: {
      subtitle: 'Весёлый сад', level: 'Уровень', moves: 'ходов', map: 'Уровни', goal: 'Цель',
      play: 'Играть · Уровень ', win: 'Уровень пройден!', lose: 'Ходы закончились', next: 'Дальше', retry: 'Заново',
      score: 'Очки', loseText: 'Почти получилось! Осталось совсем немного.', allDone: 'Вы прошли все уровни!',
      hammer: 'Молоток', glove: 'Перчатка', shuffle: 'Перемешать', pickCell: 'Нажмите на клетку', pickTwo: 'Нажмите на два соседних фрукта', coins: 'Монеты', buyFor: 'Купить за', watchFree: 'Видео: +1 бесплатно', notEnough: 'Не хватает монет', lvShort: 'ур. ', gotCoins: 'монет',
      extra: '+5 ходов', settings: 'Настройки', soundOn: 'Звук: вкл', soundOff: 'Звук: выкл', removeAds: 'Убрать рекламу', noAdsOwned: 'Реклама отключена ✓', inAppOnly: 'доступно в приложении', restore: 'Восстановить покупки', privacy: 'Настройки конфиденциальности', policy: 'Политика конфиденциальности', close: 'Закрыть', chapter: 'Глава', hardLevel: 'Сложный уровень!', bossLevel: 'Очень сложно!', gotIt: 'Понятно', rocket: 'Ракета!', bomb: 'Бомба!', rainbow: 'Радуга!', combos: ['', '', 'Здорово!', 'Отлично!', 'Супер!', 'Невероятно!'],
    },
  };
  const t = (k) => TEXT[LANG][k];
  const TIPS = {
    en: {
      how: ['Twist four fruit', 'Tap the centre between four fruit to turn them clockwise. Make a row of 3 or a square of 4 matching fruit. A turn with no match springs back and costs no move. Try the glowing square!'],
      ice: ['Ice', 'Some fruit sits on ice. Match that fruit to melt the ice under it.'],
      holes: ['New board shapes', 'Boards can have gaps. You can only twist four cells that are all on the board.'],
      crate: ['Crates', 'Crates do not match. Make a match next to a crate, or hit it with a bonus, to break it.'],
      ice2: ['Thick ice', 'Darker ice has two layers: match on it twice.'],
      lock: ['Vines', 'Fruit tied with vines cannot be twisted. Match it once to cut the vines.'],
      honey: ['Honey', 'Honey spreads! After every move that pops no honey, it covers one more fruit. Match next to honey to clear it all.'],
      crate2: ['Strong crates', 'Crates with iron bands need two hits.'],
      hammer: ['Hammer', 'Smashes any one cell, even a crate or fruit in vines. Here are 3 hammers to start!'],
      glove: ['Glove', 'Swaps two fruits side by side and does not use a move. Here are 3 gloves!'],
      shuffle: ['Shuffle', 'Mixes up all the fruit on the board. Here are 3 shuffles!'],
    },
    ru: {
      how: ['Поверните четыре фрукта', 'Нажмите между четырьмя фруктами — они повернутся по часовой стрелке. Соберите ряд из 3 или квадрат из 4 одинаковых фруктов. Поворот без совпадения вернётся назад и не потратит ход. Попробуйте подсвеченный квадрат!'],
      ice: ['Лёд', 'Некоторые фрукты лежат на льду. Соберите такой фрукт в ряд, и лёд под ним растает.'],
      holes: ['Новые формы поля', 'В поле бывают пустые места. Повернуть можно только четыре клетки, которые все есть на поле.'],
      crate: ['Ящики', 'Ящики не собираются в ряд. Сделайте совпадение рядом с ящиком или попадите в него бонусом, чтобы разбить.'],
      ice2: ['Толстый лёд', 'Тёмный лёд в два слоя: собирать на нём нужно дважды.'],
      lock: ['Лианы', 'Фрукт в лианах нельзя повернуть. Соберите его один раз в ряд, и лианы исчезнут.'],
      honey: ['Мёд', 'Мёд растекается! После каждого хода, в котором не лопнул ни один мёд, он заливает ещё один фрукт. Собирайте ряды рядом с мёдом, чтобы убрать его весь.'],
      crate2: ['Крепкие ящики', 'Ящик с железными полосами нужно ударить дважды.'],
      hammer: ['Молоток', 'Разбивает любую клетку, даже ящик или фрукт в лианах. Держите 3 молотка в подарок!'],
      glove: ['Перчатка', 'Меняет местами два соседних фрукта и не тратит ход. Держите 3 перчатки!'],
      shuffle: ['Перемешать', 'Перемешивает все фрукты на поле. Держите 3 штуки!'],
    },
  };
  const CHAPTERS = window.SpinletChapters || [];
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });

  const ICON = {
    star: (fill) => '<svg viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.3 6.9.9-5 4.8 1.3 6.9L12 17.4l-6.3 3.3L7 13.8 2 9l6.9-.9z" fill="' + fill + '" stroke="' + (fill === '#ffcf3a' ? '#c97800' : 'rgba(0,0,0,.25)') + '" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 7.5l1.6-3" stroke="rgba(255,255,255,.7)" stroke-width="1.6" stroke-linecap="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    fire: '<svg viewBox="0 0 24 24"><path d="M12 2.5c1 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.6 1.4-4.3 2.6-5.6.2 1.8 1 3 2.2 3.4C10.6 8.3 11.2 5.3 12 2.5z" fill="#fff"/></svg>',
    video: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="3.5" fill="rgba(255,255,255,.25)"/><path d="M10 8.8v6.4l5.2-3.2z" fill="#fff"/></svg>',
  };

  // ---------- boosters ----------
  const BOOSTERS = {
    hammer: { unlock: 7, svg: '<svg viewBox="0 0 48 48"><path d="M22 20l6 6-15 15a4.2 4.2 0 0 1-6-6z" fill="#c98a4a" stroke="#6b3a12" stroke-width="2.2" stroke-linejoin="round"/><path d="M11 37l14-14" stroke="rgba(255,255,255,.35)" stroke-width="2" stroke-linecap="round"/><path d="M19 13l8-8 4 1 11 11 1 4-8 8z" fill="#9aa7b8" stroke="#3f4a5c" stroke-width="2.2" stroke-linejoin="round"/><path d="M22 12l6-6 3 1" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg>' },
    glove: { unlock: 13, svg: '<svg viewBox="0 0 48 48"><path d="M13 26V13a3 3 0 0 1 6 0v9V9a3 3 0 0 1 6 0v13V11a3 3 0 0 1 6 0v12-7a3 3 0 0 1 6 0v14c0 8-5 13-12 13h-2c-5 0-8-3-10-6l-6-8a3 3 0 0 1 5-4z" fill="#fff" stroke="#c0392b" stroke-width="2.4" stroke-linejoin="round"/><path d="M15 38h18" stroke="#ff5a4a" stroke-width="4" stroke-linecap="round"/></svg>' },
    shuffle: { unlock: 18, svg: '<svg viewBox="0 0 48 48"><path d="M6 15h8c9 0 11 18 20 18h4M6 33h8c4 0 6-4 8-8M26 19c2-2 4-4 8-4h4" fill="none" stroke="#2f7d1f" stroke-width="5" stroke-linecap="round"/><path d="M6 15h8c9 0 11 18 20 18h4M6 33h8c4 0 6-4 8-8M26 19c2-2 4-4 8-4h4" fill="none" stroke="#7fe05a" stroke-width="2.6" stroke-linecap="round"/><path d="M36 9l7 6-7 6zM36 27l7 6-7 6z" fill="#7fe05a" stroke="#2f7d1f" stroke-width="2" stroke-linejoin="round"/></svg>' },
  };
  const BOOSTER_PRICE = 30;
  const COIN = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffcf3a" stroke="#c97800" stroke-width="2"/><circle cx="12" cy="12" r="6" fill="none" stroke="#e8a200" stroke-width="1.6"/><path d="M9 8.5l2-1.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>';

  // ---------- save ----------
  const SAVE_KEY = 'spinlet.v1';
  let save = { unlocked: 1, stars: [], best: [], sound: true, tips: {}, coins: 0, boosters: { hammer: 0, glove: 0, shuffle: 0 } };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) save = Object.assign(save, JSON.parse(raw));
    save.boosters = Object.assign({ hammer: 0, glove: 0, shuffle: 0 }, save.boosters);
  } catch (e) { /* storage unavailable */ }
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  }

  // ---------- sound (synthesized, no files) ----------
  const Sound = {
    ac: null,
    unlock() {
      if (!this.ac) {
        try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      }
      if (this.ac.state === 'suspended') this.ac.resume();
    },
    tone(freq, dur, opts) {
      if (!save.sound || !this.ac) return;
      opts = opts || {};
      const ac = this.ac, t0 = ac.currentTime + (opts.delay || 0);
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = opts.type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (opts.slide) o.frequency.exponentialRampToValueAtTime(freq * opts.slide, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(opts.vol || 0.2, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(ac.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    },
    noise(dur, from, to, vol) {
      if (!save.sound || !this.ac) return;
      const ac = this.ac, t0 = ac.currentTime;
      const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource(); src.buffer = buf;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
      f.frequency.setValueAtTime(from, t0); f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f).connect(g).connect(ac.destination);
      src.start(t0);
    },
    twist() { this.noise(0.18, 500, 2200, 0.12); this.tone(300, 0.12, { type: 'triangle', slide: 1.6, vol: 0.06 }); },
    pop(combo) {
      const base = 520 * Math.pow(2, Math.min(combo - 1, 7) * 2 / 12);
      this.tone(base, 0.16, { type: 'sine', slide: 1.5, vol: 0.22 });
      this.tone(base * 2, 0.1, { type: 'triangle', vol: 0.06, delay: 0.02 });
    },
    collect() { this.tone(1320, 0.12, { type: 'sine', vol: 0.08 }); this.tone(1760, 0.1, { type: 'sine', vol: 0.05, delay: 0.04 }); },
    rocket() { this.noise(0.35, 3000, 400, 0.18); this.tone(900, 0.3, { type: 'sawtooth', slide: 0.4, vol: 0.05 }); },
    boom() { this.noise(0.45, 900, 80, 0.3); this.tone(140, 0.45, { type: 'sine', slide: 0.35, vol: 0.35 }); },
    shimmer() { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => this.tone(f, 0.25, { type: 'sine', vol: 0.08, delay: i * 0.05 })); },
    nope() { this.tone(180, 0.15, { type: 'square', vol: 0.06, slide: 0.8 }); },
    crack() { this.noise(0.15, 4000, 1500, 0.12); this.tone(1800, 0.08, { type: 'triangle', vol: 0.05 }); },
    thud() { this.noise(0.18, 600, 200, 0.2); this.tone(120, 0.15, { type: 'sine', vol: 0.18, slide: 0.6 }); },
    snip() { this.noise(0.08, 2500, 3500, 0.1); },
    created() { this.tone(660, 0.2, { type: 'triangle', slide: 2, vol: 0.12 }); },
    click() { this.tone(700, 0.06, { type: 'triangle', vol: 0.12, slide: 1.3 }); },
    star(i) { const f = [784, 988, 1175][i]; this.tone(f, 0.5, { type: 'sine', vol: 0.18 }); this.tone(f * 1.5, 0.4, { type: 'triangle', vol: 0.05 }); },
    win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', vol: 0.16, delay: i * 0.1 })); },
    lose() { [523, 440, 349].forEach((f, i) => this.tone(f, 0.35, { type: 'triangle', vol: 0.14, delay: i * 0.14 })); },
  };
  document.addEventListener('pointerdown', () => Sound.unlock(), { capture: true });
  // ---------- settings ----------
  const GEAR = '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M19.38 10.19 L22.09 10.48 L22.09 13.52 L19.38 13.81 L18.50 15.94 L20.21 18.05 L18.05 20.21 L15.94 18.50 L13.81 19.38 L13.52 22.09 L10.48 22.09 L10.19 19.38 L8.06 18.50 L5.95 20.21 L3.79 18.05 L5.50 15.94 L4.62 13.81 L1.91 13.52 L1.91 10.48 L4.62 10.19 L5.50 8.06 L3.79 5.95 L5.95 3.79 L8.06 5.50 L10.19 4.62 L10.48 1.91 L13.52 1.91 L13.81 4.62 L15.94 5.50 L18.05 3.79 L20.21 5.95 L18.50 8.06Z M12 8.6a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 1 0 0-6.8Z" fill="currentColor"/></svg>';
  $('settings').innerHTML = GEAR;
  function renderSettings() {
    const A = window.TwistyAds;
    window.Retention.toggle($('set-sound'), 'sound', save.sound);
    const buy = $('set-noads');
    if (A && A.noAds) { buy.disabled = true; buy.innerHTML = '<span>' + t('noAdsOwned') + '</span>'; }
    else if (A && A.canBuy()) { buy.disabled = false; buy.innerHTML = '<span>' + t('removeAds') + (A.price ? ' · ' + A.price : '') + '</span>'; }
    else { buy.disabled = true; buy.innerHTML = '<span>' + t('removeAds') + '</span><small>' + t('inAppOnly') + '</small>'; }
    $('set-restore').classList.toggle('hidden', !(A && A.canBuy()));
    $('set-privacy').classList.toggle('hidden', !(A && A.hasPrivacySettings()));
  }
  $('settings').addEventListener('click', () => { Sound.click(); renderSettings(); $('settings-modal').classList.remove('hidden'); });
  $('set-close').addEventListener('click', () => { Sound.click(); $('settings-modal').classList.add('hidden'); });
  $('set-sound').addEventListener('click', () => { save.sound = !save.sound; persist(); Sound.click(); renderSettings(); });
  $('set-noads').addEventListener('click', async () => { Sound.click(); if (window.TwistyAds) await window.TwistyAds.buyRemoveAds(); renderSettings(); });
  $('set-restore').addEventListener('click', async () => { Sound.click(); if (window.TwistyAds) await window.TwistyAds.restore(); renderSettings(); });
  $('set-privacy').addEventListener('click', async () => { Sound.click(); if (window.TwistyAds) await window.TwistyAds.privacySettings(); });
  if (window.TwistyAds) window.TwistyAds.onChange(renderSettings);

  // ---------- tile sprites ----------
  const COLORS = window.SpinletArt.COLORS;
  function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mix(hex, to, k) {
    const a = hexToRgb(hex);
    const b = to === 'w' ? [255, 255, 255] : [0, 0, 0];
    return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',') + ')';
  }

  function makeSprite(color, px) {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const pad = px * 0.06;
    const g = c.getContext('2d');
    g.translate(pad, pad);
    window.SpinletArt.drawFruit(g, color, px - pad * 2);
    return c;
  }
  function makeCrate(px, hp) {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const pad = px * 0.05;
    const g = c.getContext('2d');
    g.translate(pad, pad);
    window.SpinletArt.drawCrate(g, px - pad * 2, hp);
    return c;
  }
  function makeHoney(px) {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const pad = px * 0.05;
    const g = c.getContext('2d');
    g.translate(pad, pad);
    window.SpinletArt.drawHoney(g, px - pad * 2);
    return c;
  }
  let honeySprite = null;
  function makeIceIcon(px) {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    window.SpinletArt.drawIce(c.getContext('2d'), px * 0.08, px * 0.08, px * 0.84, 1);
    return c;
  }
  let sprites = [];
  let crateSprites = [];
  let goalSprites = {};
  const ICON_URLS = COLORS.map((_, i) => makeSprite(i, 96).toDataURL());
  ICON_URLS.ice = makeIceIcon(96).toDataURL();
  ICON_URLS.crate = makeCrate(96, 1).toDataURL();
  ICON_URLS.honey = makeHoney(96).toDataURL();

  // ---------- menu / map ----------
  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    document.body.classList.toggle('in-game', id === 'game');
  }
  function renderMenu() {
    stopHint();
    const inner = $('map-inner');
    const n = LEVELS.length, gap = 104, padTop = 90, padBot = 90;
    const chGap = 80; // extra room for the chapter sign between chapters
    const H = padTop + padBot + gap * (n - 1) + chGap * Math.floor((n - 1) / 20) + 40;
    inner.style.height = H + 'px';
    const w = inner.clientWidth || 360;
    const pos = LEVELS.map((_, i) => ({ x: w / 2 + Math.sin(i * 1.05) * w * 0.27, y: H - padBot - 40 - i * gap - Math.floor(i / 20) * chGap }));
    let d = 'M' + pos[0].x + ' ' + pos[0].y;
    for (let i = 1; i < n; i++) {
      const a = pos[i - 1], b = pos[i];
      d += ' C' + a.x + ' ' + (a.y - gap * 0.55) + ' ' + b.x + ' ' + (b.y + gap * 0.55) + ' ' + b.x + ' ' + b.y;
    }
    const cur = Math.min(save.unlocked, n) - 1;
    let dDone = 'M' + pos[0].x + ' ' + pos[0].y;
    for (let i = 1; i <= cur; i++) {
      const a = pos[i - 1], b = pos[i];
      dDone += ' C' + a.x + ' ' + (a.y - gap * 0.55) + ' ' + b.x + ' ' + (b.y + gap * 0.55) + ' ' + b.x + ' ' + b.y;
    }
    const FRUIT_COL = ['#f2304f', '#ffd21f', '#f2304f', '#3b6cf2', '#9b45e6', '#ff8a14', '#e0306a', '#ffb02e', '#ff5ac8'];
    const tree = (x, y, sc, fc) => '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')">' +
      '<ellipse cx="0" cy="34" rx="26" ry="7" fill="rgba(30,70,10,.3)"/>' +
      '<rect x="-6" y="6" width="12" height="28" rx="4" fill="#8a5a2b" stroke="#4a2a10" stroke-width="3"/>' +
      '<circle cx="0" cy="-10" r="26" fill="#4fae2e" stroke="#25651a" stroke-width="3.5"/>' +
      '<circle cx="-16" cy="2" r="16" fill="#5cc236" stroke="#25651a" stroke-width="3.5"/>' +
      '<circle cx="16" cy="2" r="16" fill="#5cc236" stroke="#25651a" stroke-width="3.5"/>' +
      '<circle cx="-8" cy="-18" r="8" fill="rgba(255,255,255,.25)"/>' +
      ['-10 -2', '12 -12', '8 6', '-4 -22'].map((xy) => { const [cx, cy] = xy.split(' '); return '<circle cx="' + cx + '" cy="' + cy + '" r="5.5" fill="' + fc + '" stroke="rgba(0,0,0,.4)" stroke-width="2"/><circle cx="' + (cx - 1.8) + '" cy="' + (cy - 1.8) + '" r="1.6" fill="rgba(255,255,255,.8)"/>'; }).join('') + '</g>';
    const bush = (x, y) => '<g transform="translate(' + x + ' ' + y + ')"><ellipse cy="10" rx="24" ry="5" fill="rgba(30,70,10,.25)"/>' +
      '<circle cx="-12" cy="0" r="12" fill="#4fae2e" stroke="#25651a" stroke-width="3"/><circle cx="12" cy="0" r="12" fill="#4fae2e" stroke="#25651a" stroke-width="3"/><circle cx="0" cy="-7" r="14" fill="#5cc236" stroke="#25651a" stroke-width="3"/><circle cx="-4" cy="-12" r="4" fill="rgba(255,255,255,.3)"/></g>';
    const mushroom = (x, y) => '<g transform="translate(' + x + ' ' + y + ')"><rect x="-4" y="-2" width="8" height="12" rx="3" fill="#fff4dc" stroke="#8a6a3a" stroke-width="2"/><path d="M-12 0 C-12 -14 12 -14 12 0Z" fill="#e8402f" stroke="#7a1a0f" stroke-width="2.5"/><circle cx="-4" cy="-6" r="2.2" fill="#fff"/><circle cx="5" cy="-4" r="1.8" fill="#fff"/></g>';
    const flower = (x, y, col) => '<g transform="translate(' + x + ' ' + y + ')">' +
      '<path d="M0 0 V14" stroke="#2f8a1f" stroke-width="3"/>' +
      [0, 72, 144, 216, 288].map((a) => '<circle cx="' + (Math.cos(a * Math.PI / 180) * 6).toFixed(1) + '" cy="' + (Math.sin(a * Math.PI / 180) * 6).toFixed(1) + '" r="5" fill="' + col + '" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/>').join('') +
      '<circle r="3.5" fill="#ffd84d"/></g>';
    let deco = '';
    for (let i = 0; i < n; i++) {
      const side = Math.sin(i * 1.05) > 0 ? -1 : 1;
      const x = w / 2 + side * w * 0.33;
      const fc = FRUIT_COL[Math.floor(i / 20) % FRUIT_COL.length];
      if (i % 4 === 0) deco += tree(Math.max(30, Math.min(w - 30, x)), pos[i].y - 20, 0.9 + (i % 3) * 0.1, fc);
      else if (i % 4 === 2) deco += bush(Math.max(28, Math.min(w - 28, x)), pos[i].y) + (i % 8 === 2 ? mushroom(Math.max(16, Math.min(w - 16, x + side * 30)), pos[i].y + 22) : '');
      else deco += flower(Math.max(20, Math.min(w - 20, x + side * 10)), pos[i].y, ['#ff7aa8', '#fff', '#ffb02e'][i % 3]) +
        flower(Math.max(20, Math.min(w - 20, x - side * 22)), pos[i].y + 26, ['#fff', '#ff7aa8', '#b27aff'][i % 3]);
    }
    const rnd = (k) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    const stone = (x, y) => '<g transform="translate(' + x + ' ' + y + ')"><ellipse cx="0" cy="0" rx="9" ry="6" fill="#c9c2b0" stroke="#7d7462" stroke-width="2"/><ellipse cx="-2" cy="-2" rx="3.5" ry="2" fill="rgba(255,255,255,.5)"/></g>';
    for (let i = 0; i < n; i++) {
      const side = Math.sin(i * 1.05) > 0 ? 1 : -1;
      const x = Math.max(18, Math.min(w - 18, w / 2 + side * w * (0.36 + rnd(i) * 0.1)));
      const y = pos[i].y + gap * 0.5 * (rnd(i + 7) - 0.5);
      const kind = Math.floor(rnd(i + 3) * 4);
      if (kind === 0) deco += stone(x, y) + stone(x + 12, y + 6);
      else if (kind === 1) deco += flower(x, y, '#fff') + flower(x + 14, y + 10, '#ffd84d');
      else if (kind === 2) deco += mushroom(x, y);
      else deco += flower(x, y, '#ff7aa8');
    }
    const banners = [];
    for (let i = 0; i < n; i += 20) {
      const ch = CHAPTERS[Math.floor(i / 20)];
      if (ch) banners.push({ y: i === 0 ? pos[0].y + 70 : pos[i].y + (gap + chGap) / 2, n: Math.floor(i / 20) + 1, text: ch[LANG] });
    }
    // chapter grounds: each garden gets its own meadow tint with a wavy edge
    const GROUND = [['#8fd858', '#6cc23c'], ['#c2e05a', '#93c93a'], ['#7fd06a', '#4fae3a'], ['#5fbf8a', '#3a9a6a'], ['#a9c86a', '#7aa84a'],
      ['#f3d98a', '#e2bb5a'], ['#9ad86a', '#6cb84a'], ['#e8cf6a', '#cfae3e'], ['#8ee0b0', '#5cc28a']];
    let ground = '<defs>';
    GROUND.forEach((gc, k) => { ground += '<linearGradient id="gr' + k + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + gc[0] + '"/><stop offset="1" stop-color="' + gc[1] + '"/></linearGradient>'; });
    ground += '<pattern id="grass" width="60" height="50" patternUnits="userSpaceOnUse"><path d="M10 30 q2-8 4-10 q0 6 1 10 q2-9 5-11 q-2 7-1 11z M42 12 q2-6 3-8 q0 5 1 8 q2-7 4-8 q-2 5-1 8z" fill="rgba(20,80,10,.18)"/><circle cx="30" cy="42" r="1.6" fill="rgba(255,255,255,.35)"/></pattern></defs>';
    const nCh = Math.ceil(n / 20);
    const edge = (k) => (k <= 0 ? H + 40 : k >= nCh ? -40 : pos[k * 20].y + (gap + chGap) / 2);
    for (let k = 0; k < nCh; k++) {
      const yb = edge(k), yt = edge(k + 1);
      let path = 'M0 ' + yb + ' L0 ' + yt;
      for (let x = 0; x <= w; x += w / 6) path += ' Q' + (x + w / 12) + ' ' + (yt - 14) + ' ' + (x + w / 6) + ' ' + yt;
      path += ' L' + w + ' ' + yb + ' Z';
      ground += '<path d="' + path + '" fill="url(#gr' + (k % GROUND.length) + ')"/>';
    }
    ground += '<rect width="' + w + '" height="' + H + '" fill="url(#grass)"/>';
    let html = '<svg viewBox="0 0 ' + w + ' ' + H + '" preserveAspectRatio="none">' + ground + deco +
      '<path d="' + d + '" fill="none" stroke="#9c6a2e" stroke-width="30" stroke-linecap="round"/>' +
      '<path d="' + d + '" fill="none" stroke="#f3d9a0" stroke-width="24" stroke-linecap="round"/>' +
      (cur > 0 ? '<path d="' + dDone + '" fill="none" stroke="#ffcf3a" stroke-width="12" stroke-linecap="round"/>' : '') +
      '<path d="' + d + '" fill="none" stroke="rgba(156,106,46,.55)" stroke-width="4" stroke-dasharray="3 16" stroke-linecap="round"/>' +
      '</svg>';
    for (const b of banners) html += '<div class="chapter-sign" style="top:' + b.y + 'px"><small>' + t('chapter') + ' ' + b.n + '</small>' + b.text + '</div>';
    html += '<div class="pin" style="left:' + pos[cur].x + 'px;top:' + pos[cur].y + 'px"><svg viewBox="0 0 52 62"><path d="M26 60 C20 50 4 40 4 24 a22 22 0 0 1 44 0 C48 40 32 50 26 60Z" fill="#fff" stroke="#c0420f" stroke-width="3"/></svg><img src="' + ICON_URLS[0] + '" alt=""></div>';
    LEVELS.forEach((lv, i) => {
      const s = save.stars[i] || 0;
      const locked = i + 1 > save.unlocked;
      const cls = (locked ? 'locked' : i === cur ? 'current' : s ? 'done' : '') + (lv.tier === 'hard' || lv.tier === 'boss' ? ' hard' : '');
      const stars = !locked && s ? '<span class="nstars">' + [0, 1, 2].map((k) => ICON.star(k < s ? '#ffcf3a' : 'rgba(255,255,255,.3)')).join('') + '</span>' : '';
      html += '<button class="node ' + cls + '" data-i="' + i + '" style="left:' + pos[i].x + 'px;top:' + pos[i].y + 'px"' + (locked ? ' disabled' : '') + '>' +
        (locked ? ICON.lock : i + 1) + stars + (!locked && (lv.tier === 'hard' || lv.tier === 'boss') ? '<span class="skull">' + ICON.fire + '</span>' : '') + '</button>';
    });
    inner.innerHTML = html;
    inner.querySelectorAll('.node:not(.locked)').forEach((b) => b.addEventListener('click', () => { Sound.click(); startLevel(+b.dataset.i); }));
    $('coins').innerHTML = COIN + '<b>' + save.coins + '</b>';
    if (window.Retention && !document.body.classList.contains('shot')) window.Retention.starChest((save.stars || []).reduce((a, b) => a + (b || 0), 0), $('coins').parentNode, $('coins'));
    $('play').textContent = t('play') + (cur + 1);
    $('play').onclick = () => { Sound.click(); startLevel(cur); };
    show('menu');
    if (window.TwistyAds) window.TwistyAds.showBanner();
    if (window.Retention && !document.body.classList.contains('shot')) setTimeout(() => { if ($('menu').classList.contains('active') && $('modal').classList.contains('hidden')) window.Retention.daily(); }, 1800);
    const map = $('map');
    map.scrollTop = pos[cur].y - map.clientHeight / 2;
  }
  window.addEventListener('resize', () => { if ($('menu').classList.contains('active')) renderMenu(); });

  // ---------- game state ----------
  const canvas = $('board');
  const ctx = canvas.getContext('2d');
  let cell = 48, dpr = 1;
  let state = null;
  let hover = null;
  let dying = [];

  function startLevel(idx) {
    const lv = LEVELS[idx];
    const grid = L.newBoard(lv.colors, L.seeded(lv.seed || idx + 1), lv.layout);
    L.ensureMove(grid);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const tl = grid[r][c];
      if (!tl) continue;
      tl.x = c; tl.y = r - ROWS - 1; tl.scale = 1; tl.anim = null;
    }
    state = {
      idx, lv, grid, movesLeft: lv.moves, need: Object.assign({}, lv.goals), shown: Object.assign({}, lv.goals),
      busy: true, over: false, score: 0, extraUsed: false, lastAct: performance.now(), hint: null, mode: null, sel: null,
    };
    dying = [];
    $('lvl-num').textContent = idx + 1;
    $('score').textContent = '0';
    renderGoals();
    renderMoves();
    renderBoosters();
    hideModal();
    if (window.TwistyAds) window.TwistyAds.hideBanner();
    show('game');
    resize();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (grid[r][c]) moveTo(grid[r][c], c, r, 420 + (ROWS - r) * 35 + c * 18, easeOutBack);
    }
    toast(lv.tier === 'boss' ? t('bossLevel') : lv.tier === 'hard' ? t('hardLevel') : t('level') + ' ' + (idx + 1));
    const st = state;
    wait(420 + ROWS * 35 + COLS * 18).then(() => {
      if (state !== st) return;
      const intros = [];
      if (idx === 0 && !save.tips.how) intros.push('how');
      if (lv.tip && !save.tips[lv.tip]) intros.push(lv.tip);
      for (const id of Object.keys(BOOSTERS)) if (idx + 1 >= BOOSTERS[id].unlock && !save.tips[id]) intros.push(id);
      const next = () => {
        if (state !== st) return;
        const id = intros.shift();
        if (!id) { st.busy = false; st.lastAct = performance.now(); return; }
        if (BOOSTERS[id]) { save.boosters[id] += 3; persist(); renderBoosters(); }
        showTip(id, next);
      };
      next();
    });
  }

  function renderGoals() {
    const box = $('goals');
    box.innerHTML = '';
    for (const k of Object.keys(state.shown)) {
      const left = Math.max(0, state.shown[k]);
      const d = document.createElement('div');
      d.className = 'goal';
      d.dataset.color = k;
      d.innerHTML = '<img src="' + ICON_URLS[k] + '" alt="">' + (left === 0 ? '<span class="check">' + ICON.check + '</span>' : '<b>' + left + '</b>');
      box.appendChild(d);
    }
  }
  function goalEl(k) { return document.querySelector('.goal[data-color="' + k + '"]'); }
  function bumpGoal(k) {
    const el = goalEl(k);
    if (!el) return;
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    setTimeout(() => el.classList.remove('bump'), 140);
  }
  function renderMoves() {
    $('moves').textContent = state.movesLeft;
    $('moves').parentElement.classList.toggle('low', state.movesLeft <= 5);
  }

  // ---------- animation helpers ----------
  const now = () => performance.now();
  const wait = (ms) => new Promise((res) => setTimeout(res, ms));
  const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
  const easeIn = (p) => p * p;
  const easeOutBack = (p) => { const c = 1.5; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
  const easeOutBounce = (p) => {
    const n = 7.5625, d = 2.75;
    if (p < 1 / d) return n * p * p;
    if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75;
    if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375;
    return n * (p -= 2.625 / d) * p + 0.984375;
  };

  function moveTo(tile, x, y, dur, ease) {
    tile.anim = { type: 'move', fx: tile.x, fy: tile.y, tx: x, ty: y, t0: now(), dur, ease: ease || easeInOut };
  }
  function rotateAround(tile, px, py, dur, dir) {
    const cx = tile.x + 0.5 - px, cy = tile.y + 0.5 - py;
    tile.anim = { type: 'rot', px, py, a0: Math.atan2(cy, cx), rad: Math.hypot(cx, cy), t0: now(), dur, dir: dir || 1 };
  }
  function pop(tile, dur) { tile.anim = { type: 'pop', t0: now(), dur }; }
  function stepAnim(tile, tnow) {
    const a = tile.anim;
    if (!a) return;
    const p = Math.min(1, Math.max(0, (tnow - a.t0) / a.dur));
    if (a.type === 'move') {
      const e = a.ease(p);
      tile.x = a.fx + (a.tx - a.fx) * e;
      tile.y = a.fy + (a.ty - a.fy) * e;
    } else if (a.type === 'rot') {
      const ang = a.a0 + a.dir * (Math.PI / 2) * easeInOut(p);
      tile.x = a.px + a.rad * Math.cos(ang) - 0.5;
      tile.y = a.py + a.rad * Math.sin(ang) - 0.5;
      tile.scale = 1 + 0.12 * Math.sin(Math.PI * p);
    } else if (a.type === 'wiggle') {
      tile.x = Math.round(tile.x) + Math.sin(p * Math.PI * 6) * 0.06 * (1 - p);
    } else if (a.type === 'grow') {
      tile.scale = 1.5 - 0.5 * easeOutBack(p);
      tile.flash = 1 - p;
    } else if (a.type === 'pop') {
      tile.scale = p < 0.35 ? 1 + p * 0.7 : 1.25 * (1 - (p - 0.35) / 0.65);
      tile.flash = p < 0.35 ? p / 0.35 : 1;
    }
    if (p >= 1) {
      if (a.type === 'move') { tile.x = a.tx; tile.y = a.ty; }
      if (a.type === 'rot') { tile.x = Math.round(tile.x); tile.y = Math.round(tile.y); tile.scale = 1; }
      if (a.type === 'grow') { tile.scale = 1; tile.flash = 0; }
      if (a.type === 'wiggle') tile.x = Math.round(tile.x);
      tile.anim = null;
    }
  }

  function resize() {
    const wrap = $('board-wrap');
    const w = wrap.clientWidth - 18, h = wrap.clientHeight - 26;
    cell = Math.floor(Math.min(w / COLS, h / ROWS, 66));
    dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.style.width = cell * COLS + 'px';
    canvas.style.height = cell * ROWS + 'px';
    canvas.width = Math.round(cell * COLS * dpr);
    canvas.height = Math.round(cell * ROWS * dpr);
    sprites = COLORS.map((_, i) => makeSprite(i, Math.round(cell * dpr)));
    crateSprites = [null, makeCrate(Math.round(cell * dpr), 1), makeCrate(Math.round(cell * dpr), 2)];
    honeySprite = makeHoney(Math.round(cell * dpr));
    goalSprites = { ice: makeIceIcon(Math.round(cell * dpr)), crate: crateSprites[1], honey: honeySprite };
    FX.resize();
  }
  window.addEventListener('resize', () => { if (state && $('game').classList.contains('active')) resize(); });

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  // The board bed: a soft cream tray that follows the board shape, with bevelled checker cells.
  let bed = null;
  function buildBed(G) {
    const cv = document.createElement('canvas');
    cv.width = Math.round(cell * COLS * dpr); cv.height = Math.round(cell * ROWS * dpr);
    const g = cv.getContext('2d');
    g.scale(dpr, dpr);
    const on = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS && !G.hole[r][c];
    // tray outline that hugs the board shape (holes show the wooden frame)
    const tray = (inset, color) => {
      g.fillStyle = color;
      const R = Math.min(cell * 0.3, 14);
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (!on(r, c)) continue;
        const L0 = !on(r, c - 1), R0 = !on(r, c + 1), T0 = !on(r - 1, c), B0 = !on(r + 1, c);
        const x0 = c * cell + (L0 ? inset : 0), x1 = (c + 1) * cell - (R0 ? inset : 0);
        const y0 = r * cell + (T0 ? inset : 0), y1 = (r + 1) * cell - (B0 ? inset : 0);
        const tl = T0 && L0 ? R : 0, tr = T0 && R0 ? R : 0, br = B0 && R0 ? R : 0, bl = B0 && L0 ? R : 0;
        g.beginPath();
        g.moveTo(x0 + tl, y0);
        g.lineTo(x1 - tr, y0); if (tr) g.arcTo(x1, y0, x1, y0 + tr, tr);
        g.lineTo(x1, y1 - br); if (br) g.arcTo(x1, y1, x1 - br, y1, br);
        g.lineTo(x0 + bl, y1); if (bl) g.arcTo(x0, y1, x0, y1 - bl, bl);
        g.lineTo(x0, y0 + tl); if (tl) g.arcTo(x0, y0, x0 + tl, y0, tl);
        g.closePath();
        g.fill();
      }
    };
    tray(0, '#a8692c');
    tray(2, '#e9cf98');
    const grad = g.createLinearGradient(0, 0, 0, cell * ROWS);
    grad.addColorStop(0, 'rgba(255,255,255,.18)'); grad.addColorStop(1, 'rgba(120,70,10,.12)');
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = grad; g.fillRect(0, 0, cell * COLS, cell * ROWS);
    g.globalCompositeOperation = 'source-over';
    const m = Math.max(2, cell * 0.05), rr = cell * 0.2;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (!on(r, c)) continue;
      const x = c * cell + m, y = r * cell + m, w = cell - m * 2;
      const light = (r + c) % 2 === 0;
      // bevel: dark lip on top, light lip below
      g.fillStyle = 'rgba(140,85,25,.28)';
      roundRect(g, x, y - 1, w, w, rr); g.fill();
      g.fillStyle = 'rgba(255,255,255,.7)';
      roundRect(g, x, y + 1.5, w, w, rr); g.fill();
      const cg = g.createLinearGradient(0, y, 0, y + w);
      if (light) { cg.addColorStop(0, '#fff3d2'); cg.addColorStop(1, '#fbe6b4'); }
      else { cg.addColorStop(0, '#f6e0ac'); cg.addColorStop(1, '#efd192'); }
      g.fillStyle = cg;
      roundRect(g, x, y, w, w, rr); g.fill();
    }
    return { cv, grid: G, cell, dpr };
  }

  function drawTile(tile) {
    const s = tile.scale == null ? 1 : tile.scale;
    if (s <= 0.01) return;
    const size = cell * s;
    const x = tile.x * cell + cell / 2 - size / 2;
    const y = tile.y * cell + cell / 2 - size / 2;
    const img = tile.honey ? honeySprite : tile.crate != null ? crateSprites[Math.max(1, Math.min(2, tile.crate))] : sprites[tile.color];
    ctx.drawImage(img, x, y, size, size);
    if (tile.special) drawSpecial(tile.special, x, y, size);
    if (tile.lock) window.SpinletArt.drawVines(ctx, x, y, size);
    if (tile.flash) {
      ctx.globalAlpha = 0.6 * tile.flash;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(img, x, y, size, size);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }
  }

  function drawSpecial(kind, x, y, size) {
    const tnow = now();
    const cx = x + size / 2, cy = y + size / 2;
    ctx.save();
    if (kind === 'row' || kind === 'col') {
      ctx.translate(cx, cy);
      if (kind === 'col') ctx.rotate(Math.PI / 2);
      roundRect(ctx, -size * 0.4, -size * 0.4, size * 0.8, size * 0.8, size * 0.2);
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      for (let i = -1; i <= 1; i++) ctx.fillRect(-size * 0.5, i * size * 0.2 - size * 0.045, size, size * 0.09);
      ctx.restore();
      ctx.save();
      ctx.translate(cx, cy);
      if (kind === 'col') ctx.rotate(Math.PI / 2);
      const wob = Math.sin(tnow / 160) * size * 0.03;
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = 'rgba(0,0,0,.35)';
      ctx.lineWidth = size * 0.03;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sgn * (size * 0.5 + wob), 0);
        ctx.lineTo(sgn * (size * 0.3 + wob), -size * 0.13);
        ctx.lineTo(sgn * (size * 0.3 + wob), size * 0.13);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (kind === 'bomb') {
      const pulse = 1 + 0.08 * Math.sin(tnow / 140);
      const R = size * 0.22 * pulse;
      const glow = ctx.createRadialGradient(cx, cy, R * 0.5, cx, cy, R * 2.2);
      glow.addColorStop(0, 'rgba(255,220,120,.85)');
      glow.addColorStop(1, 'rgba(255,140,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(cx, cy, R * 2.2, 0, Math.PI * 2); ctx.fill();
      const body = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      body.addColorStop(0, '#6b6b80'); body.addColorStop(1, '#14121f');
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = size * 0.035;
      ctx.stroke();
      ctx.fillStyle = Math.sin(tnow / 70) > 0 ? '#fff6a0' : '#ff9a1f';
      ctx.beginPath(); ctx.arc(cx + R * 0.7, cy - R * 0.85, size * 0.06, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'rainbow') {
      const rot = tnow / 500;
      let grad;
      if (ctx.createConicGradient) {
        grad = ctx.createConicGradient(rot, cx, cy);
        ['#ff3b5c', '#ffc21a', '#22c55e', '#2f86ff', '#a855f7', '#ff3b5c'].forEach((col, i) => grad.addColorStop(i / 5, col));
      } else grad = '#fff';
      ctx.lineWidth = size * 0.12;
      ctx.strokeStyle = grad;
      ctx.shadowColor = '#fff'; ctx.shadowBlur = size * 0.2;
      ctx.beginPath(); ctx.arc(cx, cy, size * 0.36, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      const r1 = size * 0.17, r2 = size * 0.05;
      ctx.translate(cx, cy); ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(0, -r1); ctx.quadraticCurveTo(r2, -r2, r1, 0); ctx.quadraticCurveTo(r2, r2, 0, r1);
      ctx.quadraticCurveTo(-r2, r2, -r1, 0); ctx.quadraticCurveTo(-r2, -r2, 0, -r1); ctx.fill();
    }
    ctx.restore();
  }

  function drawHighlight(pc, pr, alpha, blocked) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = blocked ? '#ff5a4a' : '#fff';
    ctx.lineWidth = Math.max(3, cell * 0.07);
    ctx.shadowColor = '#fff6a8'; ctx.shadowBlur = cell * 0.4;
    roundRect(ctx, (pc - 1) * cell + 3, (pr - 1) * cell + 3, cell * 2 - 6, cell * 2 - 6, cell * 0.32);
    ctx.stroke();
    ctx.restore();
    // rotate marker
    const x = pc * cell, y = pr * cell, R = cell * 0.26;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ffd34a';
    ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#6a3200'; ctx.lineWidth = Math.max(2, cell * 0.055); ctx.lineCap = 'round';
    const r = R * 0.52;
    ctx.beginPath(); ctx.arc(x, y, r, -Math.PI * 0.95, Math.PI * 0.35); ctx.stroke();
    const ex = x + r * Math.cos(Math.PI * 0.35), ey = y + r * Math.sin(Math.PI * 0.35);
    ctx.fillStyle = '#6a3200';
    ctx.beginPath(); ctx.moveTo(ex + R * 0.32, ey - R * 0.1); ctx.lineTo(ex - R * 0.2, ey + R * 0.32); ctx.lineTo(ex - R * 0.12, ey - R * 0.3); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function frame() {
    requestAnimationFrame(frame);
    const tnow = now();
    FX.draw(tnow);
    if (!state || !$('game').classList.contains('active')) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cell * COLS, cell * ROWS);

    // board bed (cached), ice on top of it
    const G = state.grid;
    if (!bed || bed.grid !== G || bed.cell !== cell || bed.dpr !== dpr) bed = buildBed(G);
    ctx.drawImage(bed.cv, 0, 0, cell * COLS, cell * ROWS);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (!G.hole[r][c] && G.ice[r][c] > 0) window.SpinletArt.drawIce(ctx, c * cell + 1, r * cell + 1, cell - 2, G.ice[r][c]);
    }

    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const tl = state.grid[r][c];
      if (!tl) continue;
      stepAnim(tl, tnow);
      drawTile(tl);
    }
    dying = dying.filter((tl) => { stepAnim(tl, tnow); drawTile(tl); return !!tl.anim; });

    const idle = !state.busy && !state.over;
    drawGlints(tnow, idle);
    if (state.mode && idle) { drawModeOverlay(tnow); return; }
    if (hover && idle) drawHighlight(hover.pc, hover.pr, 1, !L.canRotate(G, hover.pc, hover.pr));
    else if (idle && !hover) {
      if (!state.hint && tnow - state.lastAct > (state.idx < 10 ? 3000 : 6000)) state.hint = findHint();
      if (state.hint) drawHighlight(state.hint.pc, state.hint.pr, 0.45 + 0.4 * Math.sin(tnow / 220));
    }
  }

  // Little twinkles that wander over resting fruit.
  let glints = [], nextGlint = 0;
  function drawGlints(tnow, idle) {
    if (idle && tnow > nextGlint) {
      nextGlint = tnow + 350 + Math.random() * 500;
      const r = Math.floor(Math.random() * ROWS), c = Math.floor(Math.random() * COLS);
      const tl = state.grid[r][c];
      if (tl && tl.crate == null && !tl.anim) glints.push({ tl, t0: tnow, dx: 0.28 + Math.random() * 0.12, dy: 0.26 + Math.random() * 0.12 });
    }
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(255,255,255,.9)'; ctx.shadowBlur = cell * 0.15;
    glints = glints.filter((gl) => {
      const k = (tnow - gl.t0) / 600;
      if (k >= 1 || gl.tl.scale !== 1 && gl.tl.scale != null) return false;
      const x = (gl.tl.x + gl.dx) * cell, y = (gl.tl.y + gl.dy) * cell, sz = cell * 0.16 * Math.sin(Math.PI * k);
      ctx.beginPath();
      ctx.moveTo(x, y - sz); ctx.quadraticCurveTo(x, y, x + sz, y); ctx.quadraticCurveTo(x, y, x, y + sz);
      ctx.quadraticCurveTo(x, y, x - sz, y); ctx.quadraticCurveTo(x, y, x, y - sz); ctx.fill();
      return true;
    });
    ctx.restore();
  }

  function drawModeOverlay(tnow) {
    ctx.save();
    ctx.strokeStyle = state.mode === 'hammer' ? '#ffd34a' : '#fff';
    ctx.lineWidth = Math.max(3, cell * 0.06);
    ctx.globalAlpha = 0.55 + 0.35 * Math.sin(tnow / 200);
    roundRect(ctx, 2, 2, cell * COLS - 4, cell * ROWS - 4, cell * 0.3);
    ctx.stroke();
    if (state.sel) {
      ctx.globalAlpha = 1;
      ctx.shadowColor = '#fff6a8'; ctx.shadowBlur = cell * 0.4;
      roundRect(ctx, state.sel.c * cell + 3, state.sel.r * cell + 3, cell - 6, cell - 6, cell * 0.25);
      ctx.stroke();
    }
    ctx.restore();
  }

  function findHint() {
    let best = null, bestScore = 0;
    for (let pr = 1; pr < ROWS; pr++) for (let pc = 1; pc < COLS; pc++) {
      if (!L.canRotate(state.grid, pc, pr)) continue;
      const v = L.moveValue(state.grid, pc, pr, state.need);
      if (v > bestScore) { bestScore = v; best = { pc, pr }; }
    }
    return best;
  }
  function stopHint() { if (state) { state.hint = null; state.lastAct = now(); } }

  // ---------- effects layer ----------
  const FX = (function () {
    const cv = $('fx'), g = cv.getContext('2d');
    let items = [], W = 0, H = 0, r = 1;
    function resizeFx() {
      const rect = cv.getBoundingClientRect();
      r = Math.min(3, window.devicePixelRatio || 1);
      W = rect.width; H = rect.height;
      cv.width = Math.round(W * r); cv.height = Math.round(H * r);
    }
    window.addEventListener('resize', resizeFx);
    function star4(x, y, s) {
      g.beginPath();
      g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s);
      g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.fill();
    }
    function draw(tnow) {
      if (!W) resizeFx();
      g.setTransform(r, 0, 0, r, 0, 0);
      g.clearRect(0, 0, W, H);
      items = items.filter((it) => {
        const k = (tnow - it.t0) / it.dur;
        if (k < 0) return true;
        if (k >= 1) { if (it.done) it.done(); return false; }
        it.draw(k);
        return true;
      });
    }
    function add(it) { it.t0 = it.t0 || now(); items.push(it); }
    return {
      resize: resizeFx,
      draw,
      appPoint(el, fx, fy) {
        const a = cv.getBoundingClientRect(), b = el.getBoundingClientRect();
        return { x: b.left - a.left + b.width * fx, y: b.top - a.top + b.height * fy };
      },
      burst(x, y, color, n) {
        for (let i = 0; i < n; i++) {
          const ang = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 90, sz = 2 + Math.random() * 4;
          add({ dur: 420 + Math.random() * 250, draw(k) {
            g.globalAlpha = 1 - k; g.fillStyle = color;
            g.beginPath(); g.arc(x + Math.cos(ang) * sp * k, y + Math.sin(ang) * sp * k + 60 * k * k, sz * (1 - k * 0.6), 0, Math.PI * 2); g.fill();
            g.globalAlpha = 1;
          } });
        }
        for (let i = 0; i < 2; i++) {
          const ang = Math.random() * Math.PI * 2, sp = 20 + Math.random() * 40;
          add({ dur: 500, draw(k) {
            g.globalAlpha = 1 - k; g.fillStyle = '#fff';
            star4(x + Math.cos(ang) * sp * k, y + Math.sin(ang) * sp * k, 9 * Math.sin(Math.PI * k));
            g.globalAlpha = 1;
          } });
        }
        add({ dur: 300, draw(k) {
          g.globalAlpha = (1 - k) * 0.8; g.strokeStyle = '#fff'; g.lineWidth = 3 * (1 - k);
          g.beginPath(); g.arc(x, y, 8 + 26 * k, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
        } });
      },
      sparkles(x, y, n) {
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5, sp = 40 + Math.random() * 50;
          add({ t0: now() + i * 30, dur: 650, draw(k) {
            g.globalAlpha = 1 - k; g.fillStyle = i % 2 ? '#fff6a8' : '#fff';
            star4(x + Math.cos(ang) * sp * k, y + Math.sin(ang) * sp * k, 10 * Math.sin(Math.PI * k));
            g.globalAlpha = 1;
          } });
        }
      },
      text(x, y, str, color, size) {
        add({ dur: 900, draw(k) {
          const s = k < 0.15 ? 0.5 + (k / 0.15) * 0.6 : k < 0.25 ? 1.1 - (k - 0.15) : 1;
          g.save();
          g.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
          g.translate(x, y - 40 * k); g.scale(s, s);
          g.font = '900 ' + size + 'px Nunito, system-ui, sans-serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.lineJoin = 'round'; g.lineWidth = size * 0.22; g.strokeStyle = color;
          g.strokeText(str, 0, 0); g.fillStyle = '#fff'; g.fillText(str, 0, 0);
          g.restore();
        } });
      },
      fly(img, from, to, size, delay, done) {
        const cx = (from.x + to.x) / 2 + (Math.random() - 0.5) * 120, cy = Math.min(from.y, to.y) - 60 - Math.random() * 60;
        add({ t0: now() + delay, dur: 560, done, draw(k) {
          const e = easeInOut(k);
          const x = (1 - e) * (1 - e) * from.x + 2 * (1 - e) * e * cx + e * e * to.x;
          const y = (1 - e) * (1 - e) * from.y + 2 * (1 - e) * e * cy + e * e * to.y;
          const s = size * (1 + 0.35 * Math.sin(Math.PI * k) - 0.35 * e);
          g.drawImage(img, x - s / 2, y - s / 2, s, s);
        } });
      },
      beam(x1, y1, x2, y2, color, width) {
        add({ dur: 420, draw(k) {
          const grow = Math.min(1, k * 4);
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
          const ax = mx + (x1 - mx) * grow, ay = my + (y1 - my) * grow;
          const bx = mx + (x2 - mx) * grow, by = my + (y2 - my) * grow;
          g.save();
          g.globalAlpha = k < 0.5 ? 1 : 1 - (k - 0.5) * 2;
          g.lineCap = 'round';
          g.strokeStyle = color; g.lineWidth = width * (1.2 - k * 0.6);
          g.shadowColor = color; g.shadowBlur = width;
          g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
          g.strokeStyle = '#fff'; g.lineWidth = width * 0.4 * (1 - k * 0.6);
          g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
          g.restore();
        } });
      },
      shock(x, y, radius) {
        add({ dur: 450, draw(k) {
          g.save();
          g.globalAlpha = 1 - k;
          const gr = g.createRadialGradient(x, y, 0, x, y, radius * (0.4 + k));
          gr.addColorStop(0, 'rgba(255,240,180,.9)'); gr.addColorStop(0.6, 'rgba(255,150,40,.5)'); gr.addColorStop(1, 'rgba(255,120,0,0)');
          g.fillStyle = gr;
          g.beginPath(); g.arc(x, y, radius * (0.4 + k), 0, Math.PI * 2); g.fill();
          g.strokeStyle = '#fff'; g.lineWidth = 5 * (1 - k);
          g.beginPath(); g.arc(x, y, radius * (0.3 + k * 1.1), 0, Math.PI * 2); g.stroke();
          g.restore();
        } });
      },
      zap(x1, y1, x2, y2, color) {
        const pts = [];
        const n = 6;
        for (let i = 0; i <= n; i++) {
          const f = i / n, j = i === 0 || i === n ? 0 : (Math.random() - 0.5) * 22;
          pts.push([x1 + (x2 - x1) * f - (y2 - y1) / 200 * j, y1 + (y2 - y1) * f + (x2 - x1) / 200 * j]);
        }
        add({ dur: 380, draw(k) {
          const upto = Math.min(n, Math.ceil(k * 3 * n));
          g.save();
          g.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
          g.lineJoin = 'round'; g.lineCap = 'round';
          g.shadowColor = color; g.shadowBlur = 12;
          for (const [w, c] of [[6, color], [2, '#fff']]) {
            g.strokeStyle = c; g.lineWidth = w;
            g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i <= upto; i++) g.lineTo(pts[i][0], pts[i][1]);
            g.stroke();
          }
          g.restore();
        } });
      },
      confetti() {
        const cols = ['#ff3b5c', '#ffc21a', '#22c55e', '#2f86ff', '#a855f7', '#ff7a1a', '#ffffff'];
        for (let i = 0; i < 120; i++) {
          const x0 = Math.random() * W, vx = (Math.random() - 0.5) * 120, rot = Math.random() * 6, vr = (Math.random() - 0.5) * 14;
          const w = 6 + Math.random() * 6, h = 10 + Math.random() * 8, c = cols[i % cols.length];
          add({ t0: now() + Math.random() * 500, dur: 2200 + Math.random() * 1200, draw(k) {
            const y = -20 + (H + 40) * k, x = x0 + vx * k + Math.sin(k * 12 + i) * 18;
            g.save(); g.translate(x, y); g.rotate(rot + vr * k); g.scale(1, Math.cos(k * 20 + i));
            g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
          } });
        }
      },
    };
  })();

  function toast(str, small) {
    const el = $('toast');
    el.textContent = str;
    el.classList.toggle('small', !!small);
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  }
  function shake() {
    const f = $('board-frame');
    f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
  }
  function cellPoint(r, c) {
    const p = FX.appPoint(canvas, 0, 0);
    return { x: p.x + (c + 0.5) * cell, y: p.y + (r + 0.5) * cell };
  }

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
  canvas.addEventListener('pointerdown', (e) => { downPivot = pivotAt(e); hover = downPivot; stopHint(); });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' || downPivot) hover = pivotAt(e);
  });
  canvas.addEventListener('pointerleave', () => { hover = null; downPivot = null; });
  function cellAt(ev) {
    const rect = canvas.getBoundingClientRect();
    const c = Math.floor((ev.clientX - rect.left) / cell), r = Math.floor((ev.clientY - rect.top) / cell);
    return r >= 0 && r < ROWS && c >= 0 && c < COLS ? { r, c } : null;
  }
  canvas.addEventListener('pointerup', (e) => {
    if (state && state.mode) { downPivot = null; hover = null; const q = cellAt(e); if (q) boosterTap(q.r, q.c); return; }
    const p = pivotAt(e);
    if (p && downPivot && p.pc === downPivot.pc && p.pr === downPivot.pr) doMove(p.pc, p.pr);
    downPivot = null;
    if (e.pointerType !== 'mouse') hover = null;
  });

  // ---------- turn ----------
  async function doMove(pc, pr) {
    if (!state || state.busy || state.over) return;
    const st = state;
    const g = st.grid;
    if (!L.canRotate(g, pc, pr)) {
      Sound.nope();
      for (const [r, c] of [[pr - 1, pc - 1], [pr - 1, pc], [pr, pc], [pr, pc - 1]]) {
        const tl = g[r] && g[r][c];
        if (tl && !tl.anim) tl.anim = { type: 'wiggle', t0: now(), dur: 300 };
      }
      return;
    }
    st.busy = true;
    stopHint();
    st.honeyHit = false;
    const four = [g[pr - 1][pc - 1], g[pr - 1][pc], g[pr][pc], g[pr][pc - 1]];
    if (!L.isMatchMove(g, pc, pr)) {
      // no match: the fruit turn and spring back, and no move is spent
      four.forEach((tl) => rotateAround(tl, pc, pr, 200));
      L.rotate(g, pc, pr);
      Sound.twist();
      await wait(210);
      if (state !== st) return;
      const back = [g[pr - 1][pc - 1], g[pr - 1][pc], g[pr][pc], g[pr][pc - 1]];
      back.forEach((tl) => rotateAround(tl, pc, pr, 200, -1));
      L.rotate(g, pc, pr); L.rotate(g, pc, pr); L.rotate(g, pc, pr);
      Sound.nope();
      await wait(210);
      if (state !== st) return;
      st.busy = false;
      st.lastAct = now();
      return;
    }
    four.forEach((tl) => rotateAround(tl, pc, pr, 240));
    L.rotate(g, pc, pr);
    Sound.twist();
    st.movesLeft--;
    renderMoves();
    await wait(250);
    if (state !== st) return;
    await resolve(st, new Set([(pr - 1) * COLS + pc - 1, (pr - 1) * COLS + pc, pr * COLS + pc, pr * COLS + pc - 1]));
    if (state !== st) return;
    // honey spreads after a move that popped none of it
    if (!st.honeyHit && st.need.honey > 0 && L.countHoney(g)) {
      const sp = L.spreadHoney(g);
      if (sp) {
        sp.tile.x = sp.c; sp.tile.y = sp.r; sp.tile.scale = 1;
        sp.tile.anim = { type: 'grow', t0: now(), dur: 380 };
        const p = cellPoint(sp.r, sp.c);
        FX.burst(p.x, p.y, '#ffb627', 10);
        Sound.thud();
        st.need.honey++; st.shown.honey++;
        renderGoals();
        await wait(300);
        if (state !== st) return;
      }
    }
    st.busy = false;
    st.lastAct = now();
    checkEnd(st);
  }

  // Clears matches, sets off special tiles and drops tiles until the board is stable.
  async function resolve(st, prefer, first) {
    const g = st.grid;
    let combo = 0;
    for (let guard = 0; guard < 60; guard++) {
      const step = first || L.resolveStep(g, prefer);
      first = null;
      prefer = null;
      if (!step) break;
      combo++;
      Sound.pop(combo);
      if (navigator.vibrate) { try { navigator.vibrate(step.activated.length ? 40 : combo > 1 ? 25 : 12); } catch (e) { /* ignore */ } }

      // specials going off
      const origin = FX.appPoint(canvas, 0, 0);
      let boomed = false;
      for (const a of step.activated) {
        const p = cellPoint(a.r, a.c);
        const col = COLORS[a.color];
        if (a.special === 'row') {
          FX.beam(origin.x, p.y, origin.x + cell * COLS, p.y, col, cell * 0.5);
          Sound.rocket();
        } else if (a.special === 'col') {
          FX.beam(p.x, origin.y, p.x, origin.y + cell * ROWS, col, cell * 0.5);
          Sound.rocket();
        } else if (a.special === 'bomb') {
          FX.shock(p.x, p.y, cell * 2);
          Sound.boom();
          boomed = true;
        } else if (a.special === 'rainbow') {
          for (const [tr, tc] of a.targets) {
            const q = cellPoint(tr, tc);
            FX.zap(p.x, p.y, q.x, q.y, col);
          }
          Sound.shimmer();
        }
      }
      if (step.activated.length) await wait(160);
      if (state !== st) return;

      const out = L.applyStep(g, step);
      let sx = 0, sy = 0, tc = -1, n = 0;
      for (const { r, c, tile: tl } of out.removed) {
        n++;
        if (tc < 0) tc = tl.color;
        const p = cellPoint(r, c);
        sx += p.x; sy += p.y;
        pop(tl, 230);
        dying.push(tl);
        FX.burst(p.x, p.y, COLORS[tl.color], 6);
        collectGoal(st, tl.color, p);
      }
      for (const { r, c, tile: tl } of out.created) {
        if (tl.special && tc < 0) tc = tl.color;
        tl.anim = { type: 'grow', t0: now(), dur: 380 };
      }
      // tiles turned into specials count toward their fruit goal too
      for (let k = 0; k < COLORS.length; k++) {
        const fromCreated = out.colors[k] - out.removed.filter((x) => x.tile.color === k).length;
        for (let i = 0; i < fromCreated; i++) {
          const cr = out.created.find((x) => x.tile.color === k);
          if (cr) collectGoal(st, k, cellPoint(cr.r, cr.c));
        }
      }
      for (const { r, c, tile: tl } of out.unlocked) {
        const p = cellPoint(r, c);
        FX.burst(p.x, p.y, '#4fae2e', 8);
        tl.anim = { type: 'grow', t0: now(), dur: 300 };
        Sound.snip();
      }
      for (const { r, c, tile: tl, broken } of out.crates) {
        const p = cellPoint(r, c);
        FX.burst(p.x, p.y, '#b8702f', broken ? 12 : 6);
        if (broken) { pop(tl, 230); dying.push(tl); collectGoal(st, tl.honey ? 'honey' : 'crate', p); if (tl.honey) st.honeyHit = true; }
        else tl.anim = { type: 'wiggle', t0: now(), dur: 300 };
        Sound.thud();
      }
      for (const { r, c, left } of out.ice) {
        const p = cellPoint(r, c);
        FX.burst(p.x, p.y, '#bfe9ff', 10);
        if (left === 0) collectGoal(st, 'ice', p);
        Sound.crack();
      }
      if (out.created.length) {
        Sound.created();
        const last = out.created[out.created.length - 1].tile.special;
        toast(t(last === 'rainbow' ? 'rainbow' : last === 'bomb' ? 'bomb' : 'rocket'));
      } else if (combo >= 2 || n >= 6) {
        toast(t('combos')[Math.min(Math.max(combo, n >= 6 ? 3 : 2), 5)]);
      }
      const gained = (n + out.created.length + out.cratesBroken * 2 + out.iceCleared * 2) * 10 * combo + step.activated.length * 50;
      st.score += gained;
      $('score').textContent = st.score;
      if (n) FX.text(sx / n, sy / n, '+' + gained, mix(COLORS[Math.max(0, tc)], 'b', 0.35), 26 + Math.min(combo, 4) * 4);
      if (boomed || combo >= 3 || n >= 10) shake();
      await wait(210);
      if (state !== st) return;
      const res = L.collapse(g, st.lv.colors);
      let longest = 0;
      for (const f of res.falls) {
        const dur = 160 + 60 * (f.toR - f.fromR);
        longest = Math.max(longest, dur);
        moveTo(f.tile, f.c, f.toR, dur, easeOutBounce);
      }
      for (const s of res.spawns) {
        s.tile.x = s.c; s.tile.y = s.fromR; s.tile.scale = 1;
        const dur = 160 + 60 * (s.toR - s.fromR);
        longest = Math.max(longest, dur);
        moveTo(s.tile, s.c, s.toR, dur, easeOutBounce);
      }
      await wait(longest * 0.8);
      if (state !== st) return;
    }
  }

  // Counts one tile toward the level goal and flies it to the goal panel.
  function collectGoal(st, k, p) {
    if (!(st.need[k] > 0)) return;
    st.need[k]--;
    const el = goalEl(k);
    if (!el) return;
    const to = FX.appPoint(el.querySelector('img'), 0.5, 0.5);
    FX.fly(goalSprites[k] || sprites[k], p, to, cell * 0.9, 120 + Math.random() * 120, () => {
      if (state !== st) return;
      st.shown[k] = Math.max(0, st.shown[k] - 1);
      const b = el.querySelector('b');
      if (b && st.shown[k] > 0) b.textContent = st.shown[k];
      else renderGoals();
      bumpGoal(k);
      Sound.collect();
    });
  }

  function goalsMet(st) { return Object.values(st.need).every((v) => v <= 0); }

  function checkEnd(st) {
    if (goalsMet(st)) {
      st.over = true;
      const stars = L.starsFor(st.movesLeft, st.lv.moves);
      const i = st.idx;
      const prevStars = save.stars[i] || 0;
      save.stars[i] = Math.max(save.stars[i] || 0, stars);
      save.best[i] = Math.max(save.best[i] || 0, st.score);
      save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, i + 2));
      st.coinsWon = Math.max(0, stars - prevStars) * 10; // replays pay only for new stars
      save.coins += st.coinsWon;
      persist();
      window.Retention.win();
      setTimeout(() => { if (state === st) { Sound.win(); FX.confetti(); showModal(true, stars); } }, 900);
    } else if (st.movesLeft <= 0) {
      st.over = true;
      setTimeout(() => { if (state === st) { Sound.lose(); showModal(false, 0); } }, 700);
    } else if (!L.hasMove(st.grid) && (st.autoShuffles || 0) < 5) {
      st.autoShuffles = (st.autoShuffles || 0) + 1;
      autoShuffle(st);
    }
  }
  // A board with no turn that makes a match gets mixed for free.
  async function autoShuffle(st) {
    st.busy = true;
    stopHint();
    await wait(350);
    if (state !== st) return;
    const moved = L.ensureMove(st.grid);
    if (moved) {
      if (L.hasMove(st.grid)) st.autoShuffles = 0;
      for (const m of moved) moveTo(m.tile, m.c, m.r, 420, easeInOut);
      Sound.shimmer();
      await wait(440);
      if (state !== st) return;
      await resolve(st, null);
      if (state !== st) return;
    }
    st.busy = false;
    st.lastAct = now();
    checkEnd(st);
  }

  // ---------- booster use ----------
  function renderBoosters() {
    const bar = $('boosters');
    if (!state) return;
    bar.innerHTML = '';
    for (const id of Object.keys(BOOSTERS)) {
      const B = BOOSTERS[id];
      const locked = state.idx + 1 < B.unlock;
      const n = save.boosters[id] || 0;
      const b = document.createElement('button');
      b.className = 'boost' + (locked ? ' locked' : '') + (state.mode === id ? ' active' : '');
      b.dataset.id = id;
      b.setAttribute('aria-label', t(id));
      b.innerHTML = B.svg + (locked ? '<span class="blv">' + t('lvShort') + B.unlock + '</span>'
        : '<span class="bcount' + (n ? '' : ' plus') + '">' + (n ? n : '+') + '</span>');
      if (locked) b.disabled = true;
      b.addEventListener('click', () => boosterPress(id));
      bar.appendChild(b);
    }
  }
  function setMode(mode) {
    if (!state) return;
    state.mode = mode;
    state.sel = null;
    renderBoosters();
    if (mode) toast(t(mode === 'hammer' ? 'pickCell' : 'pickTwo'), true);
  }
  function spend(id) { save.boosters[id] = Math.max(0, (save.boosters[id] || 0) - 1); persist(); }
  function boosterPress(id) {
    const st = state;
    if (!st || st.over) return;
    Sound.click();
    if (st.mode === id) { setMode(null); return; }
    if (st.busy) return;
    if (!(save.boosters[id] > 0)) { openBoosterShop(id); return; }
    if (id === 'shuffle') { setMode(null); useShuffle(st); return; }
    setMode(id);
  }
  async function boosterTap(r, c) {
    const st = state;
    if (!st || st.busy || st.over) return;
    const g = st.grid;
    if (st.mode === 'hammer') {
      const step = L.hammerStep(g, r, c);
      if (!step) { Sound.nope(); return; }
      spend('hammer');
      st.mode = null;
      renderBoosters();
      st.busy = true;
      stopHint();
      const p = cellPoint(r, c);
      FX.shock(p.x, p.y, cell * 0.9);
      Sound.thud();
      shake();
      await wait(120);
      if (state !== st) return;
      await resolve(st, null, step);
    } else if (st.mode === 'glove') {
      const tl = g[r][c];
      if (!tl || tl.crate || tl.lock) { Sound.nope(); return; }
      if (!st.sel || (st.sel.r === r && st.sel.c === c)) { st.sel = st.sel ? null : { r, c }; Sound.click(); return; }
      const a = st.sel;
      if (!L.canSwap(g, a.r, a.c, r, c)) { st.sel = { r, c }; Sound.click(); return; }
      spend('glove');
      st.mode = null; st.sel = null;
      renderBoosters();
      st.busy = true;
      stopHint();
      moveTo(g[a.r][a.c], c, r, 220, easeInOut);
      moveTo(g[r][c], a.c, a.r, 220, easeInOut);
      L.swap(g, a.r, a.c, r, c);
      Sound.twist();
      await wait(230);
      if (state !== st) return;
      await resolve(st, new Set([a.r * COLS + a.c, r * COLS + c]));
    } else return;
    if (state !== st) return;
    st.busy = false;
    st.lastAct = now();
    checkEnd(st);
  }
  async function useShuffle(st) {
    spend('shuffle');
    renderBoosters();
    st.busy = true;
    stopHint();
    const moved = L.shuffle(st.grid);
    for (const m of moved) moveTo(m.tile, m.c, m.r, 420, easeInOut);
    Sound.shimmer();
    await wait(440);
    if (state !== st) return;
    await resolve(st, null);
    if (state !== st) return;
    st.busy = false;
    st.lastAct = now();
    checkEnd(st);
  }
  let shopId = null;
  function openBoosterShop(id) {
    shopId = id;
    $('shop-title').textContent = t(id);
    $('shop-pic').innerHTML = BOOSTERS[id].svg;
    $('shop-text').textContent = TIPS[LANG][id][1].split('.')[0] + '.';
    $('shop-coins').innerHTML = COIN + '<b>' + save.coins + '</b>';
    const buy = $('shop-buy');
    buy.innerHTML = t('buyFor') + ' ' + BOOSTER_PRICE + ' ' + COIN;
    buy.disabled = save.coins < BOOSTER_PRICE && !window.Retention.canShop();
    $('shop-video').innerHTML = ICON.video + '<span>' + t('watchFree') + '</span>';
    $('shop').classList.remove('hidden');
  }
  function closeShop() { $('shop').classList.add('hidden'); renderBoosters(); }
  $('shop-close').addEventListener('click', () => { Sound.click(); closeShop(); });
  $('shop-buy').addEventListener('click', () => {
    if (save.coins < BOOSTER_PRICE) { window.Retention.coinShop() || toast(t('notEnough'), true); return; }
    Sound.collect();
    save.coins -= BOOSTER_PRICE;
    save.boosters[shopId]++;
    persist();
    closeShop();
  });
  $('shop-video').addEventListener('click', async () => {
    Sound.click();
    const v = $('shop-video');
    v.disabled = true;
    const earned = window.TwistyAds ? await window.TwistyAds.showRewarded() : true;
    v.disabled = false;
    if (!earned) return;
    save.boosters[shopId]++;
    persist();
    Sound.collect();
    closeShop();
  });

  // ---------- modal ----------
  function showModal(won, stars) {
    const st = state;
    const last = st.idx === LEVELS.length - 1;
    const card = document.querySelector('#modal .card');
    card.classList.toggle('won', won);
    card.classList.toggle('lost', !won);
    $('modal-title').textContent = won ? t('win') : t('lose');
    const box = $('modal-stars');
    box.innerHTML = won ? [0, 1, 2].map((k) => ICON.star(k < stars ? '#ffcf3a' : 'rgba(0,0,0,.25)')).join('')
      : '<div class="left-goals">' + Object.keys(st.need).filter((k) => st.need[k] > 0)
        .map((k) => '<div class="goal"><img src="' + ICON_URLS[k] + '" alt=""><b>' + st.need[k] + '</b></div>').join('') + '</div>';
    if (won) {
      [...box.children].forEach((el, k) => {
        if (k < stars) setTimeout(() => {
          el.classList.add('in'); Sound.star(k);
          setTimeout(() => { const p = FX.appPoint(el, 0.5, 0.5); FX.burst(p.x, p.y, '#ffcf3a', 14); FX.sparkles(p.x, p.y, 6); }, 180);
        }, 350 + k * 320);
        else el.classList.add('off');
      });
    }
    const mascot = $('modal-mascot');
    mascot.src = won ? MASCOT.happy : MASCOT.sad;
    mascot.classList.toggle('hidden', won);
    $('modal-text').innerHTML = won
      ? (last ? t('allDone') : '') + '<div class="score-line"><div class="score-box">' + t('score') + '<b id="win-score">0</b></div>' +
        '<div class="score-box coinsb">' + t('coins') + '<b>' + COIN + '<span id="win-coins">+0</span></b></div></div>'
      : t('loseText');
    if (won) {
      countUp($('win-score'), st.score, '', 900, 300);
      countUp($('win-coins'), st.coinsWon || 0, '+', 700, 500 + stars * 320);
    }
    const extra = $('modal-extra');
    extra.classList.toggle('hidden', won || st.extraUsed);
    extra.innerHTML = ICON.video + '<span>' + t('extra') + '</span>';
    extra.onclick = async () => {
      Sound.click();
      extra.disabled = true;
      const earned = window.TwistyAds ? await window.TwistyAds.showRewarded() : true;
      extra.disabled = false;
      if (!earned || state !== st) return;
      st.extraUsed = true;
      st.movesLeft += 5;
      st.over = false;
      st.lastAct = now();
      renderMoves();
      hideModal();
    };
    const main = $('modal-main');
    main.textContent = won && !last ? t('next') : t('retry');
    main.onclick = async () => {
      Sound.click();
      await afterLevel(st);
      startLevel(won && !last ? st.idx + 1 : st.idx);
    };
    $('modal').classList.remove('hidden');
  }
  function hideModal() { $('modal').classList.add('hidden'); }
  function countUp(el, to, prefix, dur, delay) {
    const t0 = now() + delay;
    const tick = () => {
      if (!el.isConnected) return;
      const k = Math.min(1, Math.max(0, (now() - t0) / dur));
      el.textContent = prefix + Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // A cute strawberry with a face for the result windows.
  function makeMascot(happy) {
    const c = document.createElement('canvas');
    c.width = c.height = 184;
    const g = c.getContext('2d');
    g.translate(2, 2);
    window.SpinletArt.drawFruit(g, 0, 180);
    g.scale(1.8, 1.8);
    for (const ex of [38, 62]) {
      g.fillStyle = '#fff'; g.strokeStyle = '#5a0f1f'; g.lineWidth = 2.5;
      g.beginPath(); g.ellipse(ex, 56, 7, 8.5, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#2a0a10';
      g.beginPath(); g.arc(ex + 1, happy ? 57 : 59, 4.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(ex + 2.6, happy ? 55 : 57, 1.6, 0, Math.PI * 2); g.fill();
      if (!happy) { g.strokeStyle = '#5a0f1f'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(ex - 8, ex < 50 ? 45 : 48); g.lineTo(ex + 7, ex < 50 ? 48 : 45); g.stroke(); }
    }
    g.fillStyle = 'rgba(255,120,150,.6)';
    for (const cx of [28, 72]) { g.beginPath(); g.ellipse(cx, 67, 6, 3.6, 0, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#5a0f1f'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath();
    if (happy) { g.fillStyle = '#8a1a2a'; g.moveTo(42, 68); g.quadraticCurveTo(50, 80, 58, 68); g.closePath(); g.fill(); g.stroke(); }
    else { g.moveTo(43, 76); g.quadraticCurveTo(50, 70, 57, 76); g.stroke(); g.fillStyle = '#7fd0ff'; g.beginPath(); g.ellipse(31, 70, 2.6, 4, 0, 0, Math.PI * 2); g.fill(); }
    return c.toDataURL();
  }
  const MASCOT = { happy: makeMascot(true), sad: makeMascot(false) };

  // Explains a new mechanic the first time a level uses it.
  function showTip(id, done) {
    const [title, text] = TIPS[LANG][id];
    $('tip-title').textContent = title;
    $('tip-text').textContent = text;
    if (id === 'how') {
      $('tip-pic').innerHTML = '<div style="font-size:64px;line-height:1" aria-hidden="true">↻</div>';
      $('tip').classList.remove('hidden');
      $('tip-ok').onclick = () => {
        Sound.click(); save.tips.how = true; persist();
        $('tip').classList.add('hidden'); done();
        if (state) { state.hint = findHint(); state.lastAct = now() - 6000; }
      };
      return;
    }
    if (BOOSTERS[id]) {
      $('tip-pic').innerHTML = '<div class="tip-booster">' + BOOSTERS[id].svg + '<b>×3</b></div>';
      $('tip').classList.remove('hidden');
      $('tip-ok').onclick = () => { Sound.click(); save.tips[id] = true; persist(); $('tip').classList.add('hidden'); done(); };
      return;
    }
    const pic = document.createElement('canvas');
    const S = 84, R = Math.min(2, window.devicePixelRatio || 1);
    pic.width = S * 2 * R; pic.height = S * R;
    pic.style.width = S * 2 + 'px'; pic.style.height = S + 'px';
    const g = pic.getContext('2d');
    g.scale(R, R);
    const A = window.SpinletArt;
    const fruit = (x, k) => { g.save(); g.translate(x + 6, 6); A.drawFruit(g, k, S - 12); g.restore(); };
    if (id === 'ice' || id === 'ice2') { A.drawIce(g, 2, 2, S - 4, id === 'ice2' ? 2 : 1); fruit(0, 3); A.drawIce(g, S + 2, 2, S - 4, id === 'ice2' ? 2 : 1); }
    else if (id === 'honey') { g.save(); g.translate(4, 4); A.drawHoney(g, S - 8); g.restore(); g.save(); g.translate(S + 4, 4); A.drawHoney(g, S - 8); g.restore(); }
    else if (id === 'crate' || id === 'crate2') { g.save(); g.translate(4, 4); A.drawCrate(g, S - 8, 1); g.restore(); if (id === 'crate2') { g.save(); g.translate(S + 4, 4); A.drawCrate(g, S - 8, 2); g.restore(); } else fruit(S, 0); }
    else if (id === 'lock') { fruit(0, 4); A.drawVines(g, 0, 0, S); fruit(S, 4); }
    else { g.fillStyle = '#f6e7c1'; g.fillRect(0, 0, S * 2, S); g.fillStyle = '#b8702f'; g.fillRect(0, 0, S / 2, S / 2); g.fillRect(S * 1.5, 0, S / 2, S / 2); fruit(S / 2, 1); }
    $('tip-pic').innerHTML = '';
    $('tip-pic').appendChild(pic);
    $('tip').classList.remove('hidden');
    $('tip-ok').onclick = () => {
      Sound.click();
      save.tips[id] = true;
      persist();
      $('tip').classList.add('hidden');
      done();
    };
  }
  // A finished level may be followed by an interstitial (the ads module decides).
  async function afterLevel(st) {
    hideModal();
    if (window.TwistyAds && st) await window.TwistyAds.levelFinished(st.idx + 1);
  }
  $('modal-map').addEventListener('click', async () => { Sound.click(); const st = state; await afterLevel(st); renderMenu(); });
  function leaveLevel() {
    Sound.click(); $('shop').classList.add('hidden');
    if (state) state.over = true;
    state = null; renderMenu();
  }
  function requestLeave() {
    if (window.Retention.isOpen()) return;
    if (!state || state.over || state.movesLeft === state.lv.moves) leaveLevel();
    else window.Retention.confirm({ onYes: leaveLevel });
  }
  $('back').addEventListener('click', requestLeave);

  // ---------- daily reward, Android Back, Play rating ----------
  const isOpen = (id) => !$(id).classList.contains('hidden');
  window.Retention.init({
    key: 'spinlet', lang: LANG, rewards: [20, 25, 30, 40, 50, 60, 120], coinHtml: COIN.replace('<svg ', '<svg class="rt-coin" '),
    music: { bpm: 104, root: 60, scale: 'major', chords: [0, 4, 5, 3], lead: 'triangle', bright: 3000 },
    cardClass: 'card won', ribbonClass: 'ribbon', toggles: true,
    theme: { card: '#fffaf0', text: '#4a2e12', sub: '#8a6a45', accent: '#ffcf3a', accentText: '#5a3200', good: '#5cbf3a', tile: 'rgba(120,80,30,.1)' },
    ready: () => save.unlocked > 1,
    grant: (n) => { save.coins += n; persist(); $('coins').innerHTML = COIN + '<b>' + save.coins + '</b>'; Sound.collect(); },
    store: window.TwistyAds && { canBuy: () => window.TwistyAds.canBuy(), packs: () => window.TwistyAds.coinPacks(), buy: (id) => window.TwistyAds.buyCoins(id), onCoins: (fn) => window.TwistyAds.onCoins(fn) },
    showRewarded: () => (window.TwistyAds ? window.TwistyAds.showRewarded() : Promise.resolve(true)),
    toast: (m) => toast(m, true),
    onBack: () => {
      if (document.querySelector('.ad-stub')) return true;
      if (isOpen('shop')) { $('shop-close').click(); return true; }
      if (isOpen('settings-modal')) { $('set-close').click(); return true; }
      if (isOpen('tip')) { $('tip-ok').click(); return true; }
      if (isOpen('modal')) return true; // a result window: the player picks a button
      if ($('game').classList.contains('active')) {
        requestLeave();
        return true;
      }
      return false;
    },
  });
  // tapping the coin counter opens the coin shop (only in the Play Store app)
  [$('coins')].forEach((el) => el.addEventListener('click', () => { if (window.Retention.coinShop()) el.style.cursor = 'pointer'; }));
  window.Retention.settingsButtons($('set-sound').parentNode, 'btn ghost set-row', { before: $('set-noads') });
  // a short vibration with the key sounds (Retention.buzz respects the Vibration setting)
  [[Sound, 'pop', 'tap'], [Sound, 'rocket', 'good'], [Sound, 'boom', 'good'], [Sound, 'win', 'big'], [Sound, 'lose', 'bad']].forEach(([o, k, kind]) => {
    const f = o[k]; if (typeof f === 'function') o[k] = function () { window.Retention.buzz(kind); return f.apply(this, arguments); };
  });

  // Hooks for taking store screenshots (only with ?shot in the URL).
  if (/[?&]shot\b/.test(location.search)) {
    document.body.classList.add('shot');
    window.__twisty = {
      start: (i) => startLevel(i),
      special: (r, c, kind) => { const tl = state.grid[r][c]; if (tl) tl.special = kind; },
      score: (n) => { state.score = n; $('score').textContent = n; },
      win: (stars) => { state.over = true; state.coinsWon = stars * 10; Sound.win(); FX.confetti(); showModal(true, stars); },
      lose: () => { state.over = true; showModal(false, 0); },
      hover: (pc, pr) => { hover = { pc, pr }; },
      fx: (r, c) => { const p = cellPoint(r, c); FX.burst(p.x, p.y, '#ffcf3a', 10); FX.sparkles(p.x, p.y, 6); toast(t('combos')[4]); },
    };
  }
  requestAnimationFrame(frame);
  (function hideSplash() {
    const sp = $('splash');
    if (!sp) return;
    const t0 = now();
    const go = () => setTimeout(() => sp.classList.add('gone'), Math.max(0, 1500 - (now() - t0)));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
    setTimeout(() => sp.classList.add('gone'), 4000);
  })();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(renderMenu); else renderMenu();
  renderMenu();
})();
