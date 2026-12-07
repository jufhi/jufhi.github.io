(function () {
  'use strict';
  const L = window.TideLogic;
  const LEVELS = window.TideLevels;
  const CHAPTERS = window.TideChapters || [];
  const ART = window.TideArt;
  const $ = (id) => document.getElementById(id);
  const now = () => performance.now();
  const Ads = () => window.TideAds;

  // ---------- text ----------
  const LANG = (navigator.language || 'en').toLowerCase().startsWith('ru') ? 'ru' : 'en';
  const TEXT = {
    en: {
      subtitle: 'Merge sea friends', level: 'Level', moves: 'moves', map: 'Levels', goal: 'Goal', next: 'next',
      play: 'Play · Level ', win: 'Level complete!', lose: 'Out of moves', full: 'No room left', next2: 'Next', retry: 'Retry',
      score: 'Score', loseText: 'So close! Only a little left.', fullText: 'The pool is full. A big wave can wash the small ones away!', allDone: 'You beat every level so far!',
      undo: 'Undo', net: 'Net', swap: 'Swap', pickCell: 'Tap a creature to scoop it up', coins: 'Coins', buyFor: 'Buy for', watchFree: 'Watch a video: +1', notEnough: 'Not enough coins', lvShort: 'lv ',
      extra: '+5 moves', wave: 'Big wave', double: 'Double coins', settings: 'Settings', soundOn: 'Sound: on', soundOff: 'Sound: off', removeAds: 'Remove ads', noAdsOwned: 'Ads removed ✓', inAppOnly: 'available in the app', restore: 'Restore purchases', privacy: 'Privacy settings', policy: 'Privacy policy', close: 'Close', chapter: 'Chapter', gotIt: 'Got it',
      endless: 'Endless ocean', endlessLocked: 'Endless ocean · from level 5', best: 'Best', endlessTitle: 'Endless', gameOver: 'Game over', newBest: 'New record!', biggest: 'Biggest friend', clear: 'Clear', make: 'Make', newFriend: 'New friend!', chain: ['', '', 'Chain x2!', 'Chain x3!', 'Chain x4!', 'Mega chain!'], nothingUndo: 'Nothing to undo yet',
    },
    ru: {
      subtitle: 'Морские друзья', level: 'Уровень', moves: 'ходов', map: 'Уровни', goal: 'Цель', next: 'дальше',
      play: 'Играть · Уровень ', win: 'Уровень пройден!', lose: 'Ходы закончились', full: 'Нет места', next2: 'Дальше', retry: 'Заново',
      score: 'Очки', loseText: 'Почти получилось! Осталось совсем немного.', fullText: 'Бассейн заполнен. Большая волна смоет малышей!', allDone: 'Вы прошли все уровни!',
      undo: 'Отмена', net: 'Сачок', swap: 'Обмен', pickCell: 'Нажмите на жителя, чтобы убрать его', coins: 'Монеты', buyFor: 'Купить за', watchFree: 'Видео: +1 бесплатно', notEnough: 'Не хватает монет', lvShort: 'ур. ',
      extra: '+5 ходов', wave: 'Большая волна', double: 'Удвоить монеты', settings: 'Настройки', soundOn: 'Звук: вкл', soundOff: 'Звук: выкл', removeAds: 'Убрать рекламу', noAdsOwned: 'Реклама отключена ✓', inAppOnly: 'доступно в приложении', restore: 'Восстановить покупки', privacy: 'Настройки конфиденциальности', policy: 'Политика конфиденциальности', close: 'Закрыть', chapter: 'Глава', gotIt: 'Понятно',
      endless: 'Океан без конца', endlessLocked: 'Океан без конца · с 5 ур.', best: 'Рекорд', endlessTitle: 'Бесконечный', gameOver: 'Игра окончена', newBest: 'Новый рекорд!', biggest: 'Самый большой', clear: 'Убрать', make: 'Создать', newFriend: 'Новый друг!', chain: ['', '', 'Цепочка x2!', 'Цепочка x3!', 'Цепочка x4!', 'Мега-цепочка!'], nothingUndo: 'Пока нечего отменять',
    },
  };
  const t = (k) => TEXT[LANG][k];
  const NAMES = ART.NAMES[LANG];
  const CH_NAMES = {
    en: { shallows: 'Sunny Shallows', coral: 'Coral Garden', kelp: 'Kelp Forest', wreck: 'Shipwreck Bay', deep: 'Deep Blue', abyss: 'Frozen Abyss' },
    ru: { shallows: 'Солнечная отмель', coral: 'Коралловый сад', kelp: 'Лес водорослей', wreck: 'Бухта корабля', deep: 'Синяя глубина', abyss: 'Ледяная бездна' },
  };
  const TIPS = {
    en: {
      how: ['How to play', 'Tap an empty spot to place the bubble. Put 3 equal friends side by side and they merge into a bigger one!'],
      next: ['Plan ahead', 'The small bubble shows what comes next. Merges can chain: a new friend can merge again right away.'],
      wild: ['Wild Pearl', 'The rainbow pearl becomes whatever friend merges best where you put it. Merge 5 at once to get one for free!'],
      rocks: ['Rocks', 'Rocks take up space. Make a merge right next to a rock to break it.'],
      chest: ['Sunken chests', 'Chests need two merges next to them: the first one turns a chest into a rock.'],
      ice: ['Frozen friends', 'Ice holds a friend in place: it can’t merge. Make a merge next to it to melt the ice.'],
      urchin: ['Sea urchins', 'Urchins grow into a free cell every second move! Merge next to one to pop it and stop them spreading.'],
      undo: ['Undo', 'Takes back your last move. Here are 3 to start!'],
      net: ['Net', 'Scoops up any one creature or rock. Here are 3 nets!'],
      swap: ['Swap', 'Swaps the current piece with the next one. Here are 3 swaps!'],
      endless: ['Endless ocean', 'No move limit: merge as long as there is room and set your record. Unlocked!'],
    },
    ru: {
      how: ['Как играть', 'Нажмите на пустое место, чтобы поставить пузырёк. Три одинаковых жителя рядом сливаются в одного побольше!'],
      next: ['Думайте наперёд', 'Маленький кружок показывает, что будет дальше. Слияния идут цепочкой: новый житель может сразу слиться снова.'],
      wild: ['Радужная жемчужина', 'Радужная жемчужина превращается в того жителя, который лучше всего сольётся на этом месте. Слейте 5 сразу и получите её в подарок!'],
      rocks: ['Камни', 'Камни занимают место. Сделайте слияние рядом с камнем, чтобы разбить его.'],
      chest: ['Сундуки', 'Сундуку нужно два слияния рядом: после первого он превращается в камень.'],
      ice: ['Замёрзшие друзья', 'Лёд держит жителя: он не может слиться. Сделайте слияние рядом, чтобы растопить лёд.'],
      urchin: ['Морские ежи', 'Ежи каждые два хода разрастаются на свободную клетку! Слейте жителей рядом с ежом, чтобы лопнуть его.'],
      undo: ['Отмена', 'Отменяет последний ход. Держите 3 штуки в подарок!'],
      net: ['Сачок', 'Убирает любого жителя или камень. Держите 3 сачка!'],
      swap: ['Обмен', 'Меняет местами текущую фигуру и следующую. Держите 3 штуки!'],
      endless: ['Океан без конца', 'Без лимита ходов: сливайте, пока есть место, и ставьте рекорды. Открыто!'],
    },
  };
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });

  const ICON = {
    star: (fill) => '<svg viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.3 6.9.9-5 4.8 1.3 6.9L12 17.4l-6.3 3.3L7 13.8 2 9l6.9-.9z" fill="' + fill + '" stroke="' + (fill === '#ffcf3a' ? '#c97800' : 'rgba(0,0,0,.25)') + '" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 7.5l1.6-3" stroke="rgba(255,255,255,.7)" stroke-width="1.6" stroke-linecap="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    video: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="3.5" fill="rgba(255,255,255,.25)"/><path d="M10 8.8v6.4l5.2-3.2z" fill="#fff"/></svg>',
    wave: '<svg viewBox="0 0 24 24"><path d="M2 15c3 0 3-3 6-3s3 3 6 3 3-3 6-3" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M2 20c3 0 3-3 6-3s3 3 6 3 3-3 6-3" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".6"/></svg>',
    infinity: '<svg viewBox="0 0 32 18" width="34" height="20"><path d="M9 3a6 6 0 1 0 0 12c5 0 9-12 14-12a6 6 0 1 1 0 12C18 15 14 3 9 3z" fill="none" stroke="#fff" stroke-width="3.4"/></svg>',
  };

  // ---------- boosters ----------
  const BOOSTERS = {
    undo: { unlock: 3, svg: '<svg viewBox="0 0 48 48"><path d="M17 12L7 21l10 9" fill="none" stroke="#0d5a85" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 21h17a11 11 0 0 1 0 22h-6" fill="none" stroke="#0d5a85" stroke-width="7" stroke-linecap="round"/><path d="M17 12L7 21l10 9" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 21h17a11 11 0 0 1 0 22h-6" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg>' },
    net: { unlock: 6, svg: '<svg viewBox="0 0 48 48"><path d="M30 30l13 13" stroke="#6b3a12" stroke-width="7" stroke-linecap="round"/><path d="M30 30l13 13" stroke="#e0a464" stroke-width="3.6" stroke-linecap="round"/><circle cx="19" cy="19" r="14" fill="rgba(255,255,255,.25)" stroke="#0d5a85" stroke-width="4"/><path d="M8 13l22 14M8 25l22-14M13 7l12 26M25 7L13 33M5 19h28M19 5v28" stroke="#fff" stroke-width="1.6" opacity=".85"/><circle cx="19" cy="19" r="14" fill="none" stroke="#ff7a9a" stroke-width="2.6"/></svg>' },
    swap: { unlock: 10, svg: '<svg viewBox="0 0 48 48"><circle cx="14" cy="16" r="8" fill="#9be7ff" stroke="#0d5a85" stroke-width="3"/><circle cx="34" cy="32" r="8" fill="#ff9cc2" stroke="#0d5a85" stroke-width="3"/><path d="M26 10c8 0 12 4 12 12M22 38c-8 0-12-4-12-12" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M34 19l4 4 4-4M14 29l-4-4-4 4" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  };
  const BOOSTER_PRICE = 30;
  const COIN = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffcf3a" stroke="#c97800" stroke-width="2"/><circle cx="12" cy="12" r="6" fill="none" stroke="#e8a200" stroke-width="1.6"/><path d="M9 8.5l2-1.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const ENDLESS_UNLOCK = 5;

  // ---------- save ----------
  const SAVE_KEY = 'tidepool.v1';
  let save = { unlocked: 1, stars: [], best: [], sound: true, tips: {}, coins: 0, boosters: { undo: 0, net: 0, swap: 0 }, endlessBest: 0, endlessTier: 0, seen: {} };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) save = Object.assign(save, JSON.parse(raw));
    save.boosters = Object.assign({ undo: 0, net: 0, swap: 0 }, save.boosters);
  } catch (e) { /* storage unavailable */ }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }

  // ---------- sound (synthesized, no files) ----------
  const Sound = {
    ac: null,
    unlock() {
      if (!this.ac) { try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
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
      o.start(t0); o.stop(t0 + dur + 0.02);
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
    plop() { this.tone(420, 0.12, { type: 'sine', slide: 0.55, vol: 0.2 }); this.noise(0.08, 900, 400, 0.05); },
    bubble() { this.tone(600 + Math.random() * 300, 0.08, { type: 'sine', slide: 1.8, vol: 0.06 }); },
    merge(tier, chain) {
      const base = 392 * Math.pow(2, (tier + chain * 2) / 12);
      this.tone(base, 0.18, { type: 'triangle', slide: 1.5, vol: 0.18 });
      this.tone(base * 1.5, 0.22, { type: 'sine', vol: 0.1, delay: 0.06 });
      this.tone(base * 2, 0.25, { type: 'sine', vol: 0.06, delay: 0.12 });
    },
    crack() { this.noise(0.2, 2500, 500, 0.18); this.tone(160, 0.15, { type: 'square', vol: 0.05, slide: 0.6 }); },
    wave() { this.noise(0.9, 300, 1800, 0.25); },
    nope() { this.tone(180, 0.15, { type: 'square', vol: 0.06, slide: 0.8 }); },
    click() { this.tone(700, 0.06, { type: 'triangle', vol: 0.12, slide: 1.3 }); },
    collect() { this.tone(1320, 0.12, { type: 'sine', vol: 0.08 }); this.tone(1760, 0.1, { type: 'sine', vol: 0.05, delay: 0.04 }); },
    shimmer() { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => this.tone(f, 0.25, { type: 'sine', vol: 0.08, delay: i * 0.05 })); },
    star(i) { const f = [784, 988, 1175][i]; this.tone(f, 0.5, { type: 'sine', vol: 0.18 }); this.tone(f * 1.5, 0.4, { type: 'triangle', vol: 0.05 }); },
    win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', vol: 0.16, delay: i * 0.1 })); },
    lose() { [523, 440, 349].forEach((f, i) => this.tone(f, 0.35, { type: 'triangle', vol: 0.14, delay: i * 0.14 })); },
  };
  document.addEventListener('pointerdown', () => Sound.unlock(), { capture: true });

  // ---------- settings ----------
  const GEAR = '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M19.38 10.19 L22.09 10.48 L22.09 13.52 L19.38 13.81 L18.50 15.94 L20.21 18.05 L18.05 20.21 L15.94 18.50 L13.81 19.38 L13.52 22.09 L10.48 22.09 L10.19 19.38 L8.06 18.50 L5.95 20.21 L3.79 18.05 L5.50 15.94 L4.62 13.81 L1.91 13.52 L1.91 10.48 L4.62 10.19 L5.50 8.06 L3.79 5.95 L5.95 3.79 L8.06 5.50 L10.19 4.62 L10.48 1.91 L13.52 1.91 L13.81 4.62 L15.94 5.50 L18.05 3.79 L20.21 5.95 L18.50 8.06Z M12 8.6a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 1 0 0-6.8Z" fill="currentColor"/></svg>';
  $('settings').innerHTML = GEAR;
  function renderSettings() {
    const A = Ads();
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
  $('set-noads').addEventListener('click', async () => { Sound.click(); if (Ads()) await Ads().buyRemoveAds(); renderSettings(); });
  $('set-restore').addEventListener('click', async () => { Sound.click(); if (Ads()) await Ads().restore(); renderSettings(); });
  $('set-privacy').addEventListener('click', async () => { Sound.click(); if (Ads()) await Ads().privacySettings(); });
  if (Ads()) Ads().onChange(renderSettings);

  // ---------- sprites ----------
  const spriteCache = new Map();
  function sprite(tier, px, blink) {
    px = Math.max(8, Math.round(px));
    const key = tier + ':' + px + (blink ? 'b' : '');
    let c = spriteCache.get(key);
    if (!c) {
      c = document.createElement('canvas');
      c.width = c.height = px;
      ART.drawPiece(c.getContext('2d'), tier, px, blink);
      spriteCache.set(key, c);
    }
    return c;
  }
  function pieceCanvas(el, tier, cssPx) {
    const r = Math.min(3, window.devicePixelRatio || 1);
    el.width = el.height = Math.round(cssPx * r);
    const g = el.getContext('2d');
    g.clearRect(0, 0, el.width, el.height);
    if (tier) ART.drawPiece(g, tier, el.width);
  }

  // ---------- menu / map ----------
  function show(id) { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id)); }
  function renderMenu() {
    const inner = $('map-inner');
    const n = LEVELS.length, gap = 104, padTop = 90, padBot = 90, chGap = 80;
    const H = padTop + padBot + gap * (n - 1) + chGap * Math.floor((n - 1) / 20) + 40;
    inner.style.height = H + 'px';
    const w = inner.clientWidth || 360;
    const pos = LEVELS.map((_, i) => ({ x: w / 2 + Math.sin(i * 1.05) * w * 0.27, y: H - padBot - 40 - i * gap - Math.floor(i / 20) * chGap }));
    const path = (upto) => {
      let d = 'M' + pos[0].x + ' ' + pos[0].y;
      for (let i = 1; i <= upto; i++) {
        const a = pos[i - 1], b = pos[i];
        d += ' C' + a.x + ' ' + (a.y - gap * 0.55) + ' ' + b.x + ' ' + (b.y + gap * 0.55) + ' ' + b.x + ' ' + b.y;
      }
      return d;
    };
    const cur = Math.min(save.unlocked, n) - 1;
    const coral = (x, y, sc, col) => '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')">' +
      '<path d="M0 30 C0 10 -14 6 -16 -10 M0 30 C0 6 4 -4 2 -22 M0 30 C2 12 14 8 16 -6 M-8 2 C-16 -2 -22 -6 -22 -14 M8 4 C16 0 22 -8 24 -16" fill="none" stroke="' + col + '" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M0 30 C0 10 -14 6 -16 -10 M0 30 C0 6 4 -4 2 -22 M0 30 C2 12 14 8 16 -6" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2.4" stroke-linecap="round"/>' +
      '<ellipse cx="0" cy="32" rx="20" ry="5" fill="rgba(0,40,80,.25)"/></g>';
    const weed = (x, y, sc) => '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')">' +
      '<path d="M0 30 C-10 14 10 4 -2 -16 C-8 -26 2 -34 0 -40" fill="none" stroke="#2e9a52" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M8 30 C2 18 18 10 10 -4" fill="none" stroke="#5fd17a" stroke-width="6" stroke-linecap="round"/></g>';
    const shell = (x, y) => '<g transform="translate(' + x + ' ' + y + ')"><path d="M-9 4 Q-10 -8 0 -9 Q10 -8 9 4 Z" fill="#ffc6da" stroke="#c2507e" stroke-width="1.6"/><path d="M0 4 L-5 -6 M0 4 L0 -8 M0 4 L5 -6" stroke="#c2507e" stroke-width="1.2"/></g>';
    let deco = '';
    const cols = ['#ff7a9a', '#ffb44d', '#b07cff', '#ff5b7d'];
    for (let i = 0; i < n; i++) {
      const side = Math.sin(i * 1.05) > 0 ? -1 : 1;
      const x = Math.max(28, Math.min(w - 28, w / 2 + side * w * 0.34));
      if (i % 3 === 0) deco += coral(x, pos[i].y - 10, 0.9 + (i % 2) * 0.2, cols[i % 4]);
      else if (i % 3 === 1) deco += weed(x, pos[i].y, 0.9);
      else deco += shell(x, pos[i].y + 10) + shell(Math.max(20, Math.min(w - 20, x - side * 26)), pos[i].y + 30);
    }
    let html = '<svg viewBox="0 0 ' + w + ' ' + H + '" preserveAspectRatio="none">' + deco +
      '<path d="' + path(n - 1) + '" fill="none" stroke="#c99a52" stroke-width="30" stroke-linecap="round"/>' +
      '<path d="' + path(n - 1) + '" fill="none" stroke="#f8e2ad" stroke-width="24" stroke-linecap="round"/>' +
      (cur > 0 ? '<path d="' + path(cur) + '" fill="none" stroke="#ff7a9a" stroke-width="12" stroke-linecap="round"/>' : '') +
      '<path d="' + path(n - 1) + '" fill="none" stroke="rgba(180,130,60,.55)" stroke-width="4" stroke-dasharray="3 16" stroke-linecap="round"/></svg>';
    for (let i = 0; i < n; i += 20) {
      const ch = CHAPTERS[Math.floor(i / 20)];
      if (!ch) continue;
      const y = i === 0 ? pos[0].y + 66 : pos[i].y + (gap + chGap) / 2;
      html += '<div class="chapter-sign" style="top:' + y + 'px">' + t('chapter') + ' ' + (Math.floor(i / 20) + 1) + ' · ' + CH_NAMES[LANG][ch.key] + '</div>';
    }
    LEVELS.forEach((lv, i) => {
      const s = save.stars[i] || 0;
      const locked = i + 1 > save.unlocked;
      const cls = (locked ? 'locked' : i === cur ? 'current' : s ? 'done' : '') + (lv.hard ? ' hard' : '');
      const stars = !locked && s ? '<span class="nstars">' + [0, 1, 2].map((k) => ICON.star(k < s ? '#ffcf3a' : 'rgba(255,255,255,.3)')).join('') + '</span>' : '';
      html += '<button class="node ' + cls + '" data-i="' + i + '" style="left:' + pos[i].x + 'px;top:' + pos[i].y + 'px"' + (locked ? ' disabled' : '') + '>' + (locked ? ICON.lock : i + 1) + stars + '</button>';
    });
    inner.innerHTML = html;
    inner.querySelectorAll('.node:not(.locked)').forEach((b) => b.addEventListener('click', () => { Sound.click(); startLevel(+b.dataset.i); }));
    $('coins').innerHTML = COIN + '<b>' + save.coins + '</b>';
    if (window.Retention.state) renderBookBtn();
    window.Retention.starChest((save.stars || []).reduce((a, b) => a + (b || 0), 0), $('coins').parentNode, $('coins'));
    $('play').textContent = t('play') + (cur + 1);
    $('play').onclick = () => { Sound.click(); startLevel(cur); };
    const end = $('endless');
    const open = save.unlocked > ENDLESS_UNLOCK;
    end.disabled = !open;
    end.innerHTML = ICON.infinity + '<span class="e-name">' + (open ? (save.endlessSession ? (LANG === 'ru' ? 'Продолжить океан' : 'Continue ocean') : t('endless')) : t('endlessLocked')) + '</span>' + (open && save.endlessBest ? '<small class="e-best">🏆 ' + save.endlessBest + '</small>' : '');
    end.onclick = () => { Sound.click(); startEndless(); };
    show('menu');
    if (Ads()) Ads().showBanner();
    setTimeout(() => { if ($('menu').classList.contains('active') && $('tip').classList.contains('hidden') && $('modal').classList.contains('hidden')) window.Retention.daily(); }, 600);
    const map = $('map');
    map.scrollTop = pos[cur].y - map.clientHeight / 2;
  }
  window.addEventListener('resize', () => { if ($('menu').classList.contains('active')) renderMenu(); });

  // ---------- game state ----------
  const canvas = $('board');
  const ctx = canvas.getContext('2d');
  let cell = 56, dpr = 1;
  let G = null; // current game session
  // G = { idx (level index or -1 for endless), lv, s (logic state), disp, pops, history, busy, hover, mode, extraUsed, waveUsed, coinsWon }

  function startLevel(idx) {
    const lv = LEVELS[idx];
    begin(idx, lv);
  }
  function saveEndless() {
    if (!G || G.idx !== -1 || G.finished) return;
    save.endlessSession = { version: 1, s: L.clone(G.s), history: G.history.map(L.clone), waveUsed: G.waveUsed, extraUsed: G.extraUsed };
    persist();
  }
  function readEndless() {
    const snap = save.endlessSession;
    try {
      const s = snap && snap.s;
      if (snap.version !== 1 || !s || s.cols !== 6 || s.rows !== 6 || !Array.isArray(s.cells) || s.cells.length !== 36 ||
          !Number.isFinite(s.score) || !Number.isFinite(s.seed) || !Array.isArray(s.queue) || s.queue.length !== 2 ||
          !Array.isArray(s.goals) || !Array.isArray(s.dist) || !s.made) throw new Error('Invalid saved ocean');
      const state = L.clone(s); state.movesLeft = Infinity;
      const history = (snap.history || []).slice(-12).map((h) => { const c = L.clone(h); c.movesLeft = Infinity; return c; });
      return { s: state, history, waveUsed: !!snap.waveUsed, extraUsed: !!snap.extraUsed };
    } catch (e) { delete save.endlessSession; persist(); return null; }
  }
  window.addEventListener('pagehide', saveEndless);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveEndless(); });
  function startEndless() {
    const lv = { cols: 6, rows: 6, dist: [62, 26, 9, 3], wild: 0.035, moves: null, goals: [], endless: true };
    begin(-1, lv, readEndless());
  }
  function begin(idx, lv, restored) {
    if (Ads()) Ads().hideBanner();
    hideModal();
    const seed = (Math.random() * 4294967296) >>> 0;
    const s = restored ? restored.s : L.newGame(lv, seed);
    G = { idx, lv, s, disp: s.cells.slice(), pops: {}, history: [], busy: false, hover: -1, mode: null, extraUsed: false, waveUsed: false, coinsWon: 0, ghostT: now() };
    if (restored) { G.history = restored.history; G.waveUsed = restored.waveUsed; G.extraUsed = restored.extraUsed; }
    saveEndless();
    show('game');
    $('lvl-label').textContent = idx < 0 ? t('endlessTitle') : t('level');
    $('lvl-num').textContent = idx < 0 ? '' : idx + 1;
    $('goal-label').textContent = idx < 0 ? t('best') : t('goal');
    resize();
    FX.resize();
    renderHud();
    renderQueue(false);
    renderBoosters();
    // tips for the first level that uses something new
    const tips = [];
    if (idx === 0) tips.push('how');
    if (idx === 1) tips.push('next');
    if (idx === 3) tips.push('wild');
    if (idx >= 0 && (lv.rocks || []).length) tips.push('rocks');
    if (idx >= 0 && (lv.chests || []).length) tips.push('chest');
    if (idx >= 0 && (lv.ice || []).length) tips.push('ice');
    if (idx >= 0 && (lv.urchins || []).length) tips.push('urchin');
    Object.keys(BOOSTERS).forEach((b) => { if (idx + 1 >= BOOSTERS[b].unlock && !save.tips[b]) { tips.push(b); } });
    const queue = tips.filter((k) => !save.tips[k]);
    const nextTip = () => { if (queue.length) showTip(queue.shift(), nextTip); };
    nextTip();
    if (restored && s.over) finishEndless();
  }

  function renderHud() {
    const s = G.s;
    const box = $('goals');
    box.innerHTML = '';
    if (G.idx < 0) {
      box.innerHTML = '<div class="goal"><b>' + Math.max(save.endlessBest, 0) + '</b></div>';
      if (s.best >= 2) {
        const d = document.createElement('div'); d.className = 'goal';
        const c = document.createElement('canvas'); pieceCanvas(c, s.best, 40); d.appendChild(c); box.appendChild(d);
      }
    } else {
      s.goals.forEach((g, k) => {
        const d = document.createElement('div');
        d.className = 'goal'; d.dataset.k = k;
        const c = document.createElement('canvas');
        pieceCanvas(c, (g.type === 'rocks' ? -2 : g.type === 'ice' ? 22 : g.type === 'urchins' ? -4 : g.tier), 40);
        d.appendChild(c);
        const left = g.type === 'urchins' ? g.left : g.n - g.have;
        if (left <= 0) { const ch = document.createElement('span'); ch.className = 'check'; ch.innerHTML = ICON.check; d.appendChild(ch); }
        else { const b = document.createElement('b'); b.textContent = left; d.appendChild(b); }
        box.appendChild(d);
      });
    }
    const mb = $('moves-badge');
    if (s.movesLeft === Infinity) { $('moves').innerHTML = ICON.infinity; mb.classList.add('endless'); mb.classList.remove('low'); $('moves-label').textContent = ''; }
    else { $('moves').textContent = s.movesLeft; mb.classList.remove('endless'); mb.classList.toggle('low', s.movesLeft <= 5); $('moves-label').textContent = t('moves'); }
    $('score').textContent = s.score;
  }
  function bumpGoal(k) {
    const el = document.querySelector('.goal[data-k="' + k + '"]');
    if (!el) return;
    el.classList.add('bump'); setTimeout(() => el.classList.remove('bump'), 160);
  }
  function renderQueue(animate) {
    pieceCanvas($('q-now'), G.s.queue[0], 62);
    pieceCanvas($('q-next'), G.s.queue[1], 38);
    const q = document.querySelector('.q-now');
    if (animate) { q.classList.remove('pop'); void q.offsetWidth; q.classList.add('pop'); }
  }

  // ---------- layout & drawing ----------
  function resize() {
    if (!G) return;
    const wrap = $('board-wrap');
    const W = wrap.clientWidth - 26, H = wrap.clientHeight - 26;
    cell = Math.floor(Math.min(W / G.s.cols, H / G.s.rows, 84));
    dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.style.width = cell * G.s.cols + 'px';
    canvas.style.height = cell * G.s.rows + 'px';
    canvas.width = Math.round(cell * G.s.cols * dpr);
    canvas.height = Math.round(cell * G.s.rows * dpr);
    spriteCache.clear();
  }
  window.addEventListener('resize', () => { if (G && $('game').classList.contains('active')) { resize(); FX.resize(); } });

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  const easeOutBack = (k) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };

  let previewGroup = null, previewKey = '';
  function computePreview() {
    const s = G.s, i = G.hover;
    const key = i + ':' + s.queue[0] + ':' + s.moves + ':' + G.mode;
    if (key === previewKey) return previewGroup;
    previewKey = key;
    previewGroup = null;
    if (i < 0 || G.mode || !L.canPlace(s, i)) return null;
    const sim = L.clone(s);
    const res = L.place(sim, i);
    if (res && res.steps.length) {
      const cells = new Set();
      res.steps.forEach((st) => st.cells.forEach((c) => { if (c !== i) cells.add(c); }));
      previewGroup = { cells, to: res.steps[res.steps.length - 1].to, tier: res.placed };
    } else previewGroup = { cells: new Set(), to: 0, tier: res ? res.placed : 0 };
    return previewGroup;
  }

  function frame() {
    requestAnimationFrame(frame);
    const tnow = now();
    FX.draw(tnow);
    if (!G || !$('game').classList.contains('active')) return;
    const s = G.s, C = s.cols, R = s.rows;
    const g = ctx;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, C * cell, R * cell);
    // water cells (rounded tiles) with soft moving light (caustics) clipped to them
    g.save();
    g.beginPath();
    for (let i = 0; i < C * R; i++) {
      if (G.disp[i] === L.HOLE) continue;
      const x = (i % C) * cell, y = ((i / C) | 0) * cell;
      g.moveTo(x + 2 + cell * 0.2, y + 2);
      g.arcTo(x + cell - 2, y + 2, x + cell - 2, y + cell - 2, cell * 0.2); g.arcTo(x + cell - 2, y + cell - 2, x + 2, y + cell - 2, cell * 0.2);
      g.arcTo(x + 2, y + cell - 2, x + 2, y + 2, cell * 0.2); g.arcTo(x + 2, y + 2, x + cell - 2, y + 2, cell * 0.2); g.closePath();
    }
    g.clip();
    const wg = g.createLinearGradient(0, 0, 0, R * cell);
    wg.addColorStop(0, '#86e3f7'); wg.addColorStop(1, '#3aa9da');
    g.fillStyle = wg; g.fillRect(0, 0, C * cell, R * cell);
    for (let i = 0; i < C * R; i++) {
      if (((i % C) + ((i / C) | 0)) % 2) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect((i % C) * cell, ((i / C) | 0) * cell, cell, cell); }
    }
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 5; k++) {
      const px = (0.5 + 0.45 * Math.sin(tnow / (2600 + k * 700) + k * 2.1)) * C * cell;
      const py = (0.5 + 0.45 * Math.cos(tnow / (3100 + k * 500) + k * 1.3)) * R * cell;
      const rad = cell * (1.4 + 0.4 * Math.sin(tnow / 900 + k));
      const lgt = g.createRadialGradient(px, py, 0, px, py, rad);
      lgt.addColorStop(0, 'rgba(255,255,255,.16)'); lgt.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lgt; g.beginPath(); g.arc(px, py, rad, 0, Math.PI * 2); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    g.restore();
    for (let i = 0; i < C * R; i++) {
      if (G.disp[i] === L.HOLE) continue;
      const x = (i % C) * cell, y = ((i / C) | 0) * cell;
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5;
      roundRect(g, x + 2.5, y + 2.5, cell - 5, cell - 5, cell * 0.2); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.16)';
      g.beginPath(); g.ellipse(x + cell * 0.3, y + cell * 0.2, cell * 0.16, cell * 0.05, -0.3, 0, Math.PI * 2); g.fill();
    }
    // glow behind freshly made creatures
    G.glows = (G.glows || []).filter((gl) => {
      const k = (tnow - gl.t0) / 700;
      if (k >= 1) return false;
      const x = (gl.i % C + 0.5) * cell, y = (((gl.i / C) | 0) + 0.5) * cell, rad = cell * (0.5 + 0.9 * k);
      const gg = g.createRadialGradient(x, y, 0, x, y, rad);
      gg.addColorStop(0, 'rgba(255,255,230,' + (0.9 * (1 - k)) + ')'); gg.addColorStop(0.5, gl.color + Math.round(160 * (1 - k)).toString(16).padStart(2, '0')); gg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gg; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
      if (gl.rays) {
        g.save(); g.translate(x, y); g.rotate(tnow / 900); g.globalAlpha = 0.5 * (1 - k); g.fillStyle = '#fff6c0';
        for (let r = 0; r < 10; r++) { g.rotate(Math.PI / 5); g.beginPath(); g.moveTo(0, 0); g.lineTo(cell * 1.6, -cell * 0.12); g.lineTo(cell * 1.6, cell * 0.12); g.closePath(); g.fill(); }
        g.restore();
      }
      return true;
    });
    const pv = computePreview();
    // badges + creatures
    for (let i = 0; i < C * R; i++) {
      const v = G.disp[i];
      if (v === L.EMPTY || v === L.HOLE) continue;
      const x = (i % C) * cell, y = ((i / C) | 0) * cell;
      let sc = 1, dx = 0, dy = 0;
      const p = G.pops[i];
      if (p) {
        const k = (tnow - p) / 380;
        if (k >= 1) delete G.pops[i]; else sc = Math.max(0.01, easeOutBack(Math.max(0, k)));
      }
      if (v >= 1 && v <= L.MAX_TIER) {
        // idle bob, and lean toward the hovered cell when it would merge
        dy = Math.sin(tnow / 600 + i * 1.7) * cell * 0.015;
        if (pv && pv.cells.has(i)) {
          const hx = (G.hover % C) * cell, hy = ((G.hover / C) | 0) * cell;
          const w = 0.12 + 0.06 * Math.sin(tnow / 110);
          dx = (hx - x) * w; dy += (hy - y) * w;
          g.fillStyle = 'rgba(255,255,255,.55)';
          roundRect(g, x + 3, y + 3, cell - 6, cell - 6, cell * 0.2); g.fill();
        }
        const bx = x + cell / 2 + dx, by = y + cell / 2 + dy, br = cell * 0.4 * sc;
        const bg = g.createRadialGradient(bx, by - br * 0.3, br * 0.1, bx, by, br);
        bg.addColorStop(0, 'rgba(255,255,255,.55)'); bg.addColorStop(0.75, 'rgba(255,255,255,.18)'); bg.addColorStop(1, ART.COLORS[v] + 'cc');
        g.fillStyle = bg; g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
      }
      const size = cell * sc;
      const blink = v >= 1 && v <= L.MAX_TIER && ((tnow / 1000 + i * 0.73) % 4.6) < 0.13;
      g.drawImage(sprite(v, cell * dpr, blink), x + (cell - size) / 2 + dx, y + (cell - size) / 2 + dy, size, size);
    }
    // ghost of the current piece
    if (G.hover >= 0 && !G.busy) {
      const i = G.hover, x = (i % C) * cell, y = ((i / C) | 0) * cell;
      if (G.mode === 'net') {
        if (G.disp[i] !== L.EMPTY && G.disp[i] !== L.HOLE) {
          g.strokeStyle = '#ff4f7a'; g.lineWidth = 4;
          roundRect(g, x + 3, y + 3, cell - 6, cell - 6, cell * 0.2); g.stroke();
        }
      } else if (L.canPlace(s, i)) {
        const a = 0.55 + 0.25 * Math.sin(tnow / 160);
        g.globalAlpha = a;
        g.drawImage(sprite(s.queue[0], cell * dpr), x, y, cell, cell);
        g.globalAlpha = 1;
        g.strokeStyle = pv && pv.cells.size ? '#ffe27a' : 'rgba(255,255,255,.9)';
        g.lineWidth = 3; g.setLineDash([6, 5]);
        roundRect(g, x + 3, y + 3, cell - 6, cell - 6, cell * 0.2); g.stroke();
        g.setLineDash([]);
        if (pv && pv.to) {
          // badge with what it becomes
          const bs = cell * 0.46;
          g.fillStyle = '#fff'; g.strokeStyle = '#ffb21e'; g.lineWidth = 3;
          g.beginPath(); g.arc(x + cell - bs * 0.35, y + bs * 0.35, bs * 0.55, 0, Math.PI * 2); g.fill(); g.stroke();
          g.drawImage(sprite(pv.to, bs * dpr), x + cell - bs * 0.85, y - bs * 0.15, bs, bs);
        }
      }
    }
    // flying merge pieces
    G.flyers = (G.flyers || []).filter((f) => {
      const k = (tnow - f.t0) / f.dur;
      if (k >= 1) return false;
      const e = k * k;
      const x = f.x0 + (f.x1 - f.x0) * e, y = f.y0 + (f.y1 - f.y0) * e;
      const size = cell * (1 - 0.4 * e);
      g.drawImage(sprite(f.tier, cell * dpr), x - size / 2, y - size / 2, size, size);
      return true;
    });
    // net mode hint
    if (G.mode === 'net') {
      g.fillStyle = 'rgba(255,79,122,.08)'; g.fillRect(0, 0, C * cell, R * cell);
    }
  }

  // ---------- effects ----------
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
    function draw(tnow) {
      if (!W) resizeFx();
      g.setTransform(r, 0, 0, r, 0, 0);
      g.clearRect(0, 0, W, H);
      items = items.filter((it) => {
        const k = (tnow - it.t0) / it.dur;
        if (k < 0) return true;
        if (k >= 1) return false;
        it.draw(k);
        return true;
      });
    }
    function add(it) { it.t0 = it.t0 || now(); items.push(it); }
    return {
      resize: resizeFx, draw,
      point(el, fx, fy) { const a = cv.getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: b.left - a.left + b.width * fx, y: b.top - a.top + b.height * fy }; },
      bubbles(x, y, color, n) {
        for (let i = 0; i < n; i++) {
          const ang = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 70, sz = 3 + Math.random() * 6;
          add({ dur: 600 + Math.random() * 400, draw(k) {
            g.globalAlpha = 1 - k;
            g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.fillStyle = color;
            const px = x + Math.cos(ang) * sp * k, py = y + Math.sin(ang) * sp * k - 50 * k;
            g.beginPath(); g.arc(px, py, sz * (1 - k * 0.3), 0, Math.PI * 2); g.fill(); g.stroke();
            g.globalAlpha = 1;
          } });
        }
        add({ dur: 380, draw(k) {
          g.globalAlpha = (1 - k) * 0.9; g.strokeStyle = '#fff'; g.lineWidth = 4 * (1 - k);
          g.beginPath(); g.arc(x, y, 10 + 40 * k, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
        } });
        for (let i = 0; i < 3; i++) {
          const ang = Math.random() * Math.PI * 2, sp = 20 + Math.random() * 40;
          add({ dur: 550, draw(k) {
            g.globalAlpha = 1 - k; g.fillStyle = '#fff';
            ART.sparkle(g, x + Math.cos(ang) * sp * k, y + Math.sin(ang) * sp * k, 5 * Math.sin(Math.PI * k));
            g.globalAlpha = 1;
          } });
        }
      },
      chips(x, y) {
        for (let i = 0; i < 10; i++) {
          const ang = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 60, sz = 3 + Math.random() * 5;
          add({ dur: 500, draw(k) {
            g.globalAlpha = 1 - k; g.fillStyle = i % 2 ? '#9aa6b8' : '#5f6b80';
            g.fillRect(x + Math.cos(ang) * sp * k - sz / 2, y + Math.sin(ang) * sp * k + 80 * k * k - sz / 2, sz, sz);
            g.globalAlpha = 1;
          } });
        }
      },
      text(x, y, str, color, size) {
        add({ dur: 950, draw(k) {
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
      wave() {
        add({ dur: 1100, draw(k) {
          const x = -W * 0.3 + (W * 1.6) * k;
          g.save(); g.globalAlpha = 0.85 * Math.sin(Math.PI * k);
          const gr = g.createLinearGradient(x - 160, 0, x + 40, 0);
          gr.addColorStop(0, 'rgba(120,220,255,0)'); gr.addColorStop(0.7, 'rgba(160,235,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
          g.fillStyle = gr;
          g.beginPath(); g.moveTo(x - 200, 0); g.lineTo(x, 0);
          for (let yy = 0; yy <= H; yy += 20) g.lineTo(x + Math.sin(yy / 30 + k * 10) * 18, yy);
          g.lineTo(x - 200, H); g.closePath(); g.fill(); g.restore();
        } });
      },
      confetti() {
        const cols = ['#ff7a9a', '#ffd23f', '#5fd17a', '#4fc3ff', '#b07cff', '#ffffff'];
        for (let i = 0; i < 110; i++) {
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
  function flash() { const f = $('flash'); if (!f) return; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
  function shake() { const f = $('board-frame'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
  function cellCenter(i) {
    const p = FX.point(canvas, 0, 0);
    return { x: p.x + (i % G.s.cols + 0.5) * cell, y: p.y + (((i / G.s.cols) | 0) + 0.5) * cell };
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- input ----------
  function cellAt(ev) {
    const r = canvas.getBoundingClientRect();
    const c = Math.floor((ev.clientX - r.left) / cell), rr = Math.floor((ev.clientY - r.top) / cell);
    if (c < 0 || rr < 0 || c >= G.s.cols || rr >= G.s.rows) return -1;
    return rr * G.s.cols + c;
  }
  let pressed = false;
  canvas.addEventListener('pointerdown', (e) => { if (!G || G.busy) return; pressed = true; G.hover = cellAt(e); });
  canvas.addEventListener('pointermove', (e) => { if (!G || G.busy) return; if (pressed || e.pointerType === 'mouse') G.hover = cellAt(e); });
  canvas.addEventListener('pointerleave', () => { if (G) G.hover = -1; pressed = false; });
  canvas.addEventListener('pointerup', (e) => {
    if (!G || G.busy || !pressed) return;
    pressed = false;
    const i = cellAt(e);
    if (e.pointerType !== 'mouse') G.hover = -1;
    if (i < 0) return;
    if (G.mode === 'net') { useNet(i); return; }
    if (!L.canPlace(G.s, i)) { Sound.nope(); return; }
    doPlace(i);
  });

  async function doPlace(i) {
    const s = G.s, sess = G;
    G.busy = true;
    G.history.push(L.clone(s));
    if (G.history.length > 12) G.history.shift();
    const before = s.cells.slice();
    const goalBefore = s.goals.map((g) => g.have);
    const res = L.place(s, i);
    saveEndless();
    G.disp = before;
    G.disp[i] = res.placed;
    G.pops[i] = now();
    Sound.plop();
    if (res.wildAs) { const c = cellCenter(i); FX.bubbles(c.x, c.y, '#ffd23f', 8); Sound.shimmer(); }
    renderQueue(true);
    await wait(160);
    if (G !== sess) return;
    for (const st of res.steps) {
      if (G !== sess) return;
      // pieces swim to the placed cell
      const to = cellCenter(st.at);
      const from0 = FX.point(canvas, 0, 0);
      G.flyers = G.flyers || [];
      for (const c of st.cells) {
        if (c === st.at) continue;
        const p = { x: (c % s.cols + 0.5) * cell, y: (((c / s.cols) | 0) + 0.5) * cell };
        G.flyers.push({ tier: st.tier, x0: p.x, y0: p.y, x1: to.x - from0.x, y1: to.y - from0.y, t0: now(), dur: 230 });
        G.disp[c] = L.EMPTY;
      }
      G.disp[st.at] = L.EMPTY;
      Sound.bubble();
      await wait(230);
      if (G !== sess) return;
      G.disp[st.at] = st.to;
      G.pops[st.at] = now();
      G.glows = G.glows || []; G.glows.push({ i: st.at, t0: now(), color: ART.COLORS[st.to], rays: st.to >= 5 });
      if (st.to >= 6) flash();
      for (const [b, v] of st.broken) {
        G.disp[b] = v;
        if (v !== L.EMPTY) G.pops[b] = now();
        const c = cellCenter(b); FX.chips(c.x, c.y);
      }
      if (st.broken.length) Sound.crack();
      Sound.merge(st.to, st.chain);
      FX.bubbles(to.x, to.y, ART.COLORS[st.to], 10 + st.to * 2);
      FX.text(to.x, to.y - cell * 0.4, '+' + st.gained, '#0b6aa8', 26);
      if (st.chain >= 2) toast(t('chain')[Math.min(5, st.chain)]);
      if (st.to >= 3 && !save.seen[st.to]) {
        save.seen[st.to] = 1; persist();
        setTimeout(() => toast(t('newFriend') + ' ' + NAMES[st.to], true), st.chain >= 2 ? 900 : 0);
      }
      renderHud();
      await wait(260);
    }
    if (G !== sess) return;
    if (res.spread >= 0) {
      G.disp[res.spread] = L.URCHIN; G.pops[res.spread] = now();
      const c = cellCenter(res.spread); FX.chips(c.x, c.y); Sound.nope();
      await wait(220);
      if (G !== sess) return;
    }
    if (res.bonusWild) { toast('★ ' + (LANG === 'ru' ? 'Радужная жемчужина!' : 'Wild Pearl!'), true); Sound.shimmer(); renderQueue(true); }
    G.disp = s.cells.slice();
    s.goals.forEach((g, k) => { if (g.have !== goalBefore[k]) bumpGoal(k); });
    renderHud();
    G.busy = false;
    if (s.over) finish();
  }

  // ---------- boosters ----------
  function renderBoosters() {
    const box = $('boosters');
    box.innerHTML = '';
    Object.keys(BOOSTERS).forEach((id) => {
      const b = BOOSTERS[id];
      const lvlNum = G.idx < 0 ? 999 : G.idx + 1;
      const locked = G.idx >= 0 && lvlNum < b.unlock;
      const el = document.createElement('button');
      el.className = 'boost' + (locked ? ' locked' : '') + (G.mode === id ? ' active' : '');
      const cnt = save.boosters[id] || 0;
      el.innerHTML = b.svg + (locked ? '<span class="blv">' + t('lvShort') + b.unlock + '</span>'
        : cnt > 0 ? '<span class="bcount">' + cnt + '</span>' : '<span class="bcount plus">+</span>') + (locked ? '' : '<span class="bname">' + t(id) + '</span>');
      el.addEventListener('click', () => boosterPress(id, locked));
      box.appendChild(el);
    });
  }
  function spend(id) { save.boosters[id] = Math.max(0, (save.boosters[id] || 0) - 1); saveEndless(); persist(); }
  function boosterPress(id, locked) {
    if (!G || G.busy || G.s.over) return;
    if (locked) { Sound.nope(); return; }
    Sound.click();
    if ((save.boosters[id] || 0) <= 0) { openBoosterShop(id); return; }
    if (id === 'undo') {
      if (!G.history.length) { toast(t('nothingUndo'), true); return; }
      G.s = G.history.pop();
      G.disp = G.s.cells.slice();
      spend(id);
      Sound.wave();
      renderHud(); renderQueue(true); renderBoosters();
      return;
    }
    if (id === 'swap') {
      L.swapQueue(G.s);
      spend(id);
      Sound.bubble();
      renderQueue(true); renderBoosters();
      return;
    }
    if (id === 'net') {
      G.mode = G.mode === 'net' ? null : 'net';
      if (G.mode) toast(t('pickCell'), true);
      renderBoosters();
    }
  }
  function useNet(i) {
    const v = G.s.cells[i];
    if (v === L.EMPTY || v === L.HOLE) { Sound.nope(); return; }
    G.history.push(L.clone(G.s));
    L.netRemove(G.s, i);
    const c = cellCenter(i);
    if (v < 0) FX.chips(c.x, c.y); else FX.bubbles(c.x, c.y, ART.COLORS[v] || '#fff', 10);
    Sound.bubble();
    G.disp = G.s.cells.slice();
    G.mode = null;
    spend('net');
    renderHud(); renderBoosters();
    if (G.s.over) finish();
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
  function closeShop() { $('shop').classList.add('hidden'); if (G) renderBoosters(); }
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
    const earned = Ads() ? await Ads().showRewarded() : true;
    v.disabled = false;
    if (!earned) return;
    save.boosters[shopId]++;
    persist();
    Sound.collect();
    closeShop();
  });

  // ---------- end of a level ----------
  function finish() {
    const s = G.s;
    if (G.idx < 0) { finishEndless(); return; }
    if (s.over === 'won') {
      const ratio = s.movesLeft / G.lv.moves;
      const stars = ratio >= 0.3 ? 3 : ratio >= 0.12 ? 2 : 1;
      const i = G.idx;
      const prevStars = save.stars[i] || 0;
      save.stars[i] = Math.max(save.stars[i] || 0, stars);
      save.best[i] = Math.max(save.best[i] || 0, s.score);
      save.unlocked = Math.max(save.unlocked, i + 2);
      G.coinsWon = Math.max(0, stars - prevStars) * 10; // replays pay only for new stars
      save.coins += G.coinsWon;
      persist();
      window.Retention.win();
      Sound.win();
      FX.confetti();
      const sess = G; // the player may leave for the map before the window opens
      setTimeout(() => { if (G === sess) showModal(true, stars); }, 700);
    } else {
      Sound.lose();
      shake();
      const sess = G;
      setTimeout(() => { if (G === sess) showModal(false, 0); }, 500);
    }
  }
  function finishEndless() {
    const s = G.s;
    const rec = s.score > save.endlessBest;
    // offer one free wave first
    if (!G.waveUsed) { const sess = G; Sound.lose(); shake(); setTimeout(() => { if (G === sess) showModal(false, 0); }, 500); return; }
    endEndless(rec);
  }
  function endEndless() {
    if (G.finished) return;
    G.finished = true;
    delete save.endlessSession;
    const s = G.s;
    const rec = s.score > save.endlessBest;
    if (rec) save.endlessBest = s.score;
    save.endlessTier = Math.max(save.endlessTier || 0, s.best);
    G.coinsWon = Math.min(60, Math.floor(s.score / 400) * 5);
    save.coins += G.coinsWon;
    persist();
    if (rec) { Sound.win(); FX.confetti(); }
    showModal('endless', 0, rec);
  }

  function showModal(won, stars, record) {
    const sess = G, s = G.s;
    const endless = won === 'endless';
    const last = G.idx === LEVELS.length - 1;
    const card = document.querySelector('#modal .card');
    card.classList.toggle('won', won === true || (endless && record));
    card.classList.toggle('lost', !(won === true || (endless && record)));
    const extra = $('modal-extra');
    extra.classList.add('hidden');
    extra.disabled = false;
    const box = $('modal-stars');
    box.innerHTML = '';
    if (endless) {
      $('modal-title').textContent = record ? t('newBest') : t('gameOver');
      const d = document.createElement('div'); d.className = 'new-friend';
      const c = document.createElement('canvas'); pieceCanvas(c, Math.max(1, s.best), 120); d.appendChild(c); box.appendChild(d);
      $('modal-text').innerHTML = t('biggest') + ': ' + NAMES[Math.max(1, s.best)] + '<br>' + t('score') + ': <b>' + s.score + '</b><span class="coin-gain">' + COIN + '+' + G.coinsWon + '</span>';
    } else if (won) {
      $('modal-title').textContent = t('win');
      box.innerHTML = [0, 1, 2].map((k) => ICON.star(k < stars ? '#ffcf3a' : 'rgba(0,0,0,.25)')).join('');
      [...box.children].forEach((el, k) => {
        if (k < stars) setTimeout(() => { el.classList.add('in'); Sound.star(k); }, 350 + k * 320);
        else el.classList.add('off');
      });
      $('modal-text').innerHTML = (last ? t('allDone') + '<br>' : '') + t('score') + ': <b>' + s.score + '</b><span class="coin-gain">' + COIN + '+<span id="cw">' + G.coinsWon + '</span></span>';
      extra.classList.toggle('hidden', !G.coinsWon);
      extra.innerHTML = ICON.video + '<span>' + t('double') + '</span>';
      extra.onclick = async () => {
        Sound.click();
        extra.disabled = true;
        const earned = Ads() ? await Ads().showRewarded() : true;
        if (!earned || G !== sess) { extra.disabled = false; return; }
        save.coins += G.coinsWon; G.coinsWon *= 2; persist();
        const cw = $('cw'); if (cw) cw.textContent = G.coinsWon;
        Sound.collect();
        extra.classList.add('hidden');
      };
    } else {
      const full = s.over === 'full';
      $('modal-title').textContent = full ? t('full') : t('lose');
      if (G.idx >= 0) {
        const left = document.createElement('div'); left.className = 'left-goals';
        s.goals.forEach((g) => {
          if (g.have >= g.n) return;
          const d = document.createElement('div'); d.className = 'goal';
          const c = document.createElement('canvas'); pieceCanvas(c, (g.type === 'rocks' ? -2 : g.type === 'ice' ? 22 : g.type === 'urchins' ? -4 : g.tier), 48); d.appendChild(c);
          const b = document.createElement('b'); b.textContent = g.type === 'urchins' ? g.left : g.n - g.have; d.appendChild(b);
          left.appendChild(d);
        });
        box.appendChild(left);
      }
      $('modal-text').innerHTML = full ? t('fullText') : t('loseText');
      const canOffer = full ? !G.waveUsed : !G.extraUsed;
      if (canOffer) {
        extra.classList.remove('hidden');
        extra.innerHTML = (full ? ICON.wave : ICON.video) + '<span>' + (full ? t('wave') : t('extra')) + '</span>';
        extra.onclick = async () => {
          Sound.click();
          extra.disabled = true;
          const earned = Ads() ? await Ads().showRewarded() : true;
          extra.disabled = false;
          if (!earned || G !== sess) return;
          hideModal();
          if (full) {
            G.waveUsed = true;
            Sound.wave(); FX.wave();
            const removed = L.wave(s, 8);
            if (s.movesLeft !== Infinity && s.movesLeft <= 0) L.addMoves(s, 5);
            saveEndless();
            await wait(450);
            if (G !== sess) return;
            removed.forEach((i) => { const c = cellCenter(i); FX.bubbles(c.x, c.y, '#bff3ff', 5); });
          } else {
            G.extraUsed = true;
            L.addMoves(s, 5);
          }
          G.disp = s.cells.slice();
          saveEndless();
          renderHud();
        };
      }
    }
    const main = $('modal-main');
    if (endless) {
      main.textContent = t('retry');
      main.onclick = async () => { Sound.click(); await afterLevel(sess); startEndless(); };
    } else if (G.idx < 0) {
      // endless, first game over: wave offer or finish
      main.textContent = t('gameOver');
      main.onclick = () => { Sound.click(); hideModal(); G.waveUsed = true; endEndless(); };
    } else {
      main.textContent = won && !last ? t('next2') : t('retry');
      main.onclick = async () => { Sound.click(); await afterLevel(sess); if (won && !last) startLevel(sess.idx + 1); else startLevel(sess.idx); };
    }
    $('modal-map').onclick = async () => {
      Sound.click();
      if (G && G.idx < 0 && !endless) { G.waveUsed = true; endEndless(); return; }
      await afterLevel(sess); G = null; renderMenu();
    };
    $('modal').classList.remove('hidden');
  }
  function hideModal() { $('modal').classList.add('hidden'); }

  // Explains something new the first time it appears.
  function showTip(id, done) {
    const [title, text] = TIPS[LANG][id];
    $('tip-title').textContent = title;
    $('tip-text').textContent = text;
    const pic = $('tip-pic');
    pic.innerHTML = '';
    if (BOOSTERS[id]) {
      pic.innerHTML = '<div class="tip-booster">' + BOOSTERS[id].svg + '<b>×3</b></div>';
      save.boosters[id] = (save.boosters[id] || 0) + 3;
    } else {
      const seqs = { how: [1, 1, 1, '→', 2], next: [2, 2, 2, '→', 3], wild: [99, '=', 4], rocks: [-2, '+', 3, 3, 3], chest: [-3, '→', -2], ice: [22, '+', 3, 3, 3, '→', 2], urchin: [-4, '→', -4, -4], endless: [7, 8, 9] };
      (seqs[id] || [1]).forEach((p) => {
        if (typeof p === 'string') { const sp = document.createElement('b'); sp.textContent = p; sp.style.cssText = 'align-self:center;color:#0f4566;font-size:1.6rem'; pic.appendChild(sp); return; }
        const c = document.createElement('canvas'); pieceCanvas(c, p, 52); c.style.width = c.style.height = '52px'; pic.appendChild(c);
      });
    }
    $('tip').classList.remove('hidden');
    $('tip-ok').onclick = () => {
      Sound.click();
      save.tips[id] = true;
      persist();
      $('tip').classList.add('hidden');
      if (G) renderBoosters();
      done();
    };
  }
  // A finished level may be followed by an interstitial (the ads module decides).
  async function afterLevel(sess) {
    hideModal();
    if (Ads() && sess) await Ads().levelFinished(sess.idx < 0 ? 99 : sess.idx + 1);
  }
  function leaveLevel() {
    Sound.click(); $('shop').classList.add('hidden'); saveEndless(); G = null; renderMenu();
  }
  function requestLeave() {
    if (window.Retention.isOpen()) return;
    if (!G || G.idx === -1 || G.s.over || !G.history.length) leaveLevel();
    else window.Retention.confirm({ onYes: leaveLevel });
  }
  $('back').addEventListener('click', requestLeave);

  // ---------- daily reward, Android Back, Play rating ----------
  const isOpen = (id) => !$(id).classList.contains('hidden');
  window.Retention.init({
    key: 'tidepool', lang: LANG, rewards: [20, 25, 30, 40, 50, 60, 120], coinHtml: COIN.replace('<svg ', '<svg class="rt-coin" '),
    music: { bpm: 98, root: 65, scale: 'major', chords: [0, 5, 3, 4], lead: 'triangle' },
    cardClass: 'card', ribbonClass: 'ribbon green-ribbon', toggles: true,
    theme: { card: '#f2fbff', text: '#0f4566', sub: '#3e7598', accent: '#ffcf3a', accentText: '#5a3a00', good: '#ff5f8f', tile: 'rgba(15,69,102,.08)' },
    ready: () => save.unlocked > 1,
    grant: (n) => { save.coins += n; persist(); $('coins').innerHTML = COIN + '<b>' + save.coins + '</b>'; Sound.collect(); },
    store: Ads() && { canBuy: () => Ads().canBuy(), packs: () => Ads().coinPacks(), buy: (id) => Ads().buyCoins(id), onCoins: (fn) => Ads().onCoins(fn) },
    showRewarded: () => (Ads() ? Ads().showRewarded() : Promise.resolve(true)), toast: (m) => toast(m, true),
    onBack: () => {
      if (document.querySelector('.ad-stub')) return true;
      if (document.querySelector('.book-modal')) { if (bookBack) bookBack(); return true; }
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
  // ---------- creature book: every friend you have merged, with a coin gift for each new one ----------
  const BOOK_ICON = '<svg viewBox="0 0 24 24"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z" fill="#fff"/><path d="M6.5 8h2.5M6.5 11h2.5M15 8h2.5M15 11h2.5" stroke="#2a8fc0" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const BOOK = LANG === 'ru' ? { title: 'Книга существ', sub: 'Сливайте фигурки, чтобы встретить новых друзей.', gift: 'Подарок', unknown: '???', close: 'Закрыть' }
    : { title: 'Creature book', sub: 'Merge pieces to meet new friends.', gift: 'Gift', unknown: '???', close: 'Close' };
  const bookGift = (tier) => 20 * tier;
  const isSeen = (tier) => tier <= 2 || !!save.seen[tier];
  function bookReady() { save.book = save.book || {}; let n = 0; for (let k = 3; k <= 10; k++) if (isSeen(k) && !save.book[k]) n++; return n; }
  function renderBookBtn() {
    let b = $('book-btn');
    if (!b) {
      b = document.createElement('button'); b.id = 'book-btn'; b.className = 'round-btn book-btn'; b.setAttribute('aria-label', BOOK.title);
      b.onclick = () => { Sound.click(); openBook(); };
      $('menu').appendChild(b);
    }
    const n = bookReady();
    b.innerHTML = BOOK_ICON + (n ? '<i class="book-badge">' + n + '</i>' : '');
  }
  function openBook() {
    save.book = save.book || {};
    const ov = document.createElement('div');
    ov.className = 'modal book-modal';
    let cells = '';
    for (let k = 1; k <= 10; k++) {
      const seen = isSeen(k), gift = k >= 3 && seen && !save.book[k];
      cells += '<div class="book-cell' + (seen ? '' : ' unknown') + '"><canvas data-t="' + k + '"></canvas><span>' + (seen ? NAMES[k] : BOOK.unknown) + '</span>' +
        (gift ? '<button class="btn gold book-gift" data-k="' + k + '">' + BOOK.gift + ' ' + COIN + bookGift(k) + '</button>' : '') + '</div>';
    }
    ov.innerHTML = '<div class="card book-card"><div class="ribbon green-ribbon">' + BOOK.title + '</div><p class="book-sub">' + BOOK.sub + '</p><div class="book-grid">' + cells + '</div>' +
      '<button class="btn green big book-close">' + BOOK.close + '</button></div>';
    document.body.appendChild(ov);
    ov.querySelectorAll('canvas[data-t]').forEach((c) => { pieceCanvas(c, +c.dataset.t, 56); c.style.width = c.style.height = '56px'; });
    const close = () => { ov.remove(); renderBookBtn(); };
    ov.querySelector('.book-close').onclick = () => { Sound.click(); close(); };
    ov.querySelectorAll('.book-gift').forEach((b) => b.onclick = () => {
      const k = +b.dataset.k; if (save.book[k]) return;
      save.book[k] = 1; save.coins += bookGift(k); persist();
      $('coins').innerHTML = COIN + '<b>' + save.coins + '</b>';
      Sound.collect(); window.Retention.buzz('good');
      b.remove();
    });
    bookBack = close;
  }
  let bookBack = null;

  // tapping the coin counter opens the coin shop (only in the Play Store app)
  [$('coins')].forEach((el) => el.addEventListener('click', () => { if (window.Retention.coinShop()) el.style.cursor = 'pointer'; }));
  window.Retention.settingsButtons($('set-sound').parentNode, 'btn ghost set-row', { before: $('set-noads') });
  // a short vibration with the key sounds (Retention.buzz respects the Vibration setting)
  [[Sound, 'plop', 'tap'], [Sound, 'merge', 'good'], [Sound, 'win', 'big'], [Sound, 'lose', 'bad']].forEach(([o, k, kind]) => {
    const f = o[k]; if (typeof f === 'function') o[k] = function () { window.Retention.buzz(kind); return f.apply(this, arguments); };
  });

  requestAnimationFrame(frame);
  renderMenu();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if ($('menu').classList.contains('active')) renderMenu(); });
  // first unlock of endless mode
  if (save.unlocked > ENDLESS_UNLOCK && !save.tips.endless) showTip('endless', () => {});
  window.__tide = { get G() { return G; }, save, startLevel, startEndless, renderMenu, persist, finish: () => finish(), refresh: () => { G.disp = G.s.cells.slice(); renderHud(); renderQueue(false); renderBoosters(); } };
})();
