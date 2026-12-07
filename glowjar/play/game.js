/* Glowjar: Firefly Sort. Screens, drawing, input, boosters, ads. Rules live in logic.js. */
(function () {
  'use strict';
  const L = window.GlowLogic;
  const A = window.GlowArt;
  const LEVELS = window.GLOW_LEVELS;
  const Ads = window.GlowAds;
  const $ = (id) => document.getElementById(id);

  // ---------- text ----------
  const ru = (navigator.language || '').toLowerCase().startsWith('ru');
  const TXT = {
    en: {
      subtitle: 'Firefly Sort', level: 'Level', moves: 'Moves', hard: 'Hard', play: 'Play', playLevel: 'Level {n}',
      chapter: 'Chapter {n}', gotIt: 'Got it!', settings: 'Settings', close: 'Close', restore: 'Restore purchases',
      privacy: 'Ad privacy choices', policy: 'Privacy policy', soundOn: 'Sound: on', soundOff: 'Sound: off',
      noAds: 'Remove ads', noAdsDone: 'Ads removed ✓', next: 'Next', levels: 'Levels', retry: 'Restart',
      undo: 'Undo', hint: 'Hint', jar: 'Jar', winTitles: ['Glowing!', 'Bright work!', 'Jar-tastic!', 'Lights on!'],
      winText: 'Every firefly is home. <b>+{c}</b> coins', double: 'Double coins', stuckTitle: 'No moves left',
      stuckText: 'Undo a move or add an empty jar to keep going.', addJar: 'Empty jar', undoFree: 'Undo',
      coach1: 'Tap a jar to pick up the top fireflies, then tap another jar to let them in.',
      coach1b: 'Fireflies only go onto the same color or into an empty jar.',
      coach2: 'Fill each jar with one color. A full jar closes with a lid.',
      noWay: 'No way out from here. Undo a few moves or add a jar.', thinking: 'Thinking…',
      oneJar: 'Only one extra jar per level', nothingToUndo: 'Nothing to undo',
      shopUndo: 'Undo', shopUndoText: 'Take back your last move.', shopHint: 'Hint', shopHintText: 'Shows a good next move.',
      shopJar: 'Extra jar', shopJarText: 'Adds one empty jar to this level.', watch: '+{n} free', buy: '{n} for {p}',
      notEnough: 'Not enough coins', thanks: 'Thank you! Ads are gone.', buyFail: 'Purchase is not available right now',
      tipSleepT: 'Sleepy fireflies', tipSleep: 'Gray fireflies are asleep, so you can’t see their color. Move the ones above and they wake up.',
      tipLeafT: 'Leaf jars', tipLeaf: 'A leaf covers this jar. Close the shown number of jars and the leaf blows away.',
      tipTallT: 'Tall jars', tipTall: 'These jars hold five fireflies. Fill them up to close them.',
      tipBoostT: 'Helpers', tipBoost: 'Stuck? Undo a move, ask for a hint, or add an empty jar. Watch a short video to get more.',
      rewardFail: 'The video didn’t finish, so no reward this time',
      tipTintT: 'Colored jars', tipTint: 'A glowing jar lets in only fireflies of its own color. Plan where the others go!',
      tipLimitT: 'Move limit', tipLimit: 'Some levels give you a limited number of moves. The counter shows how many are left.',
      movesLeft: 'Left', outTitle: 'Out of moves', outText: 'So close! Get 5 more moves and finish the level.', more5: '+5 moves',
      chapters: ['Moonlit Meadow', 'Lily Pond', 'Old Mill', 'Birch Grove', 'Willow River', 'Mossy Hollow', 'Lighthouse Cliffs', 'Mountain Pass', 'Starfall Field', 'Aurora Lake'],
      allDone: 'You lit up every jar! New levels are coming soon.',
    },
    ru: {
      subtitle: 'Светлячки в банках', level: 'Уровень', moves: 'Ходы', hard: 'Сложный', play: 'Играть', playLevel: 'Уровень {n}',
      chapter: 'Глава {n}', gotIt: 'Понятно!', settings: 'Настройки', close: 'Закрыть', restore: 'Восстановить покупки',
      privacy: 'Настройки рекламы', policy: 'Политика конфиденциальности', soundOn: 'Звук: вкл', soundOff: 'Звук: выкл',
      noAds: 'Убрать рекламу', noAdsDone: 'Реклама отключена ✓', next: 'Дальше', levels: 'Уровни', retry: 'Заново',
      undo: 'Отмена', hint: 'Подсказка', jar: 'Банка', winTitles: ['Сияет!', 'Ярко!', 'Отлично!', 'Да будет свет!'],
      winText: 'Все светлячки дома. <b>+{c}</b> монет', double: 'Удвоить монеты', stuckTitle: 'Ходов нет',
      stuckText: 'Отмените ход или добавьте пустую банку, чтобы продолжить.', addJar: 'Пустая банка', undoFree: 'Отменить',
      coach1: 'Нажмите на банку, чтобы взять верхних светлячков, затем на другую, чтобы пересадить их.',
      coach1b: 'Светлячка можно посадить только на такой же цвет или в пустую банку.',
      coach2: 'Соберите в каждой банке один цвет. Полная банка закрывается крышкой.',
      noWay: 'Отсюда выхода нет. Отмените пару ходов или добавьте банку.', thinking: 'Думаю…',
      oneJar: 'Только одна лишняя банка на уровень', nothingToUndo: 'Нечего отменять',
      shopUndo: 'Отмена хода', shopUndoText: 'Вернуть последний ход.', shopHint: 'Подсказка', shopHintText: 'Покажет хороший следующий ход.',
      shopJar: 'Лишняя банка', shopJarText: 'Добавит пустую банку на этом уровне.', watch: '+{n} бесплатно', buy: '{n} за {p}',
      notEnough: 'Не хватает монет', thanks: 'Спасибо! Рекламы больше нет.', buyFail: 'Покупка сейчас недоступна',
      tipSleepT: 'Сонные светлячки', tipSleep: 'Серые светлячки спят, и их цвет не видно. Уберите тех, кто сверху, и они проснутся.',
      tipLeafT: 'Банка под листом', tipLeaf: 'Лист закрывает банку. Закройте столько банок, сколько написано, и лист улетит.',
      tipTallT: 'Высокие банки', tipTall: 'В эти банки помещается пять светлячков. Заполните их, чтобы закрыть.',
      tipBoostT: 'Помощники', tipBoost: 'Застряли? Отмените ход, возьмите подсказку или добавьте пустую банку. Ещё можно получить за короткое видео.',
      rewardFail: 'Видео не досмотрено, награды нет',
      tipTintT: 'Цветные банки', tipTint: 'Светящаяся банка пускает только светлячков своего цвета. Подумайте, куда деть остальных!',
      tipLimitT: 'Лимит ходов', tipLimit: 'На некоторых уровнях число ходов ограничено. Счётчик показывает, сколько осталось.',
      movesLeft: 'Осталось', outTitle: 'Ходы кончились', outText: 'Почти получилось! Возьмите 5 ходов и пройдите уровень.', more5: '+5 ходов',
      chapters: ['Лунный луг', 'Пруд с кувшинками', 'Старая мельница', 'Берёзовая роща', 'Ивовая река', 'Мшистая лощина', 'Скалы у маяка', 'Горный перевал', 'Поле звездопада', 'Озеро сияния'],
      allDone: 'Вы зажгли все банки! Скоро будут новые уровни.',
    },
  };
  const T = TXT[ru ? 'ru' : 'en'];
  const t = (k, v) => String(T[k] == null ? k : T[k]).replace(/\{(\w+)\}/g, (_, x) => (v && v[x] != null ? v[x] : ''));
  document.documentElement.lang = ru ? 'ru' : 'en';
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });

  // ---------- save ----------
  const PER_CHAPTER = 20;
  const CHAPTERS = Math.ceil(LEVELS.length / PER_CHAPTER);
  const save = { unlocked: 1, stars: {}, coins: 0, boost: { undo: 5, hint: 3, jar: 2 }, sound: true, tips: {} };
  try { Object.assign(save, JSON.parse(localStorage.getItem('glowjar.save') || '{}')); } catch (e) { /* fresh start */ }
  function persist() { try { localStorage.setItem('glowjar.save', JSON.stringify(save)); } catch (e) { /* ignore */ } }
  // test hook: ?level=N unlocks up to N (for screenshots and checks)
  const qs = new URLSearchParams(location.search);
  if (qs.get('unlock')) { save.unlocked = Math.max(save.unlocked, +qs.get('unlock')); }

  // ---------- sound ----------
  let actx = null;
  function audio() {
    if (!save.sound) return null;
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function tone(f, dur, type, vol, delay) {
    const c = audio(); if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol || 0.15, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  const NOTES = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349];
  const SFX = {
    pick: () => { tone(880, 0.09, 'sine', 0.08); tone(1320, 0.07, 'sine', 0.04, 0.03); },
    drop: (c) => { tone(NOTES[c % 12] / 2, 0.25, 'triangle', 0.11); tone(NOTES[c % 12], 0.18, 'sine', 0.05, 0.01); },
    seal: () => [0, 4, 7, 12].forEach((s, i) => tone(523.3 * Math.pow(2, s / 12), 0.35, 'triangle', 0.1, i * 0.07)),
    win: () => [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(392 * Math.pow(2, s / 12), 0.5, 'triangle', 0.1, i * 0.09)),
    err: () => tone(180, 0.15, 'square', 0.04),
    click: () => tone(1000, 0.05, 'sine', 0.05),
    leaf: () => { for (let i = 0; i < 6; i++) tone(1400 + i * 120, 0.06, 'sine', 0.03, i * 0.03); },
    wake: () => tone(1200, 0.12, 'sine', 0.05),
    coin: () => { tone(1568, 0.12, 'square', 0.03); tone(2093, 0.2, 'square', 0.03, 0.08); },
  };

  // ---------- sky (background) ----------
  const sky = $('sky'), skx = sky.getContext('2d');
  const SKY = [
    ['#1a1250', '#2a1f6e', '#0d3a4a', 'trees'],
    ['#0f1d4f', '#1d3a76', '#0b3a3f', 'pond'],
    ['#22124a', '#3a2066', '#1d2a3c', 'mill'],
    ['#14204a', '#24386e', '#16342f', 'birch'],
    ['#101a44', '#1f2f6a', '#0b2f45', 'river'],
    ['#132a3a', '#1f4a52', '#0e2a22', 'trees'],
    ['#1b1446', '#3a2a74', '#0f2440', 'lighthouse'],
    ['#161a40', '#2f3a78', '#1a2440', 'mountains'],
    ['#1e0f40', '#40206a', '#1a1a3c', 'hills'],
    ['#0a1a3a', '#15306a', '#0a2a3a', 'aurora'],
  ];
  let skyChapter = 0, skyStatic = null, skyW = 0, skyH = 0, dpr = 1;
  const stars = [], bugs = [];
  for (let i = 0; i < 110; i++) stars.push({ x: Math.random(), y: Math.random() * 0.7, r: Math.random() * 1.3 + 0.3, p: Math.random() * 6, s: Math.random() < 0.25 });
  for (let i = 0; i < 14; i++) bugs.push({ x: Math.random(), y: 0.45 + Math.random() * 0.5, p: Math.random() * 10, c: i % 12, s: 0.4 + Math.random() * 0.6 });

  function buildSky() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    skyW = window.innerWidth; skyH = window.innerHeight;
    sky.width = skyW * dpr; sky.height = skyH * dpr;
    const c = document.createElement('canvas');
    c.width = sky.width; c.height = sky.height;
    const x = c.getContext('2d');
    x.scale(dpr, dpr);
    const P = SKY[skyChapter % SKY.length];
    const W = skyW, H = skyH;
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, P[0]); g.addColorStop(0.6, P[1]); g.addColorStop(1, P[2]);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // aurora bands
    if (P[3] === 'aurora') {
      for (let b = 0; b < 3; b++) {
        x.save();
        x.globalAlpha = 0.22;
        const ag = x.createLinearGradient(0, H * 0.1, 0, H * 0.45);
        ag.addColorStop(0, 'rgba(80,255,180,0)'); ag.addColorStop(0.5, b === 1 ? '#7a6bff' : '#3dffb0'); ag.addColorStop(1, 'rgba(80,255,180,0)');
        x.fillStyle = ag;
        x.beginPath();
        x.moveTo(0, H * (0.18 + b * 0.06));
        for (let i = 0; i <= 10; i++) x.lineTo(i * W / 10, H * (0.15 + b * 0.06 + Math.sin(i * 0.9 + b) * 0.05));
        for (let i = 10; i >= 0; i--) x.lineTo(i * W / 10, H * (0.32 + b * 0.05 + Math.sin(i * 0.7 + b * 2) * 0.05));
        x.fill();
        x.restore();
      }
    }
    // moon
    const mx = W * 0.82, my = H * 0.1, mr = Math.min(W, H) * 0.06;
    const mg = x.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 4);
    mg.addColorStop(0, 'rgba(255,244,196,0.35)'); mg.addColorStop(1, 'rgba(255,244,196,0)');
    x.fillStyle = mg; x.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    x.fillStyle = '#fff4c4'; x.beginPath(); x.arc(mx, my, mr, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(200,190,150,0.35)';
    [[-0.3, -0.2, 0.22], [0.25, 0.15, 0.16], [-0.1, 0.4, 0.12]].forEach((k) => { x.beginPath(); x.arc(mx + k[0] * mr, my + k[1] * mr, k[2] * mr, 0, Math.PI * 2); x.fill(); });
    // far silhouettes
    const far = 'rgba(8,10,30,0.55)', near = '#070b1c';
    x.fillStyle = far;
    if (P[3] === 'mountains') {
      x.beginPath(); x.moveTo(0, H);
      const pk = [0.62, 0.48, 0.66, 0.42, 0.58, 0.5, 0.7];
      pk.forEach((p, i) => x.lineTo(i * W / (pk.length - 1), H * p));
      x.lineTo(W, H); x.fill();
      x.fillStyle = 'rgba(230,240,255,0.25)';
      pk.forEach((p, i) => { if (p < 0.5) { const px = i * W / (pk.length - 1); x.beginPath(); x.moveTo(px, H * p); x.lineTo(px + W * 0.04, H * (p + 0.04)); x.lineTo(px - W * 0.04, H * (p + 0.04)); x.fill(); } });
    } else {
      x.beginPath(); x.moveTo(0, H);
      for (let i = 0; i <= 8; i++) x.lineTo(i * W / 8, H * (0.74 + Math.sin(i * 1.3 + skyChapter) * 0.03));
      x.lineTo(W, H); x.fill();
    }
    // feature
    x.fillStyle = near;
    const base = H * 0.86;
    if (P[3] === 'mill') {
      const fx = W * 0.18;
      x.beginPath(); x.moveTo(fx - 22, base); x.lineTo(fx - 14, base - 90); x.lineTo(fx + 14, base - 90); x.lineTo(fx + 22, base); x.fill();
      x.save(); x.translate(fx, base - 84); x.rotate(0.4);
      for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.fillRect(-4, 0, 8, 60); x.fillRect(4, 14, 12, 44); }
      x.restore();
    } else if (P[3] === 'lighthouse') {
      const fx = W * 0.15;
      x.beginPath(); x.moveTo(fx - 16, base); x.lineTo(fx - 9, base - 110); x.lineTo(fx + 9, base - 110); x.lineTo(fx + 16, base); x.fill();
      x.fillStyle = '#ffe9a0'; x.fillRect(fx - 8, base - 124, 16, 14);
      const lg = x.createLinearGradient(fx, 0, fx + W * 0.6, 0);
      lg.addColorStop(0, 'rgba(255,233,160,0.35)'); lg.addColorStop(1, 'rgba(255,233,160,0)');
      x.fillStyle = lg; x.beginPath(); x.moveTo(fx, base - 117); x.lineTo(fx + W * 0.6, base - 170); x.lineTo(fx + W * 0.6, base - 70); x.fill();
      x.fillStyle = near;
    } else if (P[3] === 'pond' || P[3] === 'river') {
      x.fillStyle = 'rgba(120,160,255,0.12)';
      x.beginPath(); x.ellipse(W * 0.5, H * 0.9, W * 0.6, H * 0.06, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = near;
    }
    // near ground with grass and trees
    x.beginPath(); x.moveTo(0, H);
    for (let i = 0; i <= 40; i++) x.lineTo(i * W / 40, base + (i % 2 ? -10 : 4) + Math.sin(i * 0.5) * 6);
    x.lineTo(W, H); x.fill();
    const treeKinds = P[3] === 'birch' ? 'birch' : 'pine';
    [[0.04, 1.1], [0.93, 1.3], [0.78, 0.8]].forEach(([tx, s]) => {
      const px = tx * W, h = 120 * s;
      if (treeKinds === 'birch') {
        x.fillStyle = 'rgba(220,225,240,0.55)'; x.fillRect(px - 3, base - h, 6, h);
        x.fillStyle = near; x.beginPath(); x.ellipse(px, base - h, 26 * s, 40 * s, 0, 0, Math.PI * 2); x.fill();
      } else {
        x.fillStyle = near;
        for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(px, base - h + k * h * 0.22); x.lineTo(px + 24 * s + k * 6, base - h * 0.45 + k * h * 0.2); x.lineTo(px - 24 * s - k * 6, base - h * 0.45 + k * h * 0.2); x.fill(); }
        x.fillRect(px - 3, base - h * 0.2, 6, h * 0.25);
      }
    });
    skyStatic = c;
  }
  function setSkyChapter(ch) { if (ch !== skyChapter) { skyChapter = ch; buildSky(); } }

  function drawSky(time) {
    if (!skyStatic) return;
    skx.setTransform(1, 0, 0, 1, 0, 0);
    skx.drawImage(skyStatic, 0, 0);
    skx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const s of stars) {
      const a = s.s ? 0.35 + 0.65 * Math.abs(Math.sin(time * 1.2 + s.p)) : 0.7;
      skx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
      skx.beginPath(); skx.arc(s.x * skyW, s.y * skyH, s.r, 0, Math.PI * 2); skx.fill();
    }
    for (const b of bugs) {
      const x = ((b.x + Math.sin(time * 0.13 * b.s + b.p) * 0.08 + time * 0.006 * b.s) % 1.1) * skyW;
      const y = (b.y + Math.sin(time * 0.4 * b.s + b.p * 2) * 0.03) * skyH;
      const on = 0.5 + 0.5 * Math.sin(time * 1.7 + b.p);
      const C = A.COLORS[b.c];
      const g = skx.createRadialGradient(x, y, 0, x, y, 9);
      g.addColorStop(0, A.hexA(C.glow, 0.9 * on)); g.addColorStop(1, A.hexA(C.glow, 0));
      skx.fillStyle = g; skx.beginPath(); skx.arc(x, y, 9, 0, Math.PI * 2); skx.fill();
      skx.fillStyle = A.hexA('#ffffff', on); skx.beginPath(); skx.arc(x, y, 1.4, 0, Math.PI * 2); skx.fill();
    }
  }

  // ---------- screens ----------
  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    if (id === 'menu') { Ads.showBanner(); setTimeout(() => { if ($('menu').classList.contains('active')) window.Retention.daily(); }, 500); } else Ads.hideBanner();
  }
  let toastTimer = 0;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }
  function updateCoins() { $('coins').textContent = save.coins; $('shop-coins').textContent = save.coins; }

  // ---------- menu ----------
  let viewChapter = Math.min(CHAPTERS - 1, Math.floor((Math.min(save.unlocked, LEVELS.length) - 1) / PER_CHAPTER));
  function starStr(n) { let s = ''; for (let i = 0; i < 3; i++) s += i < n ? '<b>★</b>' : '<i>★</i>'; return s; }
  function renderMenu() {
    updateCoins();
    window.Retention.starChest(Object.values(save.stars).reduce((a, b) => a + (b || 0), 0), $('coins').parentNode, $('coins'));
    setSkyChapter(viewChapter);
    const first = viewChapter * PER_CHAPTER + 1;
    $('ch-num').textContent = t('chapter', { n: viewChapter + 1 });
    $('ch-name').textContent = T.chapters[viewChapter];
    let got = 0;
    for (let n = first; n < first + PER_CHAPTER; n++) got += save.stars[n] || 0;
    $('ch-stars').textContent = '★ ' + got + ' / ' + PER_CHAPTER * 3;
    $('ch-bar').style.width = Math.round(100 * got / (PER_CHAPTER * 3)) + '%';
    $('ch-prev').disabled = viewChapter === 0;
    $('ch-next').disabled = viewChapter >= CHAPTERS - 1 || save.unlocked < first + PER_CHAPTER;
    const box = $('levels');
    box.innerHTML = '';
    for (let n = first; n < first + PER_CHAPTER && n <= LEVELS.length; n++) {
      const b = document.createElement('button');
      const st = save.stars[n] || 0;
      b.className = 'lv' + (n > save.unlocked ? ' locked' : n === save.unlocked && !st ? ' current' : st ? ' done' : '') + (LEVELS[n - 1].h ? ' hard' : '');
      b.innerHTML = '<i class="shine"></i><span>' + n + '</span><span class="st">' + (st ? starStr(st) : '') + '</span>';
      if (n <= save.unlocked) b.onclick = () => { SFX.click(); startLevel(n); };
      box.appendChild(b);
    }
    const nxt = Math.min(save.unlocked, LEVELS.length);
    $('play').textContent = t('playLevel', { n: nxt });
  }
  $('ch-prev').onclick = () => { if (viewChapter > 0) { viewChapter--; SFX.click(); renderMenu(); } };
  $('ch-next').onclick = () => { if (!$('ch-next').disabled) { viewChapter++; SFX.click(); renderMenu(); } };
  $('play').onclick = () => { SFX.click(); startLevel(Math.min(save.unlocked, LEVELS.length)); };

  // ---------- game state ----------
  const board = $('board'), bx = board.getContext('2d');
  const G = {
    n: 1, lv: null, s: null, hist: [], moves: 0, limit: 0, sel: -1, usedJar: false, over: false,
    flights: [], seals: {}, leaves: {}, parts: [], shakes: {}, hint: null, busyUntil: 0, coach: 0, lay: null, born: {}, party: null, selT: 0,
  };

  // Bumped when a level starts or is left, so delayed win steps from an old level do nothing.
  let session = 0;
  function startLevel(n) {
    session++;
    G.n = n; G.lv = LEVELS[n - 1];
    G.s = L.parse(G.lv);
    G.hist = []; G.moves = 0; G.limit = G.lv.m || 0; G.sel = -1; G.usedJar = false; G.over = false;
    G.flights = []; G.seals = {}; G.leaves = {}; G.parts = []; G.shakes = {}; G.hint = null; G.born = {}; G.party = null;
    G.coach = n <= 2 ? n : 0;
    setSkyChapter(Math.floor((n - 1) / PER_CHAPTER));
    $('lvl-num').textContent = n;
    $('lvl-place').textContent = T.chapters[Math.floor((n - 1) / PER_CHAPTER)];
    $('hard-tag').classList.toggle('hidden', !G.lv.h);
    show('game');
    layout();
    updateHud();
    renderBoosters();
    updateCoach();
    if (n === 1) setTimeout(() => showHint(true), 600);
    // first-time tips for new things
    const tipFor = { 3: 'boost', 21: 'sleep', 41: 'leaf', 61: 'tall', 81: 'tint' };
    let tip = tipFor[n];
    if (!tip && G.lv.m && !save.tips.limit) tip = 'limit';
    if (!tip && G.lv.k && !save.tips.tint) tip = 'tint';
    if (tip && !save.tips[tip]) setTimeout(() => showTip(tip), 350);
  }

  function updateCoach() {
    const el = $('coach');
    if (!G.coach) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    el.textContent = G.coach === 1 ? (G.moves === 0 ? t('coach1') : t('coach1b')) : t('coach2');
  }

  function starThresholds() {
    const p = G.lv.p;
    return [p + Math.max(2, Math.round(p * 0.25)), Math.round(p * 1.6) + 4];
  }
  function currentStars() {
    const th = starThresholds();
    let s = G.moves <= th[0] ? 3 : G.moves <= th[1] ? 2 : 1;
    if (G.usedJar) s = Math.min(s, 2);
    return s;
  }
  function updateHud() {
    $('moves').textContent = G.limit ? Math.max(0, G.limit - G.moves) : G.moves;
    $('moves-label').textContent = G.limit ? t('movesLeft') : t('moves');
    $('moves').parentNode.classList.toggle('limited', !!G.limit);
    $('moves').parentNode.classList.toggle('low', !!G.limit && G.limit - G.moves <= 3);
    const s = currentStars();
    $('star-hint').innerHTML = '★★★'.split('').map((c, i) => (i < s ? c : '<i>' + c + '</i>')).join('');
  }

  // ---------- layout ----------
  function layout() {
    const r = board.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    board.width = Math.max(1, r.width * dpr); board.height = Math.max(1, r.height * dpr);
    const W = r.width, H = r.height;
    const n = G.s.jars.length, cap = G.s.cap;
    const rows = n <= 5 ? 1 : n <= 14 ? 2 : 3;
    const per = Math.ceil(n / rows);
    let jw = Math.min(78, ((W - 20) / per) * 0.74);
    let jh, ir, sh, gapY;
    for (;;) {
      ir = jw * 0.36; sh = ir * 2.06;
      jh = cap * sh + jw * 0.42 + ir * 0.35;
      gapY = ir * 3.4; // room above each row for lifted fireflies
      const total = rows * (jh + gapY);
      if (total <= H - 10 || jw < 26) break;
      jw *= 0.94;
    }
    const totalH = rows * (jh + gapY);
    const top = Math.max(0, (H - totalH) / 2) + gapY;
    const jars = [];
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / per);
      const inRow = row < rows - 1 ? per : n - per * (rows - 1);
      const col = i - row * per;
      const cell = (W - 20) / per;
      const rowW = cell * inRow;
      const x = (W - rowW) / 2 + col * cell + (cell - jw) / 2;
      const y = top + row * (jh + gapY);
      jars.push({ x, y, w: jw, h: jh });
    }
    G.lay = { W, H, jars, ir, sh, jw, jh };
  }
  function slotPos(i, k) {
    const j = G.lay.jars[i];
    return { x: j.x + j.w / 2, y: j.y + j.h - G.lay.ir * 1.18 - k * G.lay.sh };
  }
  // Lifted fireflies keep their stack but rise so the top one floats above the jar mouth.
  function liftOffset(i) {
    const J = G.s.jars[i], j = G.lay.jars[i];
    const top = slotPos(i, J.c.length - 1).y;
    return top - (j.y - G.lay.ir * 1.25);
  }
  function liftPos(i, k, lift) {
    const p = slotPos(i, k);
    return { x: p.x, y: p.y - lift };
  }
  window.addEventListener('resize', () => { buildSky(); if (G.s) layout(); });

  // ---------- input ----------
  function jarAt(px, py) {
    const lay = G.lay; if (!lay) return -1;
    for (let i = 0; i < lay.jars.length; i++) {
      const j = lay.jars[i];
      const padX = (lay.W / lay.jars.length) * 0.08 + 6;
      if (px >= j.x - padX && px <= j.x + j.w + padX && py >= j.y - lay.ir * 3 && py <= j.y + j.h + 10) return i;
    }
    return -1;
  }
  function selectable(i) {
    const s = G.s, j = s.jars[i];
    return j.c.length && !L.isSealed(s, i) && !L.isLocked(s, i);
  }
  board.addEventListener('pointerdown', (e) => {
    if (G.over || !G.s) return;
    const r = board.getBoundingClientRect();
    const i = jarAt(e.clientX - r.left, e.clientY - r.top);
    tap(i);
  });
  function tap(i) {
    if (i < 0) { G.sel = -1; return; }
    if (G.sel < 0) {
      if (selectable(i)) { G.sel = i; G.selT = now(); SFX.pick(); }
      else shake(i);
      return;
    }
    if (G.sel === i) { G.sel = -1; return; }
    if (L.moveCount(G.s, G.sel, i)) { doMove(G.sel, i); return; }
    if (selectable(i)) { G.sel = i; G.selT = now(); SFX.pick(); return; }
    shake(i); G.sel = -1;
  }
  function shake(i) { G.shakes[i] = now(); SFX.err(); }

  function now() { return performance.now() / 1000; }

  function doMove(a, b) {
    const before = G.s;
    const r = L.move(before, a, b);
    if (!r) return;
    G.hist.push({ s: before, moves: G.moves });
    const t0 = now();
    const srcLen = before.jars[a].c.length;
    const dstLen = before.jars[b].c.length;
    const color = before.jars[a].c[srcLen - 1];
    const lift = liftOffset(a);
    let last = t0;
    for (let k = 0; k < r.n; k++) {
      const from = liftPos(a, srcLen - 1 - k, lift + G.lay.ir * 0.45);
      const to = slotPos(b, dstLen + k);
      const st = t0 + k * 0.07, dur = 0.34;
      G.flights.push({ c: color, x0: from.x, y0: from.y, x1: to.x, y1: to.y, t0: st, dur, jar: b, slot: dstLen + k, landed: false });
      last = st + dur;
    }
    G.s = r.state; G.sel = -1; G.moves++; G.hint = null;
    if (r.revealed.length) setTimeout(SFX.wake, 250);
    if (r.sealed) {
      G.seals[b] = last;
      setTimeout(() => { SFX.seal(); burst(b, color); }, (last - t0) * 1000);
    }
    r.unlocked.forEach((i) => { G.leaves[i] = last + 0.15; setTimeout(SFX.leaf, (last - t0 + 0.15) * 1000); });
    if (G.coach === 1 && G.moves === 1) updateCoach();
    updateHud();
    if (L.isWon(G.s)) {
      G.over = true;
      const ses = session;
      setTimeout(() => { if (ses === session) startParty(); }, (last - t0) * 1000 + 450);
    } else {
      const moves = L.legalMoves(G.s).filter((m) => !L.isPointless(G.s, m));
      if (G.limit && G.moves >= G.limit) setTimeout(() => { if (!G.over && G.s === r.state) outOfMoves(); }, (last - t0) * 1000 + 450);
      else if (!moves.length) setTimeout(() => { if (!G.over && G.s === r.state) stuck(); }, (last - t0) * 1000 + 450);
      else if (G.n === 1) setTimeout(() => { if (G.s === r.state) showHint(true); }, (last - t0) * 1000 + 200);
    }
  }

  // Win celebration: every firefly flies out of its jar into the night sky.
  function startParty() {
    const t0 = now(), fl = [];
    G.s.jars.forEach((J, i) => J.c.forEach((c, k) => {
      const p = slotPos(i, k);
      fl.push({ c, x0: p.x, y0: p.y, x1: Math.random() * G.lay.W, y1: -60 - Math.random() * 80,
        cx: p.x + (Math.random() - 0.5) * G.lay.W * 0.9, cy: p.y - G.lay.H * (0.2 + Math.random() * 0.3),
        t0: t0 + 0.25 + (J.c.length - 1 - k) * 0.08 + i * 0.05, dur: 1.2 + Math.random() * 0.5, ph: Math.random() * 6 });
    }));
    G.party = { t0, fl };
    SFX.seal();
    const ses = session;
    setTimeout(() => { if (ses === session) win(); }, 1300);
  }

  function burst(i, color) {
    const j = G.lay.jars[i]; if (!j) return;
    const cx = j.x + j.w / 2, cy = j.y + j.h * 0.35;
    for (let k = 0; k < 26; k++) {
      const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 160;
      G.parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, t0: now(), life: 0.8 + Math.random() * 0.5, c: color, r: 2 + Math.random() * 3 });
    }
  }

  // ---------- boosters ----------
  const ICONS = {
    undo: '<svg viewBox="0 0 24 24"><path d="M9 7L4 12l5 5M4.5 12H15a5 5 0 010 10h-2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -3)"/></svg>',
    hint: '<svg viewBox="0 0 24 24"><path d="M12 2.5a6.5 6.5 0 00-3.8 11.8c.6.5.8 1.1.8 1.9V17h6v-.8c0-.8.3-1.4.8-1.9A6.5 6.5 0 0012 2.5zM9.5 19.5h5M10.5 22h3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="9" r="2.2" fill="currentColor"/></svg>',
    jar: '<svg viewBox="0 0 24 24"><path d="M8 3h8v2.5c2 .8 3 2.2 3 4.5v9a2 2 0 01-2 2H7a2 2 0 01-2-2v-9c0-2.3 1-3.7 3-4.5z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 10.5v6M9 13.5h6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  };
  const PACK = { undo: { n: 5, price: 40 }, hint: { n: 2, price: 60 }, jar: { n: 1, price: 80 } };
  function renderBoosters() {
    const box = $('boosters');
    box.innerHTML = '';
    ['undo', 'hint', 'jar'].forEach((k) => {
      const b = document.createElement('button');
      b.className = 'booster';
      const c = save.boost[k] || 0;
      b.innerHTML = ICONS[k] + '<span>' + t(k) + '</span><span class="cnt' + (c ? '' : ' plus') + '">' + (c || '+') + '</span>';
      if (k === 'jar' && G.usedJar) b.disabled = true;
      b.onclick = () => useBooster(k);
      b.id = 'b-' + k;
      box.appendChild(b);
    });
  }
  function useBooster(k) {
    if (G.over) return;
    SFX.click();
    if (k === 'undo' && !G.hist.length) { toast(t('nothingToUndo')); return; }
    if (k === 'jar' && G.usedJar) { toast(t('oneJar')); return; }
    if (!save.boost[k]) { openShop(k); return; }
    let ok = false;
    if (k === 'undo') ok = undo();
    if (k === 'jar') ok = addJar();
    if (k === 'hint') { showHint(false); return; }
    if (ok) { save.boost[k]--; persist(); renderBoosters(); }
  }
  function undo() {
    const h = G.hist.pop(); if (!h) return false;
    G.s = h.s; G.moves = h.moves; G.sel = -1; G.flights = []; G.hint = null;
    for (const k in G.seals) if (!L.isSealed(G.s, +k)) delete G.seals[k];
    for (const k in G.leaves) if (L.isLocked(G.s, +k)) delete G.leaves[k];
    updateHud();
    return true;
  }
  function addJar() {
    if (G.usedJar) return false;
    G.usedJar = true;
    const s = L.clone(G.s);
    s.jars.push({ c: [], h: [], lock: 0 });
    G.s = s;
    // history entries keep their own jar count; pad them so undo keeps the new jar
    G.hist.forEach((h) => { const c = L.clone(h.s); c.jars.push({ c: [], h: [], lock: 0 }); h.s = c; });
    G.born[s.jars.length - 1] = now();
    layout(); updateHud();
    return true;
  }
  let hintBusy = false;
  function showHint(free) {
    if (hintBusy) return;
    hintBusy = true;
    const s = G.s;
    setTimeout(() => {
      const path = L.solve(s, { maxNodes: 60000 }) || L.solve(s, { maxNodes: 60000, weight: 5 });
      hintBusy = false;
      if (G.s !== s) return;
      if (!path || !path.length) { if (!free) toast(t('noWay')); return; }
      G.hint = { a: path[0][0], b: path[0][1], t0: now() };
      if (!free) { save.boost.hint--; persist(); renderBoosters(); }
    }, 20);
  }

  // ---------- shop ----------
  let shopKind = null;
  function openShop(k) {
    shopKind = k;
    const titles = { undo: 'shopUndo', hint: 'shopHint', jar: 'shopJar' };
    $('shop-title').textContent = t(titles[k]);
    $('shop-text').textContent = t(titles[k] + 'Text');
    $('shop-pic').innerHTML = ICONS[k];
    $('shop-video').innerHTML = '<span class="vid"></span>' + t('watch', { n: PACK[k].n });
    $('shop-buy').textContent = t('buy', { n: PACK[k].n, p: PACK[k].price + ' ●' });
    updateCoins();
    $('shop').classList.remove('hidden');
  }
  $('shop-close').onclick = () => { SFX.click(); $('shop').classList.add('hidden'); };
  $('shop-video').onclick = async () => {
    $('shop').classList.add('hidden');
    const ok = await Ads.showRewarded();
    if (!ok) { toast(t('rewardFail')); return; }
    save.boost[shopKind] = (save.boost[shopKind] || 0) + PACK[shopKind].n; persist(); renderBoosters(); SFX.coin();
  };
  $('shop-buy').onclick = () => {
    const p = PACK[shopKind];
    if (save.coins < p.price) { if (!window.Retention.coinShop()) { toast(t('notEnough')); SFX.err(); } return; }
    save.coins -= p.price;
    save.boost[shopKind] = (save.boost[shopKind] || 0) + p.n;
    persist(); updateCoins(); renderBoosters(); SFX.coin();
    $('shop').classList.add('hidden');
  };

  // ---------- end of level ----------
  let modalHandlers = {};
  function openModal(o) {
    $('modal-title').textContent = o.title;
    $('modal-stars').innerHTML = o.stars == null ? '' : [0, 1, 2].map((i) => '<span class="' + (i < o.stars ? 'on' : '') + '">★</span>').join('');
    $('modal-text').innerHTML = o.text;
    const ex = $('modal-extra');
    ex.classList.toggle('hidden', !o.extra);
    if (o.extra) ex.innerHTML = '<span class="vid"></span>' + o.extra;
    $('modal-alt').textContent = o.alt; $('modal-main').textContent = o.main;
    document.querySelector('#modal .glow-rays').style.display = o.stars == null ? 'none' : '';
    modalHandlers = o;
    $('modal').classList.remove('hidden');
  }
  function closeModal() { $('modal').classList.add('hidden'); }
  $('modal-main').onclick = () => { SFX.click(); closeModal(); modalHandlers.onMain && modalHandlers.onMain(); };
  $('modal-alt').onclick = () => { SFX.click(); closeModal(); modalHandlers.onAlt && modalHandlers.onAlt(); };
  $('modal-extra').onclick = () => { modalHandlers.onExtra && modalHandlers.onExtra(); };

  function win() {
    const stars = currentStars();
    const prev = save.stars[G.n] || 0;
    const coins = Math.max(0, stars - prev) * 10; // replays pay only for new stars
    save.stars[G.n] = Math.max(prev, stars);
    save.coins += coins;
    if (G.n === save.unlocked) save.unlocked = G.n + 1;
    persist();
    window.Retention.win();
    SFX.win();
    for (let i = 0; i < G.s.jars.length; i++) if (G.s.jars[i].c.length) burst(i, G.s.jars[i].c[0]);
    let doubled = false;
    const last = G.n >= LEVELS.length;
    const after = (next) => {
      Ads.levelFinished(G.n).then(() => {
        if (next && !last) startLevel(G.n + 1);
        else { viewChapter = Math.floor((Math.min(save.unlocked, LEVELS.length) - 1) / PER_CHAPTER); renderMenu(); show('menu'); if (last && next) toast(t('allDone')); }
      });
    };
    openModal({
      title: T.winTitles[Math.floor(Math.random() * T.winTitles.length)],
      stars, text: t('winText', { c: coins }),
      extra: coins ? t('double') : null,
      alt: t('levels'), main: last ? t('levels') : t('next'),
      onMain: () => after(true), onAlt: () => after(false),
      onExtra: async () => {
        if (doubled) return;
        const ok = await Ads.showRewarded();
        if (!ok) { toast(t('rewardFail')); return; }
        doubled = true; save.coins += coins; persist(); SFX.coin();
        $('modal-text').innerHTML = t('winText', { c: coins * 2 });
        $('modal-extra').classList.add('hidden');
      },
    });
  }

  function stuck() {
    openModal({
      title: t('stuckTitle'), stars: null, text: t('stuckText'),
      extra: G.usedJar ? null : t('addJar'),
      alt: t('retry'), main: t('undoFree'),
      onMain: () => { undo(); },
      onAlt: () => startLevel(G.n),
      onExtra: async () => {
        closeModal();
        const ok = await Ads.showRewarded();
        if (!ok) { toast(t('rewardFail')); stuck(); return; }
        addJar(); renderBoosters();
      },
    });
  }

  function outOfMoves() {
    SFX.err();
    openModal({
      title: t('outTitle'), stars: null, text: t('outText'),
      extra: t('more5'),
      alt: t('retry'), main: t('undoFree'),
      onMain: () => { undo(); },
      onAlt: () => startLevel(G.n),
      onExtra: async () => {
        closeModal();
        const ok = await Ads.showRewarded();
        if (!ok) { toast(t('rewardFail')); outOfMoves(); return; }
        G.limit += 5; updateHud(); SFX.coin();
      },
    });
  }

  function leaveLevel() {
    SFX.click(); G.over = true; session++;
    viewChapter = Math.floor((G.n - 1) / PER_CHAPTER); renderMenu(); show('menu');
  }
  function requestLeave() {
    if (window.Retention.isOpen()) return;
    if (G.over || G.moves === 0) leaveLevel();
    else window.Retention.confirm({ onYes: leaveLevel });
  }
  $('back').onclick = requestLeave;
  $('restart').onclick = () => {
    if (window.Retention.isOpen()) return;
    const restart = () => { SFX.click(); startLevel(G.n); };
    if (G.over || G.moves === 0) restart();
    else window.Retention.confirm({ title: ru ? 'Начать заново?' : 'Restart level?', yes: t('retry'), onYes: restart });
  };

  // ---------- tips ----------
  function showTip(kind) {
    const map = { tint: ['tipTintT', 'tipTint'], limit: ['tipLimitT', 'tipLimit'], sleep: ['tipSleepT', 'tipSleep'], leaf: ['tipLeafT', 'tipLeaf'], tall: ['tipTallT', 'tipTall'], boost: ['tipBoostT', 'tipBoost'] };
    $('tip-title').textContent = t(map[kind][0]);
    $('tip-text').textContent = t(map[kind][1]);
    tipKind = kind;
    $('tip').classList.remove('hidden');
    save.tips[kind] = 1; persist();
  }
  let tipKind = null;
  $('tip-ok').onclick = () => { SFX.click(); $('tip').classList.add('hidden'); tipKind = null; };
  const tipCanvas = $('tip-pic'), tx = tipCanvas.getContext('2d');
  function drawTip(time) {
    if (!tipKind) return;
    const W = 300, H = 150;
    tx.clearRect(0, 0, W, H);
    if (tipKind === 'sleep') {
      A.firefly(tx, 0, 80, 80, 26, { t: time, sleeping: true });
      tx.fillStyle = '#ffe14d'; tx.font = '900 34px Nunito, sans-serif'; tx.textAlign = 'center'; tx.fillText('→', 150, 92);
      A.firefly(tx, 3, 220, 80, 26, { t: time, phase: 1 });
    } else if (tipKind === 'leaf') {
      const w = 60, h = 110, x = 120, y = 22;
      A.jarBack(tx, x, y, w, h); A.jarFront(tx, x, y, w, h);
      A.leaf(tx, x, y, w, h, 1, time, 0);
    } else if (tipKind === 'tint') {
      const w = 52, h = 100, x = 124, y = 14;
      A.jarBack(tx, x, y, w, h);
      for (let k = 0; k < 2; k++) A.firefly(tx, 3, x + w / 2, y + h - 18 - k * 26, 11, { t: time, phase: k });
      A.jarFront(tx, x, y, w, h); A.tint(tx, x, y, w, h, 3, time);
      A.firefly(tx, 0, 60, 70, 14, { t: time, phase: 2 });
      tx.strokeStyle = '#ff4a55'; tx.lineWidth = 5; tx.lineCap = 'round';
      tx.beginPath(); tx.moveTo(45, 55); tx.lineTo(75, 85); tx.moveTo(75, 55); tx.lineTo(45, 85); tx.stroke();
      A.firefly(tx, 3, 240, 70, 14, { t: time, phase: 3 });
    } else if (tipKind === 'limit') {
      tx.fillStyle = '#ffe14d'; tx.font = '900 64px Nunito, sans-serif'; tx.textAlign = 'center';
      const n = 5 - Math.floor(time % 5);
      tx.fillText(String(n), 150, 100);
      tx.font = '800 18px Nunito, sans-serif'; tx.fillStyle = '#f4f1ff'; tx.fillText(t('movesLeft'), 150, 132);
    } else if (tipKind === 'tall') {
      const w = 44, h = 132, x = 128, y = 12;
      A.jarBack(tx, x, y, w, h, 2, 0.8);
      for (let k = 0; k < 5; k++) A.firefly(tx, 2, x + w / 2, y + h - 16 - k * 22.5, 10, { t: time, phase: k });
      A.jarFront(tx, x, y, w, h); A.lid(tx, x, y, w, 1);
    } else {
      ['undo', 'hint', 'jar'].forEach((k, i) => {
        tx.save(); tx.translate(55 + i * 95, 40);
        tx.fillStyle = 'rgba(160,150,255,.25)'; A.roundRect(tx, -32, -10, 64, 64, 16); tx.fill();
        tx.restore();
      });
      tx.fillStyle = '#f4f1ff'; tx.font = '900 30px Nunito, sans-serif'; tx.textAlign = 'center';
      ['↶', '💡', '+'].forEach((s, i) => tx.fillText(s, 55 + i * 95, 84));
    }
  }

  // ---------- settings ----------
  function renderSettings() {
    window.Retention.toggle($('set-sound'), 'sound', save.sound);
    const na = $('set-noads');
    na.textContent = Ads.noAds ? t('noAdsDone') : t('noAds') + (Ads.price ? ' · ' + Ads.price : '');
    na.disabled = Ads.noAds;
    $('set-privacy').classList.toggle('hidden', !Ads.hasPrivacySettings());
    $('set-restore').classList.toggle('hidden', !Ads.canBuy());
  }
  $('settings').onclick = () => { SFX.click(); renderSettings(); $('settings-modal').classList.remove('hidden'); };
  $('set-close').onclick = () => { SFX.click(); $('settings-modal').classList.add('hidden'); };
  $('set-sound').onclick = () => { save.sound = !save.sound; persist(); renderSettings(); SFX.click(); };
  $('set-noads').onclick = async () => {
    const r = await Ads.buyRemoveAds();
    if (r === 'unavailable' || r === 'failed') toast(t('buyFail'));
  };
  $('set-restore').onclick = () => Ads.restore();
  $('set-privacy').onclick = () => Ads.privacySettings();
  Ads.onChange(() => { renderSettings(); if (Ads.noAds) toast(t('thanks')); });

  // ---------- drawing ----------
  function drawBoard(time) {
    const lay = G.lay; if (!lay || !G.s) return;
    bx.setTransform(1, 0, 0, 1, 0, 0);
    bx.clearRect(0, 0, board.width, board.height);
    bx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = G.s, ir = lay.ir;
    const sealedN = L.sealedCount(s);
    // which slots are still being flown into
    const pending = new Set();
    for (const f of G.flights) if (time < f.t0 + f.dur) pending.add(f.jar + ':' + f.slot);
    // possible targets for the selection
    const targets = new Set();
    if (G.sel >= 0) for (let i = 0; i < s.jars.length; i++) if (L.moveCount(s, G.sel, i, sealedN)) targets.add(i);

    drawShelves(time);
    const party = G.party;
    for (let i = 0; i < s.jars.length; i++) {
      const J = s.jars[i];
      let { x, y, w, h } = lay.jars[i];
      if (G.sel === i) y -= ir * 0.45 * Math.min(1, (time - G.selT) / 0.12);
      bx.save();
      const sh = G.shakes[i];
      if (sh && time - sh < 0.35) x += Math.sin((time - sh) * 60) * 5 * (1 - (time - sh) / 0.35);
      const born = G.born[i];
      if (born && time - born < 0.5) { const k = (time - born) / 0.5; bx.globalAlpha = k; y += (1 - k) * 30; }
      const sealed = L.isSealed(s, i);
      const sealT = G.seals[i];
      let lidK = 1, glowA = 0;
      if (sealed) {
        lidK = sealT ? Math.max(0, Math.min(1, (time - sealT) / 0.35)) : 1;
        glowA = (sealT && time < sealT) ? 0 : 0.7 + 0.3 * Math.sin(time * 2 + i);
      }
      A.jarBack(bx, x, y, w, h, sealed ? J.c[0] : null, glowA);
      const lifted = G.sel === i ? L.topRun(J) : 0;
      const lift = lifted ? liftOffset(i) : 0;
      for (let k = 0; k < J.c.length; k++) {
        if (pending.has(i + ':' + k) || party) continue;
        const p = slotPos(i, k);
        let px = x + w / 2, py = p.y + (y - lay.jars[i].y);
        const runIdx = J.c.length - 1 - k;
        const isLift = runIdx < lifted;
        if (isLift) py += -lift + Math.sin(time * 5) * 2.5;
        A.firefly(bx, J.c[k], px, py, ir, { t: time, phase: i * 1.7 + k * 0.9, sleeping: J.h[k], lifted: isLift, flap: isLift, happy: sealed });
      }
      A.jarFront(bx, x, y, w, h, { selected: G.sel === i, target: targets.has(i) });
      if (J.t != null && !sealed) A.tint(bx, x, y, w, h, J.t, time);
      if (sealed && !party) A.lid(bx, x, y, w, lidK);
      else if (sealed && party) {
        const k = Math.min(1, (time - party.t0) / 0.5);
        bx.save(); bx.globalAlpha = 1 - k; bx.translate(0, -k * ir * 3); A.lid(bx, x, y, w, 1); bx.restore();
      }
      if (sealT && time > sealT && time < sealT + 1) sealFx(x, y, w, h, J.c[0], (time - sealT));
      const locked = L.isLocked(s, i, sealedN);
      if (locked) A.leaf(bx, x, y, w, h, J.lock - sealedN, time, 0);
      else if (G.leaves[i] && time < G.leaves[i] + 0.9) {
        const k = Math.max(0, (time - G.leaves[i]) / 0.9);
        A.leaf(bx, x, y, w, h, 0, time, k);
      }
      bx.restore();
    }
    // hint arrow
    if (G.hint && G.hint.a < lay.jars.length && G.hint.b < lay.jars.length) {
      const a = lay.jars[G.hint.a], b = lay.jars[G.hint.b];
      const ax = a.x + a.w / 2, ay = a.y - ir * 0.6, bxx = b.x + b.w / 2, by = b.y - ir * 0.6;
      const pulse = 0.6 + 0.4 * Math.sin(time * 6);
      const midY = Math.min(ay, by) - ir * 2.2;
      bx.save();
      bx.strokeStyle = 'rgba(255,225,77,' + pulse.toFixed(2) + ')';
      bx.lineWidth = 5; bx.lineCap = 'round'; bx.setLineDash([2, 11]);
      bx.beginPath(); bx.moveTo(ax, ay); bx.quadraticCurveTo((ax + bxx) / 2, midY, bxx, by - ir * 0.4); bx.stroke();
      bx.setLineDash([]);
      bx.fillStyle = 'rgba(255,225,77,' + pulse.toFixed(2) + ')';
      bx.beginPath(); bx.moveTo(bxx, by + 2); bx.lineTo(bxx - 10, by - 14); bx.lineTo(bxx + 10, by - 14); bx.fill();
      // pointing glow ring on the source jar
      bx.strokeStyle = 'rgba(255,225,77,' + (pulse * 0.8).toFixed(2) + ')'; bx.lineWidth = 3;
      A.roundRect(bx, a.x - 5, a.y - 8, a.w + 10, a.h + 14, 14); bx.stroke();
      bx.restore();
    }
    // flying fireflies
    G.flights = G.flights.filter((f) => {
      const k = (time - f.t0) / f.dur;
      if (k >= 1) { if (!f.landed) { f.landed = true; SFX.drop(f.c); } return false; }
      if (k < 0) {
        A.firefly(bx, f.c, f.x0, f.y0, ir, { t: time, lifted: true, flap: true });
        return true;
      }
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const cx = (f.x0 + f.x1) / 2, cy = Math.min(f.y0, f.y1) - ir * 2.5;
      const x = (1 - e) * (1 - e) * f.x0 + 2 * (1 - e) * e * cx + e * e * f.x1;
      const y = (1 - e) * (1 - e) * f.y0 + 2 * (1 - e) * e * cy + e * e * f.y1;
      A.firefly(bx, f.c, x, y, ir, { t: time, lifted: true, flap: true, tilt: (f.x1 - f.x0) * 0.002 * (1 - 2 * e) });
      return true;
    });
    if (party) {
      for (const f of party.fl) {
        const k = (time - f.t0) / f.dur;
        if (k > 1) continue;
        let x = f.x0, y = f.y0;
        if (k > 0) {
          const e = k * k * (3 - 2 * k);
          x = (1 - e) * (1 - e) * f.x0 + 2 * (1 - e) * e * f.cx + e * e * f.x1;
          y = (1 - e) * (1 - e) * f.y0 + 2 * (1 - e) * e * f.cy + e * e * f.y1;
          if (Math.random() < 0.3) G.parts.push({ x, y, vx: 0, vy: 20, t0: time, life: 0.6, c: f.c, r: 1.5 + Math.random() * 1.5 });
        }
        A.firefly(bx, f.c, x, y, ir * (1 - Math.max(0, k) * 0.3), { t: time, phase: f.ph, flap: k > 0, lifted: true, happy: true, tilt: Math.sin(time * 6 + f.ph) * 0.2 });
      }
    }
    // sparkles
    G.parts = G.parts.filter((p) => {
      const age = time - p.t0;
      if (age > p.life) return false;
      const k = age / p.life;
      const x = p.x + p.vx * age, y = p.y + p.vy * age + 120 * age * age;
      const C = A.COLORS[p.c];
      bx.fillStyle = A.hexA(C.glow, 1 - k);
      bx.beginPath(); bx.arc(x, y, p.r * (1 - k * 0.5), 0, Math.PI * 2); bx.fill();
      bx.fillStyle = A.hexA('#ffffff', (1 - k) * 0.8);
      bx.beginPath(); bx.arc(x, y, p.r * 0.4, 0, Math.PI * 2); bx.fill();
      return true;
    });
  }

  // Light burst when a jar closes.
  function sealFx(x, y, w, h, c, age) {
    const C = A.COLORS[c];
    const cx = x + w / 2, cy = y + h * 0.4;
    bx.save();
    bx.globalCompositeOperation = 'lighter';
    const a = Math.sin(Math.min(1, age) * Math.PI);
    // rays
    bx.translate(cx, cy);
    bx.rotate(age * 0.8);
    for (let k = 0; k < 10; k++) {
      bx.rotate(Math.PI / 5);
      const g = bx.createLinearGradient(0, 0, 0, -h * 1.1);
      g.addColorStop(0, A.hexA(C.glow, 0.45 * a)); g.addColorStop(1, A.hexA(C.glow, 0));
      bx.fillStyle = g;
      bx.beginPath(); bx.moveTo(-w * 0.06, 0); bx.lineTo(-w * 0.2, -h * 1.1); bx.lineTo(w * 0.2, -h * 1.1); bx.lineTo(w * 0.06, 0); bx.fill();
    }
    bx.restore();
    // ring
    bx.save();
    bx.strokeStyle = A.hexA(C.glow, (1 - age) * 0.9);
    bx.lineWidth = 4 * (1 - age) + 1;
    bx.beginPath(); bx.arc(cx, cy, w * 0.5 + age * w * 1.6, 0, Math.PI * 2); bx.stroke();
    bx.restore();
  }

  // Wooden shelves the jars stand on.
  function drawShelves(time) {
    const lay = G.lay, rows = {};
    lay.jars.forEach((j, i) => { const k = Math.round(j.y); (rows[k] = rows[k] || []).push(j); });
    for (const k in rows) {
      const r = rows[k];
      const x0 = Math.min(...r.map((j) => j.x)) - lay.jw * 0.45, x1 = Math.max(...r.map((j) => j.x + j.w)) + lay.jw * 0.45;
      const y = r[0].y + r[0].h - 2, th = Math.max(10, lay.jw * 0.2);
      // shadow
      bx.fillStyle = 'rgba(0,0,0,0.35)';
      A.roundRect(bx, x0 + 4, y + th * 0.6, x1 - x0 - 8, th * 0.9, th * 0.4); bx.fill();
      // plank
      const g = bx.createLinearGradient(0, y, 0, y + th);
      g.addColorStop(0, '#c98a52'); g.addColorStop(0.35, '#a8693a'); g.addColorStop(1, '#6d3f1f');
      bx.fillStyle = g;
      A.roundRect(bx, x0, y, x1 - x0, th, th * 0.35); bx.fill();
      bx.fillStyle = 'rgba(255,220,170,0.35)';
      bx.fillRect(x0 + th * 0.35, y + 1, x1 - x0 - th * 0.7, 2);
      // wood grain
      bx.strokeStyle = 'rgba(80,40,15,0.25)'; bx.lineWidth = 1;
      for (let q = 0; q < 3; q++) { bx.beginPath(); bx.moveTo(x0 + 10 + q * 37, y + th * (0.45 + q * 0.12)); bx.lineTo(x1 - 20 - q * 23, y + th * (0.45 + q * 0.12)); bx.stroke(); }
      // brackets
      bx.fillStyle = '#4a2a14';
      for (const bxp of [x0 + th * 0.8, x1 - th * 0.8]) { bx.beginPath(); bx.moveTo(bxp - th * 0.3, y + th); bx.lineTo(bxp + th * 0.3, y + th); bx.lineTo(bxp, y + th * 2); bx.fill(); }
      // glow pools of the jars on the plank
      bx.save(); bx.globalCompositeOperation = 'lighter';
      r.forEach((j) => {
        const i = lay.jars.indexOf(j), J = G.s.jars[i];
        if (!J || !J.c.length) return;
        const C = A.COLORS[J.c[J.c.length - 1]];
        const gg = bx.createRadialGradient(j.x + j.w / 2, y + 2, 1, j.x + j.w / 2, y + 2, j.w * 0.9);
        gg.addColorStop(0, A.hexA(C.glow, L.isSealed(G.s, i) ? 0.5 : 0.22)); gg.addColorStop(1, A.hexA(C.glow, 0));
        bx.fillStyle = gg; bx.fillRect(j.x - j.w, y - 4, j.w * 3, th + 6);
      });
      bx.restore();
    }
  }

  function frame() {
    const time = now();
    drawSky(time);
    if ($('game').classList.contains('active')) drawBoard(time);
    drawTip(time);
    requestAnimationFrame(frame);
  }

  // ---------- daily reward, Android Back, Play rating ----------
  const isOpen = (id) => !$(id).classList.contains('hidden');
  window.Retention.init({
    key: 'glowjar', lang: ru ? 'ru' : 'en', rewards: [20, 25, 30, 40, 50, 60, 120],
    music: { bpm: 70, root: 57, scale: 'minor', chords: [0, 5, 2, 6], lead: 'sine', leadVol: 0.05, density: 0.4, bright: 2200 },
    cardClass: 'card', ribbonClass: 'ribbon', toggles: true,
    theme: { card: '#2a1f6e', text: '#f4f1ff', sub: '#c4bcff', accent: '#ffe14d', accentText: '#3a2500', good: '#3fcf7a', tile: 'rgba(255,255,255,.1)' },
    ready: () => save.unlocked > 1,
    grant: (n) => { save.coins += n; persist(); updateCoins(); SFX.coin(); },
    store: Ads && { canBuy: () => Ads.canBuy(), packs: () => Ads.coinPacks(), buy: (id) => Ads.buyCoins(id), onCoins: (fn) => Ads.onCoins(fn) },
    showRewarded: () => Ads.showRewarded(), toast,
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
  [[SFX, 'drop', 'tap'], [SFX, 'seal', 'good'], [SFX, 'win', 'big'], [SFX, 'err', 'bad']].forEach(([o, k, kind]) => {
    const f = o[k]; if (typeof f === 'function') o[k] = function () { window.Retention.buzz(kind); return f.apply(this, arguments); };
  });

  // ---------- start ----------
  buildSky();
  renderMenu();
  show('menu');
  requestAnimationFrame(frame);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (G.s) layout(); });

  // hooks for automated checks and screenshots
  window.__glow = { G, startLevel, tap, save, solve: () => L.solve(G.s), win: () => win(), stuck: () => stuck(), showTip, openShop, renderMenu };
  if (qs.get('level')) startLevel(+qs.get('level'));
})();
