(async function () {
  'use strict';
  const L = window.TideLogic;
  const LEVELS = window.TIDE_LEVELS;
  const CH_SIZE = window.TIDE_CHAPTER_SIZE;
  const Art = window.TideArt;
  await Art.ready;
  const Ads = window.TideAds;
  const $ = (id) => document.getElementById(id);
  const now = () => performance.now();

  // ---------- text ----------
  const RU = (navigator.language || '').toLowerCase().startsWith('ru');
  const T = RU ? {
    subtitle: 'Морские пары', play: 'Играть', level: 'Уровень', pairs: 'Пары', map: 'Карта', next: 'Дальше', retry: 'Ещё раз',
    won: 'Уровень пройден!', lost: 'Время вышло!', popped: 'Рыба-ёж лопнула!', calmPuffers: '+5 рыбам-ежам за видео', tideTurned: 'Течение сменилось!', pairsLeftFor: 'пар до взрыва', lostText: 'Осталось пар: ', addTime: '+30 секунд за видео',
    doubleCoins: 'Удвоить монеты за видео', gotIt: 'Понятно!', settings: 'Настройки', close: 'Закрыть',
    soundOn: 'Звук: вкл', soundOff: 'Звук: выкл', noAds: 'Убрать рекламу', noAdsDone: 'Реклама отключена', restore: 'Восстановить покупки',
    privacy: 'Настройки рекламы', policy: 'Политика конфиденциальности', noTimer: 'без времени', noMoves: 'Нет ходов! Перемешиваем',
    noPath: 'Слишком много поворотов', combo: 'Комбо', freezeOn: 'Время заморожено!', inBrowser: 'Покупка доступна в приложении из Google Play',
    buyFor: 'Купить за', watch: 'Смотреть видео', notEnough: 'Не хватает монет', unlockAt: 'ур.', earned: 'Монеты: ',
    great: ['Отлично!', 'Супер!', 'Волшебно!', 'Здорово!'],
    chapters: ['Солнечная лагуна', 'Коралловый сад', 'Каменистый берег', 'Лес водорослей', 'Жемчужная бухта', 'Затонувший корабль', 'Синяя глубина', 'Светящийся риф'],
    tips: {
      rules: ['Как играть', 'Найдите две одинаковые плитки и нажмите на них. Их можно соединить линией не больше чем с двумя поворотами, и линия не должна проходить через другие плитки. Линия может обходить поле снаружи.'],
      timer: ['Часы', 'Теперь у уровня есть время. Чем быстрее вы очистите поле, тем больше звёзд. Быстрые пары подряд дают комбо и пару лишних секунд.'],
      down: ['Течение', 'Стрелка вверху показывает течение. После каждой пары плитки сползают в эту сторону.'],
      rock: ['Камни', 'Камни нельзя убрать, и линия через них не проходит. Обходите их!'],
      side: ['Новые течения', 'Течение бывает вверх, влево и вправо. Смотрите на стрелку в углу.'],
      shell: ['Ракушки', 'Под закрытой ракушкой прячется плитка. Уберите пару рядом с ракушкой, и она откроется.'],
      split: ['Водовороты', 'Теперь поле делится пополам: половинки разъезжаются в стороны или съезжаются к середине.'],
      puffer: ['Рыба-ёж', 'Число на рыбе-еже уменьшается с каждой убранной парой. Уберите её пару, пока число не дошло до нуля, иначе она лопнет!'],
      tide: ['Смена течения', 'Течение меняет направление каждые несколько пар. Следите за стрелкой: плитки поплывут по-новому.'],
    },
    boosters: {
      hint: ['Подсказка', 'Показывает одну пару, которую можно убрать.'],
      shuffle: ['Перемешать', 'Перемешивает все плитки на поле.'],
      freeze: ['Заморозка', 'Останавливает часы на 15 секунд.'],
    },
  } : {
    subtitle: 'Ocean match puzzle', play: 'Play', level: 'Level', pairs: 'Pairs', map: 'Map', next: 'Next', retry: 'Retry',
    won: 'Level complete!', lost: "Time's up!", popped: 'A puffer popped!', calmPuffers: '+5 to puffers for a video', tideTurned: 'The tide turned!', pairsLeftFor: 'pairs before it pops', lostText: 'Pairs left: ', addTime: '+30 seconds for a video',
    doubleCoins: 'Double coins for a video', gotIt: 'Got it!', settings: 'Settings', close: 'Close',
    soundOn: 'Sound: on', soundOff: 'Sound: off', noAds: 'Remove ads', noAdsDone: 'Ads removed', restore: 'Restore purchases',
    privacy: 'Ad privacy settings', policy: 'Privacy policy', noTimer: 'no timer', noMoves: 'No moves! Shuffling',
    noPath: 'Too many turns', combo: 'Combo', freezeOn: 'Time frozen!', inBrowser: 'Available in the Google Play app',
    buyFor: 'Buy for', watch: 'Watch video', notEnough: 'Not enough coins', unlockAt: 'lv', earned: 'Coins: ',
    great: ['Great!', 'Super!', 'Splendid!', 'Wonderful!'],
    chapters: ['Sunny Lagoon', 'Coral Garden', 'Rocky Shore', 'Kelp Forest', 'Pearl Bay', 'Sunken Ship', 'Deep Blue', 'Glow Reef'],
    tips: {
      rules: ['How to play', 'Tap two matching tiles. They pair up if a line with at most two turns joins them without crossing other tiles. The line may go around the outside of the board.'],
      timer: ['The clock', 'Levels now have a clock. Clear the board faster to earn more stars. Quick pairs in a row make a combo and give you a few extra seconds.'],
      down: ['Currents', 'The arrow at the top shows the current. After each pair the tiles drift that way.'],
      rock: ['Rocks', 'Rocks never go away and lines cannot pass through them. Go around!'],
      side: ['New currents', 'Currents can also flow up, left and right. Watch the arrow in the corner.'],
      shell: ['Shells', 'A closed shell hides a tile. Clear a pair next to it and the shell opens.'],
      split: ['Whirlpools', 'Now the board splits in two: the halves drift apart or toward the middle.'],
      puffer: ['Puffers', 'The number on a puffer drops with every pair you clear. Match its pair before it reaches zero, or it pops!'],
      tide: ['Changing tide', 'The current turns every few pairs. Watch the arrow: the tiles will drift a new way.'],
    },
    boosters: {
      hint: ['Hint', 'Shows one pair you can clear.'],
      shuffle: ['Shuffle', 'Shuffles all the tiles on the board.'],
      freeze: ['Freeze', 'Stops the clock for 15 seconds.'],
    },
  };
  document.documentElement.lang = RU ? 'ru' : 'en';
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = T[el.dataset.t]; });
  const CH_COLORS = ['#ffb21e', '#ff6f9a', '#8a9bb0', '#2e9e4f', '#9b7bff', '#a0612d', '#1d5fd1', '#13b5a6'];

  // ---------- boosters ----------
  const BOOSTERS = [
    { id: 'hint', unlock: 4 },
    { id: 'shuffle', unlock: 7 },
    { id: 'freeze', unlock: 10 },
  ];
  const BOOSTER_PRICE = 30;
  const ICONS = {
    hint: '<svg viewBox="0 0 48 48"><circle cx="20" cy="20" r="12" fill="#8abfb4" stroke="#2e6862" stroke-width="4"/><path d="M29 29l11 11" stroke="#ae854c" stroke-width="7" stroke-linecap="round"/><path d="M15 16a7 7 0 0 1 7-4" stroke="#2e6862" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
    shuffle: '<svg viewBox="0 0 48 48"><path d="M6 14h9c9 0 11 20 20 20h5M6 34h9c4 0 6-4 8-8m6-6c2-4 4-6 6-6h5" fill="none" stroke="#2e6862" stroke-width="5" stroke-linecap="round"/><path d="M36 8l7 6-7 6zM36 28l7 6-7 6z" fill="#ae854c"/></svg>',
    freeze: '<svg viewBox="0 0 48 48"><g stroke="#8abfb4" stroke-width="4.5" stroke-linecap="round"><path d="M24 4v40M6.7 14l34.6 20M6.7 34l34.6-20"/><path d="M18 8l6 5 6-5M18 40l6-5 6 5M5 21l8-1-1-8M43 27l-8 1 1 8M5 27l8 1-1 8M43 21l-8-1 1-8" fill="none"/></g></svg>',
    coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffc21a" stroke="#c97800" stroke-width="2"/><circle cx="12" cy="12" r="6" fill="none" stroke="#fff3b0" stroke-width="1.6"/></svg>',
    video: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="15" height="14" rx="3" fill="#fff"/><path d="M17 10l5-3v10l-5-3z" fill="#fff"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="#ffd34a" stroke="#c97800" stroke-width="1.2"/></svg>',
    starOff: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="rgba(10,53,102,.25)"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8.6 4.9l1.9 1.5-2 3.4-2.3-.8a7.7 7.7 0 0 1-1.9 1.1L16 21h-4l-.4-2.4a7.7 7.7 0 0 1-1.9-1.1l-2.3.8-2-3.4 1.9-1.5a7.6 7.6 0 0 1 0-2.2L5.4 9.6l2-3.4 2.3.8a7.7 7.7 0 0 1 1.9-1.1L12 3h4l.4 2.4a7.7 7.7 0 0 1 1.9 1.1l2.3-.8 2 3.4-1.9 1.5a7.6 7.6 0 0 1 0 2.2z" transform="translate(-2 0)"/></svg>',
    sound: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  };
  const GRAV_ICON = (g) => {
    const arrow = (rot, x, y, s) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + (s || 1) + ')"><path d="M0 -9v14M-6 0l6 7 6-7" fill="none" stroke="#0b6fb0" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></g>';
    const m = { down: arrow(0, 16, 16), up: arrow(180, 16, 16), left: arrow(90, 16, 16), right: arrow(-90, 16, 16),
      apartV: arrow(180, 16, 9, 0.7) + arrow(0, 16, 23, 0.7), centerV: arrow(0, 16, 8, 0.7) + arrow(180, 16, 24, 0.7),
      apartH: arrow(90, 9, 16, 0.7) + arrow(-90, 23, 16, 0.7), centerH: arrow(-90, 8, 16, 0.7) + arrow(90, 24, 16, 0.7) };
    return m[g] ? '<svg viewBox="0 0 32 32">' + m[g] + '</svg>' : '';
  };

  // ---------- save ----------
  let save = { unlocked: 1, stars: [], coins: 0, sound: true, tips: {}, boosters: {} };
  try { const s = JSON.parse(localStorage.getItem('tide.save') || 'null'); if (s) save = Object.assign(save, s); } catch (e) { /* ignore */ }
  function persist() { try { localStorage.setItem('tide.save', JSON.stringify(save)); } catch (e) { /* ignore */ } }
  // ?level=N opens that level directly (for testing and screenshots)
  const qs = new URLSearchParams(location.search);
  if (qs.get('unlock')) { save.unlocked = Math.max(save.unlocked, +qs.get('unlock')); }

  // ---------- sound (synthesized) ----------
  let actx = null;
  function ac() {
    if (!save.sound) return null;
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function tone(freq, dur, type, vol, when, slide) {
    const a = ac(); if (!a) return;
    const t = a.currentTime + (when || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || 0.15, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const SFX = {
    tap() { tone(660, 0.08, 'sine', 0.12, 0, 900); },
    match(combo) { const b = 520 * Math.pow(1.06, Math.min(combo, 12)); tone(b, 0.12, 'triangle', 0.16); tone(b * 1.5, 0.18, 'sine', 0.12, 0.06); bubble(0.05); },
    fail() { tone(220, 0.16, 'square', 0.06, 0, 160); },
    shuffle() { for (let i = 0; i < 6; i++) tone(400 + i * 90, 0.06, 'sine', 0.07, i * 0.04); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.15, i * 0.11)); },
    lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, i * 0.16)); },
    tick() { tone(1200, 0.03, 'square', 0.03); },
    freeze() { tone(1500, 0.4, 'sine', 0.09, 0, 600); tone(2000, 0.3, 'sine', 0.05, 0.05, 900); },
    coin() { tone(988, 0.08, 'square', 0.06); tone(1319, 0.14, 'square', 0.06, 0.07); },
  };
  function bubble(when) { tone(300 + Math.random() * 200, 0.12, 'sine', 0.08, when || 0, 900 + Math.random() * 300); }

  // ---------- background bubbles ----------
  (function bubbles() {
    const c = $('bubbles'), g = c.getContext('2d');
    const list = [];
    function size() { c.width = innerWidth; c.height = innerHeight; }
    size(); addEventListener('resize', size);
    for (let i = 0; i < 26; i++) list.push({ x: Math.random(), y: Math.random(), r: 2 + Math.random() * 7, v: 0.02 + Math.random() * 0.05, w: Math.random() * 6 });
    let last = now();
    (function loop() {
      const t = now(), dt = Math.min(0.05, (t - last) / 1000); last = t;
      g.clearRect(0, 0, c.width, c.height);
      for (const b of list) {
        b.y -= b.v * dt; if (b.y < -0.05) { b.y = 1.05; b.x = Math.random(); }
        const x = b.x * c.width + Math.sin(t / 900 + b.w) * 8, y = b.y * c.height;
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5;
        g.beginPath(); g.arc(x, y, b.r, 0, Math.PI * 2); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(x - b.r * 0.35, y - b.r * 0.35, b.r * 0.3, 0, Math.PI * 2); g.fill();
      }
      requestAnimationFrame(loop);
    })();
  })();

  // ---------- coins ----------
  function renderCoins() { $('coins').innerHTML = ICONS.coin + '<span>' + save.coins + '</span>'; }

  // ---------- settings ----------
  $('settings').innerHTML = ICONS.gear;
  function renderSettings() {
    window.Retention.toggle($('set-sound'), 'sound', save.sound);
    const b = $('set-noads');
    if (Ads.noAds) { b.textContent = T.noAdsDone; b.disabled = true; }
    else { b.disabled = false; b.innerHTML = T.noAds + (Ads.price ? ' · ' + Ads.price : '') + (Ads.canBuy() ? '' : '<small>' + T.inBrowser + '</small>'); }
    $('set-privacy').classList.toggle('hidden', !Ads.hasPrivacySettings());
    $('set-restore').classList.toggle('hidden', !Ads.canBuy());
  }
  $('settings').onclick = () => { renderSettings(); $('settings-modal').classList.remove('hidden'); };
  $('set-close').onclick = () => $('settings-modal').classList.add('hidden');
  $('set-sound').onclick = () => { save.sound = !save.sound; persist(); renderSettings(); SFX.tap(); };
  $('set-noads').onclick = async () => { if (!Ads.canBuy()) return; await Ads.buyRemoveAds(); renderSettings(); };
  $('set-restore').onclick = () => Ads.restore();
  $('set-privacy').onclick = () => Ads.privacySettings();
  Ads.onChange(() => { renderSettings(); if (Ads.noAds) Ads.hideBanner(); });

  // ---------- screens and map ----------
  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    document.body.dataset.screen = id;
    if (id === 'menu') { Ads.showBanner(); setTimeout(() => { if ($('menu').classList.contains('active')) window.Retention.daily(); }, 500); } else Ads.hideBanner();
  }
  function starsHtml(n) { let h = ''; for (let i = 0; i < 3; i++) h += i < n ? ICONS.star : ICONS.starOff; return h; }
  // chapter looks: water colours (top, bottom), accent, decoration creatures
  const WORLDS = [
    { top: '#8eeaf5', bot: '#2fb2e0', acc: '#ffb21e', deco: [0, 3, 9, 5] },
    { top: '#ffb3d1', bot: '#3aa7e0', acc: '#ff6f9a', deco: [14, 2, 7, 10] },
    { top: '#a9d2e3', bot: '#3d7fa8', acc: '#7d8fa3', deco: [1, 15, 4, 16] },
    { top: '#79e0b0', bot: '#1b7f78', acc: '#2e9e4f', deco: [19, 4, 8, 11] },
    { top: '#d3c6ff', bot: '#4b78d6', acc: '#9b7bff', deco: [12, 5, 6, 3] },
    { top: '#86c3d6', bot: '#245a7a', acc: '#a0612d', deco: [18, 13, 17, 1] },
    { top: '#3f86e0', bot: '#10307a', acc: '#1d5fd1', deco: [6, 11, 17, 2] },
    { top: '#3a3f9a', bot: '#120f3d', acc: '#13b5a6', deco: [5, 12, 15, 8] },
  ];
  const decoCache = {};
  function creatureImg(kind, px) {
    const key = kind + ':' + px;
    if (decoCache[key]) return decoCache[key];
    const d = Math.min(window.devicePixelRatio || 1, 2);
    const c = document.createElement('canvas'); c.width = px * d; c.height = px * d;
    const x = c.getContext('2d'); x.scale(d, d);
    Art.draw(x, kind, px / 2, px / 2, px);
    return (decoCache[key] = c.toDataURL());
  }
  function smoothPath(pts) { // Catmull-Rom through the points, as an SVG path
    let d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6) + ' ' + p2[0] + ' ' + p2[1];
    }
    return d;
  }
  function renderMenu() {
    renderCoins();
    $('intro-eyebrow').textContent = RU ? 'КОЛЛЕКЦИЯ МОРСКИХ СОКРОВИЩ' : 'A COLLECTION OF OCEAN TREASURES';
    $('intro-title').innerHTML = RU ? 'Нырнём<br>за жемчугом?' : 'A little ocean.<br>A little wonder.';
    $('intro-text').textContent = RU ? 'Находите пары. Открывайте океан.' : 'Find a pair. Discover an ocean.';
    $('intro-treasures').innerHTML = [0,12,3].map((k,i) => '<span class="treasure t' + i + '"><img alt="" src="' + creatureImg(k,120) + '"></span>').join('');
    $('journey-label').textContent = RU ? 'Ваше путешествие' : 'Your journey';
    $('journey-count').textContent = Math.min(save.unlocked,LEVELS.length) + ' / ' + LEVELS.length;
    window.Retention.starChest((save.stars || []).reduce((a, b) => a + (b || 0), 0), $('coins').parentNode, $('coins'));
    const inner = $('map-inner');
    inner.innerHTML = '';
    const chapters = Math.ceil(LEVELS.length / CH_SIZE);
    const W = Math.max(240, $('map').clientWidth || 358);
    const STEP = 84, TOPPAD = 96, H = TOPPAD + CH_SIZE * STEP + 20;
    let currentEl = null;
    for (let ch = 0; ch < chapters; ch++) {
      const wd = WORLDS[ch];
      const sec = document.createElement('div');
      sec.className = 'world' + (ch === chapters - 1 ? ' glow' : '');
      sec.style.height = H + 'px';
      sec.style.setProperty('--world-accent', wd.acc);
      const first = ch * CH_SIZE + 1;
      let got = 0;
      for (let i = 0; i < CH_SIZE; i++) got += save.stars[ch * CH_SIZE + i] || 0;
      // node positions along a winding path
      const pts = [];
      for (let i = 0; i < CH_SIZE; i++) pts.push([Math.round(W / 2 + Math.sin(i * 0.85 + ch) * W * 0.3), TOPPAD + i * STEP]);
      let html = '<div class="world-sand"></div>';
      html += '<svg class="world-path" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
        '<path d="' + smoothPath(pts) + '" fill="none" stroke="rgba(5,32,38,.45)" stroke-width="14" stroke-linecap="round"/>' +
        '<path d="' + smoothPath(pts) + '" fill="none" stroke="rgba(235,211,164,.65)" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 16"/></svg>';
      // decorations: seaweed on the edges and creatures in the space away from the path
      for (let k = 0; k < 5; k++) {
        const y = 120 + k * (H - 220) / 4, left = k % 2 === 0;
        html += '<i class="weed ' + (left ? 'l' : 'r') + '" style="top:' + y + 'px;animation-delay:' + (-k * 0.7) + 's"></i>';
      }
      for (let k = 0; k < 4; k++) {
        const i = 2 + k * 5, p = pts[i];
        const left = p[0] > W / 2;
        const x = left ? W * 0.06 : W * 0.94 - 64;
        html += '<img class="deco" alt="" src="' + creatureImg(wd.deco[k], 64) + '" style="left:' + x + 'px;top:' + (p[1] - 30) + 'px;animation-delay:' + (-k * 1.3) + 's">';
      }
      html += '<div class="chapter-sign" style="--acc:' + wd.acc + '"><span class="wnum">' + (RU ? 'Мир ' : 'World ') + (ch + 1) + '</span>' + T.chapters[ch] +
        '<small>' + ICONS.star + got + '/' + CH_SIZE * 3 + '</small></div>';
      sec.innerHTML = html;
      for (let i = 0; i < CH_SIZE; i++) {
        const idx = ch * CH_SIZE + i, n = idx + 1;
        const b = document.createElement('button');
        b.className = 'node';
        b.style.left = pts[i][0] + 'px'; b.style.top = pts[i][1] + 'px';
        const stn = save.stars[idx] || 0;
        if (n > save.unlocked) { b.classList.add('locked'); b.innerHTML = '<span>' + n + '</span>'; }
        else {
          b.innerHTML = '<span>' + n + '</span>';
          if (n === save.unlocked) {
            b.classList.add('current'); currentEl = b;
            b.insertAdjacentHTML('beforeend', '<img class="marker" alt="" src="' + creatureImg(0, 56) + '">');
          } else b.classList.add('done');
          if (stn) b.insertAdjacentHTML('beforeend', '<span class="nstars">' + starsHtml(stn) + '</span>');
          b.onclick = () => { SFX.tap(); startLevel(idx); };
        }
        if (LEVELS[idx].hard) { b.classList.add('hard'); }
        sec.appendChild(b);
      }
      if (first > save.unlocked) {
        sec.insertAdjacentHTML('beforeend', '<div class="world-lock"><div>' + ICONS.lock + '<span>' + (RU ? 'Пройдите уровень ' : 'Clear level ') + (first - 1) + '</span></div></div>');
      }
      inner.appendChild(sec);
    }
    $('play').innerHTML = '<span class="shine"></span>' + T.play + ' · ' + T.level + ' ' + Math.min(save.unlocked, LEVELS.length);
    requestAnimationFrame(() => { if (currentEl) currentEl.scrollIntoView({ block: 'center' }); });
  }
  $('play').onclick = () => { SFX.tap(); startLevel(Math.min(save.unlocked, LEVELS.length) - 1); };

  // ---------- game state ----------
  let st = null; // current level state
  const canvas = $('board'), g = canvas.getContext('2d');
  let DPR = 1, TW = 40, TH = 46, OX = 0, OY = 0;
  let sprites = {}; // kind -> canvas

  function startLevel(idx) {
    const lv = LEVELS[idx];
    const spec = L.specOf(lv);
    const board = L.buildLevel(spec);
    st = {
      idx, lv, board, total: L.tilesLeft(board) / 2,
      time: lv.time, timeLeft: lv.time, frozenUntil: 0, sel: -1, hint: null, lastMatch: 0, combo: 0,
      paths: [], vanish: [], slides: {}, opened: {}, over: false, busy: false, continues: 0,
      rand: L.rng(lv.seed * 7 + 3), lastTick: now(), lastAct: now(), started: false,
    };
    $('lvl-num').textContent = idx + 1;
    $('game-caption').textContent = (RU ? 'МИР ' : 'WORLD ') + (Math.floor(idx / CH_SIZE) + 1) + ' · ' + T.chapters[Math.floor(idx / CH_SIZE)];
    setWorld(Math.floor(idx / CH_SIZE));
    st.intro = now();
    const gb = $('gravity');
    gb.className = 'gravity-badge' + (lv.g === 'none' ? ' none' : '');
    gb.innerHTML = GRAV_ICON(lv.g);
    show('game');
    renderHud();
    renderBoosters();
    resize(); // Measure after the HUD and booster row have their final height.
    hideModal();
    const tip = tipFor(idx + 1);
    if (tip) showTip(tip); else st.started = true;
  }
  function setWorld(ch) {
    const w = ch === null ? null : WORLDS[ch];
    const bs = document.body.style;
    if (!w) { bs.removeProperty('--sea-top'); bs.removeProperty('--sea-bot'); bs.removeProperty('--acc'); return; }
    bs.setProperty('--sea-top', w.top); bs.setProperty('--sea-bot', w.bot); bs.setProperty('--acc', w.acc);
  }
  function tipFor(n) {
    const lv = LEVELS[n - 1];
    const ifNew = (k) => (save.tips[k] ? null : k);
    if (n === 1) return ifNew('rules');
    if (lv.time && !save.tips.timer) return 'timer';
    if (lv.g === 'down' && !save.tips.down) return 'down';
    if (lv.rk && !save.tips.rock) return 'rock';
    if (['up', 'left', 'right'].includes(lv.g) && !save.tips.side) return 'side';
    if (lv.sl && !save.tips.shell) return 'shell';
    if (/apart|center/.test(lv.g) && !save.tips.split) return 'split';
    if (lv.pf && !save.tips.puffer) return 'puffer';
    if (lv.td && !save.tips.tide) return 'tide';
    const b = BOOSTERS.find((x) => x.unlock <= n && !save.tips['b_' + x.id]);
    if (b) return 'b_' + b.id;
    return null;
  }

  function renderHud() {
    $('pairs-left').textContent = L.tilesLeft(st.board) / 2;
    const tm = $('timer');
    if (!st.time) {
      tm.className = 'timer none';
      $('timer-fill').style.width = '100%';
      $('timer-text').textContent = T.noTimer;
      return;
    }
    const f = Math.max(0, st.timeLeft / st.time);
    $('timer-fill').style.width = (f * 100).toFixed(1) + '%';
    const s = Math.ceil(st.timeLeft);
    $('timer-text').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    tm.className = 'timer' + (now() < st.frozenUntil ? ' frozen' : f < 0.2 ? ' low' : f < 0.45 ? ' mid' : '');
  }

  // ---------- layout and sprites ----------
  function resize() {
    if (!st) return;
    const wrap = $('board-wrap');
    const R = st.board.rows, C = st.board.cols;
    const ws = getComputedStyle(wrap), fs = getComputedStyle($('board-frame'));
    const n = value => parseFloat(value) || 0;
    const W = wrap.clientWidth - n(ws.paddingLeft) - n(ws.paddingRight) - n(fs.paddingLeft) - n(fs.paddingRight) - n(fs.borderLeftWidth) - n(fs.borderRightWidth);
    const H = wrap.clientHeight - n(ws.paddingTop) - n(ws.paddingBottom) - n(fs.paddingTop) - n(fs.paddingBottom) - n(fs.borderTopWidth) - n(fs.borderBottomWidth);
    const ratio = 1.14;
    TW = Math.floor(Math.min(W / (C + 0.9), H / ((R + 0.9) * ratio), 78));
    TH = Math.floor(TW * ratio);
    const cw = Math.round(TW * (C + 0.9)), chh = Math.round(TH * (R + 0.9));
    DPR = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = cw * DPR; canvas.height = chh * DPR;
    canvas.style.width = cw + 'px'; canvas.style.height = chh + 'px';
    OX = (cw - C * TW) / 2; OY = (chh - R * TH) / 2;
    buildSprites();
    buildTray(cw, chh);
    resizeFx();
  }
  addEventListener('resize', resize);

  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w * DPR); c.height = Math.ceil(h * DPR); const x = c.getContext('2d'); x.scale(DPR, DPR); return [c, x]; }
  function tileBase(x, w, h, top, side) {
    const pad = Math.max(1.5, w * 0.065), depth = h * 0.075, r = w * 0.16;
    x.fillStyle = 'rgba(0,30,60,.25)'; rr(x, pad, pad + depth * 0.6, w - pad * 2, h - pad * 2, r); x.fill();
    x.fillStyle = side; rr(x, pad, pad + depth * 0.3, w - pad * 2, h - pad * 2 - depth * 0.3, r); x.fill();
    const gr = x.createLinearGradient(0, pad, 0, h - depth);
    gr.addColorStop(0, '#fffdf5'); gr.addColorStop(.5, '#f8f0df'); gr.addColorStop(1, top);
    x.fillStyle = gr; rr(x, pad, pad, w - pad * 2, h - pad * 2 - depth, r); x.fill();
    x.strokeStyle = 'rgba(192,162,109,.5)'; x.lineWidth = Math.max(.7, w * 0.015);
    rr(x, pad + 1.5, pad + 1.5, w - pad * 2 - 3, h - pad * 2 - depth - 3, r * 0.85); x.stroke();
    // soft gloss on the top half
    const gl = x.createLinearGradient(0, pad, 0, h * 0.45);
    gl.addColorStop(0, 'rgba(255,255,255,.75)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gl; rr(x, pad + w * 0.08, pad + 2, w - pad * 2 - w * 0.16, h * 0.3, r * 0.7); x.fill();
    return { cx: w / 2, cy: (h - depth) / 2 + pad * 0.3, s: Math.min(w - pad * 2, h - depth - pad * 2) * 0.98 };
  }
  let tray = null;
  function buildTray(cw, chh) {
    const [c, x] = mk(cw, chh);
    const b = st.board, R = b.rows, C = b.cols;
    const mask = L.maskFor({ rows: R, cols: C, shape: st.lv.sh });
    // sockets for every cell of the board shape, like a tray the tiles sit in
    for (let i = 0; i < R * C; i++) {
      if (!mask[i]) continue;
      const r = Math.floor(i / C), cc = i % C;
      const px = OX + cc * TW, py = OY + r * TH;
      x.fillStyle = 'rgba(1,27,30,.35)'; rr(x, px + TW * 0.06, py + TH * 0.06, TW * 0.88, TH * 0.84, TW * 0.2); x.fill();
      x.strokeStyle = 'rgba(227,206,162,.12)'; x.lineWidth = 1.5; rr(x, px + TW * 0.06, py + TH * 0.06 + 1, TW * 0.88, TH * 0.84, TW * 0.2); x.stroke();
    }
    tray = c;
  }
  function buildSprites() {
    sprites = {};
    for (let k = 0; k < Art.KINDS.length; k++) {
      const [c, x] = mk(TW, TH);
      const m = tileBase(x, TW, TH, '#e8ddc5', '#a59b83');
      Art.draw(x, k, m.cx, m.cy, m.s);
      sprites[k] = c;
    }
    // shell cover: a closed clam on a sand-coloured tile
    {
      const [c, x] = mk(TW, TH);
      const m = tileBase(x, TW, TH, '#e6c48c', '#b88a4e');
      const s = m.s;
      x.save(); x.translate(m.cx, m.cy);
      const gr = x.createLinearGradient(0, -s * 0.3, 0, s * 0.3);
      gr.addColorStop(0, '#7d8fa3'); gr.addColorStop(1, '#3b4a5c');
      x.fillStyle = gr;
      x.beginPath(); x.ellipse(0, 0, s * 0.38, s * 0.27, 0, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#1f2a36'; x.lineWidth = s * 0.03; x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = s * 0.025;
      for (let i = 1; i <= 2; i++) { x.beginPath(); x.ellipse(0, -s * 0.02, s * 0.38 - i * s * 0.1, s * 0.27 - i * s * 0.08, 0, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
      x.strokeStyle = '#e3edf5'; x.lineWidth = s * 0.035; x.lineJoin = 'round';
      x.beginPath();
      for (let i = 0; i <= 8; i++) { const px = -s * 0.36 + i * s * 0.09, py = s * 0.06 + (i % 2 ? -s * 0.04 : s * 0.02); if (i) x.lineTo(px, py); else x.moveTo(px, py); }
      x.stroke();
      x.fillStyle = '#fff';
      x.beginPath(); x.moveTo(s * 0.22, -s * 0.36); x.lineTo(s * 0.25, -s * 0.28); x.lineTo(s * 0.33, -s * 0.25); x.lineTo(s * 0.25, -s * 0.22); x.lineTo(s * 0.22, -s * 0.14); x.lineTo(s * 0.19, -s * 0.22); x.lineTo(s * 0.11, -s * 0.25); x.lineTo(s * 0.19, -s * 0.28); x.closePath(); x.fill();
      x.restore();
      sprites.shell = c;
    }
    // rock
    {
      const [c, x] = mk(TW, TH);
      const w = TW, h = TH;
      x.save(); x.translate(w / 2, h / 2);
      const gr = x.createRadialGradient(-w * 0.12, -h * 0.15, w * 0.05, 0, 0, w * 0.5);
      gr.addColorStop(0, '#b8c4cf'); gr.addColorStop(0.7, '#7f8f9e'); gr.addColorStop(1, '#5a6875');
      x.fillStyle = gr;
      x.beginPath();
      const pts = [[-0.42, 0.1], [-0.36, -0.22], [-0.12, -0.38], [0.2, -0.34], [0.42, -0.1], [0.4, 0.22], [0.16, 0.38], [-0.24, 0.36]];
      pts.forEach(([a, b], i) => { if (i) x.lineTo(a * w, b * h); else x.moveTo(a * w, b * h); });
      x.closePath(); x.fill();
      x.strokeStyle = 'rgba(30,40,55,.4)'; x.lineWidth = w * 0.03; x.stroke();
      x.fillStyle = 'rgba(80,170,90,.75)';
      x.beginPath(); x.ellipse(-w * 0.15, -h * 0.26, w * 0.12, h * 0.05, -0.3, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.ellipse(w * 0.16, h * 0.22, w * 0.08, h * 0.04, 0.4, 0, Math.PI * 2); x.fill();
      x.restore();
      sprites.rock = c;
    }
  }

  function cellXY(r, c) { // centre of a cell, outer lane pulled in so lines stay visible
    let x = OX + c * TW + TW / 2, y = OY + r * TH + TH / 2;
    const C = st.board.cols, R = st.board.rows;
    if (c < 0) x = OX - TW * 0.22; if (c >= C) x = OX + C * TW + TW * 0.22;
    if (r < 0) y = OY - TH * 0.2; if (r >= R) y = OY + R * TH + TH * 0.2;
    return [x, y];
  }

  // ---------- drawing ----------
  function frame() {
    requestAnimationFrame(frame);
    if (!st || !$('game').classList.contains('active')) { drawFx(); return; }
    const t = now();
    tickTimer(t);
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    const b = st.board, C = b.cols;
    if (tray) g.drawImage(tray, 0, 0, canvas.width / DPR, canvas.height / DPR);
    const introK = st.intro ? t - st.intro : 1e9;
    const order = [];
    for (let i = 0; i < b.cells.length; i++) if (b.cells[i] !== L.EMPTY) order.push(i);
    for (const i of order) {
      const r = Math.floor(i / C), c = i % C;
      let x = OX + c * TW, y = OY + r * TH;
      const sl = st.slides[i];
      if (sl) {
        const k = Math.min(1, (t - sl.t0) / sl.dur);
        const e = 1 - Math.pow(1 - k, 3);
        x = sl.fx + (x - sl.fx) * e; y = sl.fy + (y - sl.fy) * e;
        if (k >= 1) delete st.slides[i];
      }
      const v = b.cells[i];
      let lift = 0, scale = 1;
      const delay = (r + c) * 32;
      if (introK < delay + 420) {
        const k = Math.max(0, (introK - delay) / 420);
        if (k <= 0) continue;
        const e = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); // ease out back
        scale = Math.max(0.01, e); lift = -(1 - k) * TH * 0.5;
      }
      if (v === L.ROCK) { g.drawImage(sprites.rock, x + (TW - TW * scale) / 2, y + (TH - TH * scale) / 2 + lift, TW * scale, TH * scale); continue; }
      if (i === st.sel) { lift = -TH * 0.08 - Math.abs(Math.sin(t / 180)) * TH * 0.04; scale = 1.08; }
      const op = st.opened[i];
      let spr = b.cover[i] ? sprites.shell : sprites[v];
      if (op) {
        const k = (t - op) / 350;
        if (k >= 1) delete st.opened[i];
        else { scale *= 1 + Math.sin(k * Math.PI) * 0.15; if (k < 0.5) spr = sprites.shell; }
      }
      const w = TW * scale, h = TH * scale;
      g.drawImage(spr, x + (TW - w) / 2, y + (TH - h) / 2 + lift, w, h);
      if (b.fuse[i] > 0 && !b.cover[i]) drawPuffer(g, x + (TW - w) / 2, y + (TH - h) / 2 + lift, w, h, b.fuse[i], t);
      if (i === st.sel) {
        g.strokeStyle = '#ffd34a'; g.lineWidth = 3;
        rr(g, x + (TW - w) / 2 + 2, y + (TH - h) / 2 + lift + 2, w - 4, h - TH * 0.09 - 4, TW * 0.18); g.stroke();
      }
      if (st.hint && (st.hint[0] === i || st.hint[1] === i)) {
        const a = 0.45 + 0.35 * Math.sin(t / 160);
        g.fillStyle = 'rgba(60,240,210,' + a * 0.35 + ')';
        rr(g, x + 2, y + 2, TW - 4, TH - TH * 0.09 - 4, TW * 0.18); g.fill();
        g.strokeStyle = 'rgba(20,220,190,' + (a + 0.2) + ')'; g.lineWidth = Math.max(3, TW * 0.09);
        rr(g, x + 2, y + 2, TW - 4, TH - TH * 0.09 - 4, TW * 0.18); g.stroke();
      }
    }
    // vanishing tiles
    st.vanish = st.vanish.filter((v) => {
      const k = (t - v.t0) / 380;
      if (k >= 1) return false;
      const up = k < 0.35 ? k / 0.35 : 1, fall = k < 0.35 ? 0 : (k - 0.35) / 0.65;
      const s = (1 + up * 0.18) * (1 - fall * 0.8);
      const x = v.x + (v.tx - v.x) * fall * fall, y = v.y + (v.ty - v.y) * fall * fall - up * TH * 0.12;
      g.save();
      g.globalAlpha = 1 - fall * 0.6;
      g.translate(x + TW / 2, y + TH / 2); g.rotate(fall * (v.dir || 1) * 0.6);
      g.drawImage(sprites[v.kind], -TW * s / 2, -TH * s / 2, TW * s, TH * s);
      g.restore();
      return true;
    });
    // connection lines
    st.paths = st.paths.filter((p) => {
      const k = (t - p.t0) / 420;
      if (k >= 1) return false;
      g.save();
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      const pts = p.pts.map(([r, c]) => cellXY(r, c));
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = TW * 0.22;
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      g.strokeStyle = p.color; g.lineWidth = TW * 0.1;
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      g.fillStyle = '#fff';
      for (const [x, y] of pts) { g.beginPath(); g.arc(x, y, TW * 0.08, 0, Math.PI * 2); g.fill(); }
      g.restore();
      return true;
    });
    // hint after a long pause
    if (!st.over && st.started && !st.hint && t - st.lastAct > 9000) { st.hint = L.findPair(st.board); st.autoHint = true; }
    drawFx();
  }

  function tickTimer(t) {
    const dt = Math.min(0.25, (t - st.lastTick) / 1000);
    st.lastTick = t;
    if (!st.time || st.over || !st.started || document.hidden || !$('modal').classList.contains('hidden') || !$('tip').classList.contains('hidden') || !$('shop').classList.contains('hidden') || !$('settings-modal').classList.contains('hidden') || window.Retention.isOpen()) return;
    if (t < st.frozenUntil) { renderHud(); return; }
    const before = Math.ceil(st.timeLeft);
    st.timeLeft -= dt;
    const after = Math.ceil(st.timeLeft);
    if (after !== before) { renderHud(); if (after <= 10 && after > 0) SFX.tick(); }
    if (st.timeLeft <= 0) { st.timeLeft = 0; renderHud(); timeUp(); }
  }

  // ---------- effects layer (particles, floating text) ----------
  const fx = $('fx'), fg = fx.getContext('2d');
  let fxItems = [];
  function resizeFx() { const r = $('app').getBoundingClientRect(); fx.width = r.width * DPR; fx.height = r.height * DPR; }
  function burst(x, y, color, n) {
    for (let i = 0; i < (n || 14); i++) {
      const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 220;
      fxItems.push({ type: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 2 + Math.random() * 4, color: Math.random() < 0.3 ? '#fff' : color, t0: now(), life: 500 + Math.random() * 400 });
    }
    for (let i = 0; i < 4; i++) fxItems.push({ type: 'b', x: x + (Math.random() - 0.5) * 30, y, vy: -60 - Math.random() * 60, r: 3 + Math.random() * 5, t0: now(), life: 900 });
  }
  function floatText(x, y, text, color) { const wApp = $('app').clientWidth; x = Math.max(90, Math.min(wApp - 90, x)); fxItems.push({ type: 't', x, y, text, color, t0: now(), life: 900 }); }
  function drawFx() {
    const t = now();
    fg.setTransform(DPR, 0, 0, DPR, 0, 0);
    fg.clearRect(0, 0, fx.width, fx.height);
    fxItems = fxItems.filter((p) => {
      const k = (t - p.t0) / p.life;
      if (k >= 1) return false;
      if (k < 0) return true;
      const s = (t - p.t0) / 1000;
      if (p.type === 'p') {
        fg.globalAlpha = 1 - k; fg.fillStyle = p.color;
        fg.beginPath(); fg.arc(p.x + p.vx * s, p.y + p.vy * s + 300 * s * s, p.r * (1 - k * 0.5), 0, Math.PI * 2); fg.fill();
      } else if (p.type === 'b') {
        fg.globalAlpha = 1 - k; fg.strokeStyle = '#fff'; fg.lineWidth = 1.5;
        fg.beginPath(); fg.arc(p.x + Math.sin(s * 8) * 4, p.y + p.vy * s, p.r, 0, Math.PI * 2); fg.stroke();
      } else if (p.type === 'ring') {
        fg.globalAlpha = 1 - k; fg.strokeStyle = p.color; fg.lineWidth = 6 * (1 - k) + 1;
        fg.beginPath(); fg.arc(p.x, p.y, 10 + k * 55, 0, Math.PI * 2); fg.stroke();
        fg.strokeStyle = '#fff'; fg.lineWidth = 2 * (1 - k);
        fg.beginPath(); fg.arc(p.x, p.y, 6 + k * 40, 0, Math.PI * 2); fg.stroke();
      } else if (p.type === 'star') {
        const x = p.x + Math.cos(p.a) * p.v * s, y = p.y + Math.sin(p.a) * p.v * s, r = 7 * (1 - k * 0.6);
        fg.globalAlpha = 1 - k * k; fg.fillStyle = '#fff6b0';
        fg.beginPath(); fg.moveTo(x, y - r); fg.quadraticCurveTo(x, y, x + r, y); fg.quadraticCurveTo(x, y, x, y + r); fg.quadraticCurveTo(x, y, x - r, y); fg.quadraticCurveTo(x, y, x, y - r); fg.fill();
      } else if (p.type === 'confetti') {
        const x = p.x + p.vx * s, y = p.y + p.vy * s + 220 * s * s;
        fg.globalAlpha = k < 0.8 ? 1 : (1 - k) / 0.2;
        fg.save(); fg.translate(x, y); fg.rotate(p.rot + s * p.spin); fg.scale(1, Math.cos(s * p.flip));
        fg.fillStyle = p.color; fg.fillRect(-5, -3, 10, 6); fg.restore();
      } else if (p.type === 't') {
        fg.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
        fg.font = '900 22px Nunito, sans-serif'; fg.textAlign = 'center';
        fg.lineWidth = 5; fg.strokeStyle = '#0b4d84'; fg.fillStyle = p.color || '#fff';
        const y = p.y - k * 50;
        fg.strokeText(p.text, p.x, y); fg.fillText(p.text, p.x, y);
      }
      fg.globalAlpha = 1;
      return true;
    });
  }
  function boardToApp(x, y) {
    const a = $('app').getBoundingClientRect(), c = canvas.getBoundingClientRect();
    return [c.left - a.left + x, c.top - a.top + y];
  }
  let toastTimer = 0;
  function toast(str, small) {
    const el = $('toast');
    el.textContent = str; el.className = 'toast' + (small ? ' small' : '');
    void el.offsetWidth; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1200);
  }
  function shake() { const f = $('board-frame'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }

  // ---------- input ----------
  function cellAt(ev) {
    const rect = canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left - OX, y = ev.clientY - rect.top - OY;
    const c = Math.floor(x / TW), r = Math.floor(y / TH);
    if (r < 0 || c < 0 || r >= st.board.rows || c >= st.board.cols) return -1;
    return r * st.board.cols + c;
  }
  canvas.addEventListener('pointerdown', (ev) => {
    if (!st || st.over || st.busy || !st.started) return;
    ev.preventDefault();
    const i = cellAt(ev);
    if (i < 0) return;
    st.lastAct = now();
    const b = st.board;
    if (!L.selectable(b, i)) { if (b.cover[i]) { SFX.fail(); shake(); } return; }
    if (st.sel === -1 || st.sel === i) { st.sel = st.sel === i ? -1 : i; SFX.tap(); return; }
    if (b.cells[st.sel] !== b.cells[i]) { st.sel = i; SFX.tap(); return; }
    const path = L.findPath(b, st.sel, i);
    if (!path) { SFX.fail(); toast(T.noPath, true); st.sel = i; return; }
    doMatch(st.sel, i, path);
  });

  function doMatch(a, b2, path) {
    const b = st.board, C = b.cols, t = now();
    const kind = b.cells[a];
    if (st.autoHint || (st.hint && (st.hint.includes(a) || st.hint.includes(b2)))) st.hint = null;
    st.autoHint = false;
    st.sel = -1;
    st.paths.push({ pts: path, t0: t, color: Art.KINDS[kind].color });
    const mx = (OX + (a % C) * TW + OX + (b2 % C) * TW) / 2, my = (OY + Math.floor(a / C) * TH + OY + Math.floor(b2 / C) * TH) / 2;
    [a, b2].forEach((i, n) => {
      const x = OX + (i % C) * TW, y = OY + Math.floor(i / C) * TH;
      st.vanish.push({ kind, x, y, tx: mx, ty: my, t0: t, dir: n ? 1 : -1 });
    });
    setTimeout(() => {
      const [ax, ay] = boardToApp(mx + TW / 2, my + TH / 2);
      burst(ax, ay, Art.KINDS[kind].color, 18);
      fxItems.push({ type: 'ring', x: ax, y: ay, color: Art.KINDS[kind].color, t0: now(), life: 450 });
      for (let k = 0; k < 5; k++) fxItems.push({ type: 'star', x: ax, y: ay, a: Math.random() * Math.PI * 2, v: 60 + Math.random() * 90, t0: now(), life: 650 });
    }, 300);
    // combo
    if (t - st.lastMatch < 3500) st.combo++; else st.combo = 1;
    st.lastMatch = t;
    SFX.match(st.combo);
    if (st.combo >= 3) {
      const [ax, ay] = boardToApp(OX + (b2 % C) * TW + TW / 2, OY + Math.floor(b2 / C) * TH);
      floatText(ax, ay, T.combo + ' x' + st.combo + (st.time ? ' · +1' + (RU ? ' с' : 's') : ''), '#ffe46b');
      if (st.time) st.timeLeft = Math.min(st.time, st.timeLeft + 1);
    }
    // remember where tiles were drawn before gravity moves them
    const res = L.removePair(b, a, b2);
    for (const j of res.opened) st.opened[j] = t;
    if (res.turned) {
      const gb = $('gravity'); gb.className = 'gravity-badge turned'; gb.innerHTML = GRAV_ICON(b.gravity);
      toast(T.tideTurned, true);
    }
    if (res.popped >= 0) st.popAt = res.popped;
    if (res.moves.length) {
      st.busy = true;
      for (const [from, to] of res.moves) {
        const prev = st.slides[from];
        st.slides[to] = { fx: prev ? prev.fx : OX + (from % C) * TW, fy: prev ? prev.fy : OY + Math.floor(from / C) * TH, t0: t + 120, dur: 220 };
        delete st.slides[from];
      }
      setTimeout(() => { if (st) st.busy = false; afterMatch(); }, 200);
    } else afterMatch();
    renderHud();
  }

  function afterMatch() {
    if (!st || st.over) return;
    if (L.tilesLeft(st.board) === 0) { win(); return; }
    if (st.popAt != null) { puffPop(); return; }
    if (st.hint && (!L.selectable(st.board, st.hint[0]) || !L.canMatch(st.board, st.hint[0], st.hint[1]))) st.hint = null;
    if (!L.findPair(st.board)) {
      toast(T.noMoves, true);
      st.busy = true;
      setTimeout(() => { if (!st) return; doShuffle(); st.busy = false; }, 700);
    }
  }

  function doShuffle() {
    const b = st.board, C = b.cols, t = now();
    L.shuffleBoard(b, st.rand);
    // little hop animation for every tile
    for (let i = 0; i < b.cells.length; i++) if (b.cells[i] >= 0) st.slides[i] = { fx: OX + (i % C) * TW, fy: OY + Math.floor(i / C) * TH - TH * 0.3, t0: t + Math.random() * 120, dur: 300 };
    st.sel = -1; st.hint = null;
    SFX.shuffle();
  }

  // Puffer overlay: spikes round the tile and a countdown badge.
  function drawPuffer(g, x, y, w, h, n, t) {
    const urgent = n <= 2;
    const cx = x + w / 2, cy = y + h * 0.46, pulse = urgent ? 1 + 0.06 * Math.sin(t / 90) : 1;
    g.save();
    g.strokeStyle = urgent ? '#ff4d5e' : '#ff9f1c'; g.lineWidth = Math.max(2, w * 0.05); g.lineCap = 'round';
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6, r0 = w * 0.47 * pulse, r1 = w * 0.56 * pulse;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * (h / w)); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * (h / w)); g.stroke();
    }
    const br = Math.max(8, w * 0.24), bx = x + w - br * 0.6, by = y + br * 0.6;
    g.beginPath(); g.arc(bx, by, br * pulse, 0, Math.PI * 2);
    g.fillStyle = urgent ? '#ff3b4e' : '#ff9f1c'; g.fill();
    g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff'; g.font = '900 ' + Math.round(br * 1.25) + 'px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(n), bx, by + 1);
    g.restore();
  }

  // ---------- end of level ----------
  function starsFor() {
    if (!st.time) return 3;
    const f = st.timeLeft / st.time;
    return f >= 0.45 ? 3 : f >= 0.2 ? 2 : 1;
  }
  function win() {
    st.over = true;
    const stars = starsFor();
    const n = st.idx + 1;
    const prev = save.stars[st.idx] || 0;
    save.stars[st.idx] = Math.max(prev, stars);
    if (n >= save.unlocked && n < LEVELS.length) save.unlocked = n + 1;
    else if (n === LEVELS.length) save.unlocked = Math.max(save.unlocked, n);
    const coins = Math.max(0, stars - prev) * 10; // replays pay only for new stars
    save.coins += coins;
    persist();
    window.Retention.win();
    SFX.win();
    toast(T.great[Math.floor(Math.random() * T.great.length)]);
    const r = $('app').getBoundingClientRect();
    const cols = ['#ffd34a', '#5ef0d9', '#ff7eb6', '#9b5de5', '#ff8a2b', '#3a86ff'];
    for (let i = 0; i < 90; i++) fxItems.push({ type: 'confetti', x: r.width * Math.random(), y: -20 - Math.random() * 120, vx: (Math.random() - 0.5) * 80, vy: 60 + Math.random() * 120, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 10, flip: 4 + Math.random() * 6, color: cols[i % cols.length], t0: now() + Math.random() * 300, life: 2600 });
    for (let i = 0; i < 5; i++) setTimeout(() => burst(r.width * (0.2 + Math.random() * 0.6), r.height * (0.3 + Math.random() * 0.3), ['#ffd34a', '#5ef0d9', '#ff7eb6', '#9b5de5'][i % 4], 22), i * 140);
    const s = st; // the player may leave for the map before the window opens
    setTimeout(() => { if (st === s) showModal(true, stars, coins); }, 900);
  }
  function puffPop() {
    if (st.over) return;
    const i = st.popAt, C = st.board.cols;
    const [ax, ay] = boardToApp(OX + (i % C) * TW + TW / 2, OY + Math.floor(i / C) * TH + TH / 2);
    burst(ax, ay, '#ff9f1c', 30); shake();
    st.over = true; st.lostBy = 'puff';
    SFX.lose();
    const s = st;
    setTimeout(() => { if (st === s) showModal(false, 0, 0); }, 600);
  }
  function timeUp() {
    if (st.over) return;
    st.over = true;
    SFX.lose();
    showModal(false, 0, 0);
  }

  // ---------- modal ----------
  function showModal(won, stars, coins) {
    const card = $('modal').querySelector('.card');
    card.className = 'card ' + (won ? 'won' : 'lost');
    const puff = !won && st.lostBy === 'puff';
    $('modal-title').textContent = won ? T.won : puff ? T.popped : T.lost;
    const sEl = $('modal-stars');
    sEl.innerHTML = '';
    if (won) {
      for (let i = 0; i < 3; i++) {
        sEl.insertAdjacentHTML('beforeend', i < stars ? ICONS.star : ICONS.starOff);
        const svg = sEl.lastElementChild;
        if (i < stars) setTimeout(() => { svg.classList.add('in'); SFX.coin(); }, 250 + i * 260); else svg.classList.add('off');
      }
      $('modal-text').innerHTML = T.earned + '<span class="coin-gain">' + ICONS.coin + '<b id="gain">+' + coins + '</b></span>';
    } else {
      sEl.style.minHeight = '0';
      $('modal-text').innerHTML = T.lostText + '<b>' + L.tilesLeft(st.board) / 2 + '</b>';
    }
    if (won) sEl.style.minHeight = '';
    const extra = $('modal-extra');
    extra.classList.remove('hidden');
    extra.disabled = false;
    if (won && !coins) extra.classList.add('hidden');
    else if (won) {
      extra.innerHTML = ICONS.video + T.doubleCoins;
      extra.onclick = async () => {
        extra.disabled = true;
        const ok = await Ads.showRewarded();
        if (ok) { save.coins += coins; persist(); $('gain').textContent = '+' + coins * 2; SFX.coin(); extra.classList.add('hidden'); }
        else extra.disabled = false;
      };
    } else if (st.continues < 2) {
      extra.innerHTML = ICONS.video + (puff ? T.calmPuffers : T.addTime);
      extra.onclick = async () => {
        extra.disabled = true;
        const ok = await Ads.showRewarded();
        if (ok && puff) {
          const fb = st.board.fuse;
          for (let k = 0; k < fb.length; k++) if (fb[k] > 0) fb[k] += 5;
          st.popAt = null; st.lostBy = null;
          st.continues++; st.over = false; st.lastTick = now(); hideModal(); renderHud();
          if (!L.findPair(st.board)) afterMatch();
        } else if (ok) { st.continues++; st.timeLeft = Math.min(st.time, 30); st.over = false; st.lastTick = now(); hideModal(); renderHud(); }
        else extra.disabled = false;
      };
    } else extra.classList.add('hidden');
    const main = $('modal-main');
    const last = st.idx + 1 >= LEVELS.length;
    main.textContent = won ? (last ? T.map : T.next) : T.retry;
    main.onclick = async () => {
      SFX.tap();
      await Ads.levelFinished(st.idx + 1);
      if (won && !last) startLevel(st.idx + 1); else if (won) toMenu(); else startLevel(st.idx);
    };
    $('modal-map').onclick = async () => { SFX.tap(); await Ads.levelFinished(st.idx + 1); toMenu(); };
    $('modal').classList.remove('hidden');
  }
  function hideModal() { $('modal').classList.add('hidden'); }
  function toMenu() { hideModal(); st = null; setWorld(null); show('menu'); renderMenu(); }
  function requestLeave() {
    if (window.Retention.isOpen()) return;
    const leave = () => { SFX.tap(); toMenu(); };
    if (!st || st.over || L.tilesLeft(st.board) / 2 === st.total) leave();
    else window.Retention.confirm({ onYes: leave, onNo: () => { if (st) st.lastTick = now(); } });
  }
  $('back').onclick = requestLeave;

  // ---------- tips ----------
  function tipPicture(key) {
    const box = $('tip-pic');
    box.innerHTML = '';
    if (key.startsWith('b_')) {
      box.innerHTML = '<div class="tip-booster">' + ICONS[key.slice(2)] + '<b>+3</b></div>';
      return;
    }
    const w = 240, h = 120;
    const c = document.createElement('canvas');
    const d = Math.min(window.devicePixelRatio || 1, 3);
    c.width = w * d; c.height = h * d; c.style.width = w + 'px'; c.style.height = h + 'px';
    const x = c.getContext('2d'); x.scale(d, d);
    const tw = 44, th = 50;
    const tile = (kind, cx, cy, cover) => {
      const [sc, sx] = (() => { const cc = document.createElement('canvas'); cc.width = tw * d; cc.height = th * d; const xx = cc.getContext('2d'); xx.scale(d, d); return [cc, xx]; })();
      const m = tileBase(sx, tw, th, '#e8ddc5', '#a59b83');
      if (kind >= 0 && !cover) Art.draw(sx, kind, m.cx, m.cy, m.s);
      x.drawImage(sc, cx - tw / 2, cy - th / 2, tw, th);
      if (cover) x.drawImage(sprites.shell || sc, cx - tw / 2, cy - th / 2, tw, th);
    };
    const line = (pts, col) => {
      x.lineCap = 'round'; x.lineJoin = 'round';
      x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 9; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke();
      x.strokeStyle = col; x.lineWidth = 4; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke();
    };
    if (key === 'rules' || key === 'timer') {
      line([[50, 36], [50, 92], [190, 92], [190, 36]], '#ff8a2b');
      tile(0, 50, 36); tile(6, 120, 36); tile(0, 190, 36);
      x.fillStyle = '#0b4d84'; x.font = '900 14px Nunito'; x.textAlign = 'center'; x.fillText(RU ? '2 поворота' : '2 turns', 120, 112);
    } else if (key === 'rock') {
      tile(3, 40, 60); x.drawImage(sprites.rock, 98, 35, tw * 1.1, th); tile(3, 200, 60);
      line([[40, 60], [40, 14], [200, 14], [200, 60]], '#ffc928');
    } else if (key === 'puffer') {
      tile(4, 70, 60); drawPuffer(x, 70 - tw / 2, 60 - th / 2, tw, th, 3, now());
      x.fillStyle = '#0b4d84'; x.font = '900 26px Nunito'; x.textAlign = 'center'; x.fillText('→', 120, 68);
      tile(4, 170, 60); drawPuffer(x, 170 - tw / 2, 60 - th / 2, tw, th, 1, now());
    } else if (key === 'tide') {
      ['down', 'left', 'up'].forEach((gv, k) => {
        const img = new Image();
        img.onload = () => x.drawImage(img, 20 + k * 75, 30, 50, 50);
        img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(GRAV_ICON(gv).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
      });
      x.fillStyle = '#0b4d84'; x.font = '900 22px Nunito'; x.textAlign = 'center'; x.fillText('→', 82, 62); x.fillText('→', 157, 62);
    } else if (key === 'shell') {
      tile(5, 60, 60); tile(5, 120, 60); tile(-1, 180, 60, true);
      x.fillStyle = '#0b4d84'; x.font = '900 26px Nunito'; x.textAlign = 'center'; x.fillText('→', 150, 104);
    } else {
      const g2 = key === 'down' ? 'down' : key === 'side' ? 'left' : 'apartH';
      const img = new Image();
      img.onload = () => x.drawImage(img, 90, 30, 60, 60);
      img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(GRAV_ICON(g2).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
      tile(8, 40, 60); tile(12, 200, 60);
    }
    box.appendChild(c);
  }
  function showTip(key) {
    let title, text;
    if (key.startsWith('b_')) { [title, text] = T.boosters[key.slice(2)]; save.boosters[key.slice(2)] = (save.boosters[key.slice(2)] || 0) + 3; }
    else [title, text] = T.tips[key];
    $('tip-title').textContent = title;
    $('tip-text').textContent = text;
    tipPicture(key);
    $('tip').classList.remove('hidden');
    $('tip-ok').onclick = () => {
      SFX.tap();
      save.tips[key] = 1; persist();
      $('tip').classList.add('hidden');
      renderBoosters();
      const more = st && tipFor(st.idx + 1);
      if (more) showTip(more); else if (st) { st.started = true; st.lastTick = now(); st.lastAct = now(); }
    };
  }

  // ---------- boosters ----------
  function renderBoosters() {
    const box = $('boosters');
    box.innerHTML = '';
    const n = st ? st.idx + 1 : 1;
    for (const bo of BOOSTERS) {
      const el = document.createElement('button');
      el.className = 'boost';
      const label = (RU ? {hint:'Подсказка',shuffle:'Смешать',freeze:'Заморозка'} : {hint:'Hint',shuffle:'Shuffle',freeze:'Freeze'})[bo.id];
      el.setAttribute('aria-label', label);
      el.innerHTML = ICONS[bo.id] + '<span class="boost-label">' + label + '</span>';
      if (bo.id === 'freeze' && st && !st.time) el.classList.add('locked');
      if (n < bo.unlock && save.unlocked < bo.unlock) {
        el.classList.add('locked');
        el.insertAdjacentHTML('beforeend', '<span class="blv">' + T.unlockAt + ' ' + bo.unlock + '</span>');
      } else {
        const cnt = save.boosters[bo.id] || 0;
        el.insertAdjacentHTML('beforeend', cnt > 0 ? '<span class="bcount">' + cnt + '</span>' : '<span class="bcount plus">+</span>');
        el.onclick = () => useBooster(bo.id);
      }
      box.appendChild(el);
    }
  }
  function useBooster(id) {
    if (!st || st.over || st.busy || !st.started) return;
    if (id === 'freeze' && !st.time) return;
    if (!(save.boosters[id] > 0)) { openShop(id); return; }
    st.lastAct = now();
    if (id === 'hint') {
      const p = L.findPair(st.board);
      if (!p) return;
      st.hint = p; st.autoHint = false;
    } else if (id === 'shuffle') {
      doShuffle();
    } else if (id === 'freeze') {
      st.frozenUntil = Math.max(now(), st.frozenUntil) + 15000;
      SFX.freeze(); toast(T.freezeOn, true);
    }
    save.boosters[id]--; persist();
    renderBoosters(); renderHud();
  }
  function openShop(id) {
    const [title, text] = T.boosters[id];
    $('shop-title').textContent = title;
    $('shop-pic').innerHTML = ICONS[id];
    $('shop-text').textContent = text;
    $('shop-coins').innerHTML = ICONS.coin + '<span>' + save.coins + '</span>';
    const buy = $('shop-buy');
    buy.innerHTML = BOOSTER_PRICE + ' ' + ICONS.coin;
    buy.disabled = save.coins < BOOSTER_PRICE && !window.Retention.canShop();
    buy.onclick = () => {
      if (save.coins < BOOSTER_PRICE) { window.Retention.coinShop() || toast(T.notEnough, true); return; }
      save.coins -= BOOSTER_PRICE; save.boosters[id] = (save.boosters[id] || 0) + 1; persist(); SFX.coin(); closeShop();
    };
    const vid = $('shop-video');
    vid.innerHTML = ICONS.video + T.watch + ' (+1)';
    vid.disabled = false;
    vid.onclick = async () => {
      vid.disabled = true;
      const ok = await Ads.showRewarded();
      if (ok) { save.boosters[id] = (save.boosters[id] || 0) + 1; persist(); closeShop(); } else vid.disabled = false;
    };
    $('shop-close').onclick = closeShop;
    $('shop').classList.remove('hidden');
  }
  function closeShop() { $('shop').classList.add('hidden'); renderBoosters(); if (st) st.lastTick = now(); }

  document.addEventListener('visibilitychange', () => { if (st) st.lastTick = now(); });

  // ---------- daily reward, Android Back, Play rating ----------
  const isOpen = (id) => !$(id).classList.contains('hidden');
  window.Retention.init({
    key: 'tide', lang: RU ? 'ru' : 'en', rewards: [20, 25, 30, 40, 50, 60, 120],
    music: { bpm: 92, root: 62, scale: 'dorian', chords: [0, 3, 6, 4], lead: 'sine', leadVol: 0.05, density: 0.5 },
    coinHtml: ICONS.coin.replace('<svg ', '<svg class="rt-coin" '),
    cardClass: 'card', ribbonClass: 'ribbon teal-ribbon', toggles: true,
    theme: { card: '#f5efdf', text: '#173d40', sub: '#62746e', accent: '#efd29b', accentText: '#493d27', good: '#27786d', goodText: '#fff8e7', tile: 'rgba(31,91,81,.08)' },
    ready: () => save.unlocked > 1,
    grant: (n) => { save.coins += n; persist(); renderCoins(); SFX.coin(); },
    store: Ads && { canBuy: () => Ads.canBuy(), packs: () => Ads.coinPacks(), buy: (id) => Ads.buyCoins(id), onCoins: (fn) => Ads.onCoins(fn) },
    showRewarded: () => Ads.showRewarded(), toast: (m) => toast(m, true),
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
  [[SFX, 'match', 'tap'], [SFX, 'win', 'big'], [SFX, 'lose', 'bad'], [SFX, 'fail', 'tap']].forEach(([o, k, kind]) => {
    const f = o[k]; if (typeof f === 'function') o[k] = function () { window.Retention.buzz(kind); return f.apply(this, arguments); };
  });

  // ---------- start ----------
  show('menu');
  renderMenu();
  requestAnimationFrame(frame);
  if (qs.get('level')) startLevel(Math.max(0, Math.min(LEVELS.length - 1, +qs.get('level') - 1)));

  window.TideGame = { // test hooks
    get state() { return st; },
    longestMatch() { // clears the pair with the longest line (used for store screenshots)
      let best = null, len = -1;
      for (const [a, b] of L.allPairs(st.board)) {
        const p = L.findPath(st.board, a, b);
        let d = 0; for (let i = 1; i < p.length; i++) d += Math.abs(p[i][0] - p[i - 1][0]) + Math.abs(p[i][1] - p[i - 1][1]);
        if (d > len) { len = d; best = [a, b, p]; }
      }
      if (best) doMatch(best[0], best[1], best[2]);
    },
    autoplay(n) { // clears up to n pairs (or all) instantly, for testing
      let k = 0;
      while (st && !st.over && (n === undefined || k < n)) {
        const p = L.findPair(st.board);
        if (!p) { doShuffle(); continue; }
        doMatch(p[0], p[1], L.findPath(st.board, p[0], p[1])); st.busy = false; k++;
      }
    },
  };
})();
