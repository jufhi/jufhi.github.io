/* Retention helpers shared by Spinlet Games titles (one copy per game, configured in game.js):
   - Daily reward: a 7-day streak calendar, the reward can be doubled with a rewarded video.
   - Android Back button: the game decides (pause, close a window, leave a level);
     on the main menu the app is sent to the background instead of being killed.
   - Google Play in-app review: asked after the Nth win (Google decides whether to show it).
   - Background music: a soft generated loop (no files), its own on/off setting, quiet during ads.
   - Vibration: short haptic taps through @capacitor/haptics (falls back to navigator.vibrate).
   Native parts use @capacitor/app and @capacitor-community/in-app-review when present and do
   nothing in a browser. Everything fails soft. */
(function (root) {
  'use strict';
  const cap = root.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const plugins = (native && cap.Plugins) || {};

  const TXT = {
    ru: {
      title: 'Ежедневная награда', day: 'День {n}', claim: 'Забрать', double: '×2 за видео',
      note: 'Заходите каждый день: на 7-й день большой приз!', restart: 'Серия прервалась, начинаем с первого дня.',
      noVideo: 'Видео не досмотрено, вот обычная награда', got: '+{n}',
      exitTitle: 'Выйти из уровня?', exitText: 'Прогресс этого уровня не сохранится.', exitYes: 'Выйти', exitNo: 'Играть дальше',
      chestTitle: 'Звёздный сундук', chestMore: 'Ещё {n}★ до сундука', chestText: 'Вы собрали {n}★! Внутри:', open: 'Открыть',
      shop: 'Монеты', best: 'Выгодно', thanks: 'Спасибо! +{n}', buyFail: 'Покупка не прошла', close: 'Закрыть', loading: '…',
      musicOn: 'Музыка: вкл', musicOff: 'Музыка: выкл', vibroOn: 'Вибрация: вкл', vibroOff: 'Вибрация: выкл',
    },
    en: {
      title: 'Daily reward', day: 'Day {n}', claim: 'Claim', double: '×2 with a video',
      note: 'Come back every day: day 7 has a big prize!', restart: 'Your streak was broken, back to day 1.',
      noVideo: 'The video didn’t finish, here is the normal reward', got: '+{n}',
      exitTitle: 'Leave this level?', exitText: 'Progress on this level will be lost.', exitYes: 'Leave', exitNo: 'Keep playing',
      chestTitle: 'Star chest', chestMore: '{n} more ★ to the chest', chestText: 'You collected {n}★! Inside:', open: 'Open',
      shop: 'Coins', best: 'Best value', thanks: 'Thank you! +{n}', buyFail: 'The purchase didn’t go through', close: 'Close', loading: '…',
      musicOn: 'Music: on', musicOff: 'Music: off', vibroOn: 'Vibration: on', vibroOff: 'Vibration: off',
    },
  };
  const COIN = '<svg viewBox="0 0 24 24" class="rt-coin"><circle cx="12" cy="12" r="10" fill="#f4b528"/><circle cx="12" cy="12" r="7.2" fill="#ffd44a"/><path d="M12 7.5v9M9.5 9.5h4a1.6 1.6 0 010 3.2h-3a1.6 1.6 0 000 3.2h4" fill="none" stroke="#c98a0c" stroke-width="1.7" stroke-linecap="round"/></svg>';
  const VIDEO = '<svg viewBox="0 0 24 24" class="rt-ico"><rect x="2.5" y="5" width="19" height="14" rx="3.5" fill="currentColor" opacity=".25"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg>';

  let cfg = null, T = TXT.en, st = { last: '', streak: 0, wins: 0, asked: 0, music: true, vibro: true }, dailyShown = false;
  const stack = []; // open windows, topmost last: { el, onBack }

  function key() { return cfg.key + '.retention'; }
  function load() { try { Object.assign(st, JSON.parse(localStorage.getItem(key()) || '{}')); } catch (e) { /* fresh */ } }
  function persist() { try { localStorage.setItem(key(), JSON.stringify(st)); } catch (e) { /* ignore */ } }
  const tx = (k, v) => String(T[k]).replace(/\{(\w+)\}/g, (_, x) => (v && v[x] != null ? v[x] : ''));
  function dayStr(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function today() { return dayStr(new Date()); }
  function yesterday() { const d = new Date(); d.setDate(d.getDate() - 1); return dayStr(d); }

  function injectCss() {
    const th = Object.assign({ card: '#ffffff', text: '#1d2b45', sub: '#5d6b85', accent: '#ffc83d', accentText: '#5a3500', good: '#3fbf5a', goodText: '#ffffff', tile: 'rgba(0,0,0,.06)', back: 'rgba(8,16,36,.62)' }, cfg.theme || {});
    const s = document.createElement('style');
    s.textContent = `
.rt-ov{position:fixed;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;padding:16px;background:${th.back};animation:rt-fade .2s ease}
.rt-card{width:100%;max-width:360px;background:${th.card};color:${th.text};border-radius:24px;padding:22px 18px 18px;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.35);animation:rt-pop .32s cubic-bezier(.2,1.4,.4,1)}
.rt-card h3{margin:0 0 4px;font-size:1.45rem;font-weight:900}
.rt-sub{color:${th.sub};font-size:.92rem;margin:0 0 14px;line-height:1.3}
.rt-days{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px}
.rt-day{position:relative;border-radius:14px;padding:8px 2px 6px;background:${th.tile};font-weight:800;font-size:.72rem;display:flex;flex-direction:column;align-items:center;gap:3px}
.rt-day b{font-size:.95rem}
.rt-day .rt-coin{width:26px;height:26px}
.rt-day.big{grid-column:span 2}
.rt-day.big .rt-coin{width:34px;height:34px}
.rt-day.done{opacity:.55}
.rt-day.done::after{content:'✓';position:absolute;right:6px;top:3px;color:${th.good};font-size:1rem;font-weight:900}
.rt-day.today{background:${th.accent};color:${th.accentText};box-shadow:0 0 0 3px rgba(255,255,255,.7),0 6px 16px rgba(0,0,0,.2);animation:rt-pulse 1.4s ease-in-out infinite}
.rt-btns{display:flex;flex-direction:column;gap:8px}
.rt-btn{font:inherit;font-weight:900;font-size:1.05rem;border:0;border-radius:16px;padding:13px 14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 4px 0 rgba(0,0,0,.18)}
.rt-btn:active{transform:translateY(2px);box-shadow:0 2px 0 rgba(0,0,0,.18)}
.rt-btn:disabled{opacity:.6}
.rt-good{background:${th.good};color:${th.goodText}}
.rt-main{background:${th.accent};color:${th.accentText}}
.rt-plain{background:${th.tile};color:${th.text};box-shadow:none}
.rt-ico{width:24px;height:24px}
.rt-coin{width:20px;height:20px;flex:none}
.rt-row{display:flex;gap:8px}.rt-row .rt-btn{flex:1}
.rt-chest{position:relative;flex:none;width:40px;height:40px;border:0;border-radius:50%;padding:0;cursor:pointer;background:rgba(0,0,0,.22);display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 2px rgba(255,255,255,.25)}
.rt-chest svg{width:27px;height:27px}
.rt-chest i{position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);font-style:normal;font-size:.62rem;font-weight:900;white-space:nowrap;padding:1px 5px;border-radius:7px;background:${th.card};color:${th.text};box-shadow:0 1px 3px rgba(0,0,0,.3)}
.rt-chest.ready{background:${th.accent};animation:rt-pulse 1.1s ease-in-out infinite}
.rt-chest.ready i{background:${th.good};color:${th.goodText}}
.rt-bigchest{width:110px;height:110px;margin:4px auto 6px;display:block;animation:rt-pulse 1.4s ease-in-out infinite}
.rt-gain{display:flex;align-items:center;justify-content:center;gap:6px;font-size:1.6rem;font-weight:900;margin-bottom:14px}.rt-gain .rt-coin{width:30px;height:30px}
.rt-packs{display:flex;flex-direction:column;gap:8px;margin:6px 0 14px}
.rt-pack{position:relative;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 12px;border-radius:16px;background:${th.tile}}
.rt-pack .rt-stack{display:flex;width:58px;justify-content:center}.rt-pack .rt-stack .rt-coin{width:26px;height:26px;margin-left:-9px}
.rt-pack b{flex:1;text-align:left;font-size:1.25rem;font-weight:900}
.rt-pack .rt-btn{min-width:104px;padding:10px 12px;font-size:1rem}
.rt-tag{position:absolute;left:10px;top:-8px;background:${th.good};color:${th.goodText};font-size:.68rem;font-weight:900;padding:2px 8px;border-radius:8px}
@keyframes rt-fade{from{opacity:0}}
@keyframes rt-pop{from{transform:scale(.7);opacity:0}}
@keyframes rt-pulse{50%{transform:scale(1.06)}}`;
    document.head.appendChild(s);
  }

  function open(html, onBack) {
    const el = document.createElement('div');
    el.className = 'rt-ov';
    el.innerHTML = '<div class="rt-card">' + html + '</div>';
    document.body.appendChild(el);
    const w = { el, onBack };
    stack.push(w);
    return w;
  }
  function close(w) {
    const i = stack.indexOf(w);
    if (i >= 0) stack.splice(i, 1);
    w.el.remove();
    if (!stack.length && cfg.onClose) { try { cfg.onClose(); } catch (e) { /* ignore */ } }
  }

  // ---------- daily reward ----------
  function rewardFor(day) { return cfg.rewards[(day - 1) % cfg.rewards.length]; }
  function dailyDue() { return !!cfg && st.last !== today(); }

  // Shows the daily reward window if today's reward was not taken yet. Returns true if shown.
  function daily() {
    if (!dailyDue() || dailyShown || stack.length) return false;
    if (cfg.ready && !cfg.ready()) return false;
    dailyShown = true;
    const cont = st.last === yesterday();
    const day = cont ? (st.streak % 7) + 1 : 1;
    const broke = !cont && st.streak > 1 && st.last;
    const coin = cfg.coinHtml || COIN;
    let tiles = '';
    for (let d = 1; d <= 7; d++) {
      const cls = d < day ? ' done' : d === day ? ' today' : '';
      tiles += '<div class="rt-day' + cls + (d === 7 ? ' big' : '') + '">' + tx('day', { n: d }) + coin + '<b>' + rewardFor(d) + '</b></div>';
    }
    const amount = rewardFor(day);
    const canVideo = !!cfg.showRewarded;
    const w = open('<h3>' + tx('title') + '</h3><p class="rt-sub">' + (broke ? tx('restart') : tx('note')) + '</p>' +
      '<div class="rt-days">' + tiles + '</div><div class="rt-btns">' +
      (canVideo ? '<button class="rt-btn rt-good" data-a="double">' + VIDEO + tx('double') + ' · ' + coin + (amount * 2) + '</button>' : '') +
      '<button class="rt-btn ' + (canVideo ? 'rt-plain' : 'rt-main') + '" data-a="claim">' + tx('claim') + ' · ' + coin + amount + '</button></div>', () => finish(1));
    let done = false;
    function finish(mult) {
      if (done) return;
      done = true;
      st.last = today(); st.streak = day; persist();
      close(w);
      try { cfg.grant(amount * mult, day); } catch (e) { /* ignore */ }
    }
    w.el.querySelector('[data-a="claim"]').onclick = () => finish(1);
    const dbl = w.el.querySelector('[data-a="double"]');
    if (dbl) dbl.onclick = async () => {
      dbl.disabled = true;
      w.el.style.visibility = 'hidden';
      let ok = false;
      try { ok = await cfg.showRewarded(); } catch (e) { ok = false; }
      w.el.style.visibility = '';
      if (!ok && cfg.toast) cfg.toast(tx('noVideo'));
      finish(ok ? 2 : 1);
    };
    return true;
  }

  // ---------- confirm window (used for "leave the level?") ----------
  function confirm(o) {
    o = o || {};
    const w = open('<h3>' + (o.title || tx('exitTitle')) + '</h3><p class="rt-sub">' + (o.text || tx('exitText')) + '</p>' +
      '<div class="rt-row"><button class="rt-btn rt-plain" data-a="yes">' + (o.yes || tx('exitYes')) + '</button>' +
      '<button class="rt-btn rt-good" data-a="no">' + (o.no || tx('exitNo')) + '</button></div>', () => { close(w); if (o.onNo) o.onNo(); });
    w.el.querySelector('[data-a="yes"]').onclick = () => { close(w); if (o.onYes) o.onYes(); };
    w.el.querySelector('[data-a="no"]').onclick = () => { close(w); if (o.onNo) o.onNo(); };
    return w;
  }

  // ---------- Android Back ----------
  function back() {
    if (stack.length) { const w = stack[stack.length - 1]; if (w.onBack) w.onBack(); else close(w); return true; }
    let handled = false;
    try { handled = !!(cfg && cfg.onBack && cfg.onBack()); } catch (e) { handled = true; }
    if (!handled && plugins.App) {
      // On the main menu: leave the app but keep it alive, like the Home button.
      try { if (plugins.App.minimizeApp) plugins.App.minimizeApp(); else plugins.App.exitApp(); } catch (e) { /* ignore */ }
    }
    return handled;
  }

  // ---------- in-app review ----------
  // Call after every win. Asks for a Play rating after cfg.reviewAt wins, once more much later.
  function win() {
    if (!cfg) return;
    st.wins = (st.wins || 0) + 1;
    const at = [cfg.reviewAt || 10, (cfg.reviewAt || 10) * 4];
    let ask = false;
    if (st.asked < at.length && st.wins >= at[st.asked]) { st.asked++; ask = true; }
    persist();
    if (ask) setTimeout(review, cfg.reviewDelay == null ? 1500 : cfg.reviewDelay);
  }
  function review() {
    const R = plugins.InAppReview;
    if (!R || !R.requestReview) return false;
    try { R.requestReview().catch(() => {}); } catch (e) { /* ignore */ }
    return true;
  }

  // ---------- star chest: a reward for every N stars collected on levels ----------
  const CHEST_SVG = '<svg viewBox="0 0 48 48"><path d="M6 20h36v20a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="#b8702f" stroke="#5a3210" stroke-width="2.4" stroke-linejoin="round"/><path d="M6 20c0-7 5-12 12-12h12c7 0 12 5 12 12z" fill="#d98a3a" stroke="#5a3210" stroke-width="2.4" stroke-linejoin="round"/><path d="M6 24h36" stroke="#ffcf3a" stroke-width="3.5"/><rect x="20" y="19" width="8" height="10" rx="2" fill="#ffcf3a" stroke="#5a3210" stroke-width="2"/><path d="M14 9v34M34 9v34" stroke="#ffcf3a" stroke-width="2.6" opacity=".85"/></svg>';
  let chestEl = null, chestTotal = 0;
  function chestEvery() { return (cfg && cfg.chestEvery) || 30; }
  function chestReward(k) { return Math.min(300, 100 + 25 * k) * ((cfg && cfg.chestScale) || 1); }
  // Call when the menu is shown: total = all stars earned, box = where the chest button lives.
  function starChest(total, box, before) {
    if (!cfg || !box) return;
    chestTotal = total;
    if (!chestEl || !chestEl.isConnected) {
      chestEl = document.createElement('button');
      chestEl.className = 'rt-chest';
      chestEl.setAttribute('aria-label', T.chestTitle);
      chestEl.onclick = openChest;
      if (before) box.insertBefore(chestEl, before); else box.appendChild(chestEl);
    }
    const got = st.chests || 0, need = (got + 1) * chestEvery();
    const ready = total >= need;
    chestEl.classList.toggle('ready', ready);
    chestEl.innerHTML = CHEST_SVG + '<i>' + (ready ? '!' : (total - got * chestEvery()) + '/' + chestEvery() + '★') + '</i>';
  }
  function openChest() {
    if (stack.length) return;
    const got = st.chests || 0, need = (got + 1) * chestEvery();
    if (chestTotal < need) { if (cfg.toast) cfg.toast(tx('chestMore', { n: need - chestTotal })); buzz('tap'); return; }
    const amount = chestReward(got), coin = cfg.coinHtml || COIN, canVideo = !!cfg.showRewarded;
    buzz('good');
    const w = open('<h3>' + tx('chestTitle') + '</h3><p class="rt-sub">' + tx('chestText', { n: need }) + '</p>' + CHEST_SVG.replace('<svg ', '<svg class="rt-bigchest" ') +
      '<div class="rt-gain">' + coin + '+' + amount + '</div><div class="rt-btns">' +
      (canVideo ? '<button class="rt-btn rt-good" data-a="double">' + VIDEO + tx('double') + ' · ' + coin + (amount * 2) + '</button>' : '') +
      '<button class="rt-btn ' + (canVideo ? 'rt-plain' : 'rt-main') + '" data-a="open">' + tx('open') + '</button></div>', () => take(1));
    let done = false;
    function take(mult) {
      if (done) return;
      done = true;
      st.chests = got + 1; persist();
      close(w);
      try { cfg.grant(amount * mult, 0); } catch (e) { /* ignore */ }
      buzz('big');
      if (chestEl) starChest(chestTotal, chestEl.parentNode);
    }
    w.el.querySelector('[data-a="open"]').onclick = () => take(1);
    const dbl = w.el.querySelector('[data-a="double"]');
    if (dbl) dbl.onclick = async () => {
      dbl.disabled = true; w.el.style.visibility = 'hidden';
      let ok = false;
      try { ok = await cfg.showRewarded(); } catch (e) { ok = false; }
      w.el.style.visibility = '';
      if (!ok && cfg.toast) cfg.toast(tx('noVideo'));
      take(ok ? 2 : 1);
    };
  }

  // ---------- coin shop (real-money packs, Google Play only) ----------
  function canShop() { try { return !!(cfg && cfg.store && cfg.store.canBuy()); } catch (e) { return false; } }
  function coinShop() {
    if (!canShop() || stack.length) return false;
    const coin = cfg.coinHtml || COIN;
    const packs = cfg.store.packs();
    let rows = '';
    packs.forEach((p, i) => {
      rows += '<div class="rt-pack">' + (i === packs.length - 1 ? '<span class="rt-tag">' + tx('best') + '</span>' : '') +
        '<span class="rt-stack">' + coin.repeat(i + 1) + '</span><b>' + p.coins.toLocaleString() + '</b>' +
        '<button class="rt-btn rt-main" data-id="' + p.id + '"' + (p.price ? '' : ' disabled') + '>' + (p.price || tx('loading')) + '</button></div>';
    });
    const w = open('<h3>' + (cfg.shopTitle || tx('shop')) + '</h3><div class="rt-packs">' + rows + '</div>' +
      '<button class="rt-btn rt-plain" data-a="close" style="width:100%">' + tx('close') + '</button>');
    w.el.querySelector('[data-a="close"]').onclick = () => close(w);
    w.el.querySelectorAll('[data-id]').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        let r = 'failed';
        try { r = await cfg.store.buy(b.dataset.id); } catch (e) { r = 'failed'; }
        b.disabled = false;
        if (r === 'ok') close(w);
        else if (r === 'failed' && cfg.toast) cfg.toast(tx('buyFail'));
      };
    });
    return true;
  }

  // ---------- vibration ----------
  const BUZZ = { tap: ['LIGHT', 12], good: ['MEDIUM', 22], big: ['HEAVY', [30, 40, 30]], bad: ['MEDIUM', [40, 30, 40]] };
  // kind: tap | good | big | bad, or a duration in ms. Respects the vibration setting unless force is set.
  function buzz(kind, force) {
    if (!force && (!st.vibro || (cfg && cfg.ownVibration))) return;
    const k = typeof kind === 'number' ? ['MEDIUM', kind] : BUZZ[kind] || BUZZ.tap;
    const H = plugins.Haptics;
    try {
      if (H) {
        if (Array.isArray(k[1])) H.vibrate({ duration: k[1].reduce((a, b) => a + b, 0) });
        else if (typeof kind === 'number') H.vibrate({ duration: kind });
        else H.impact({ style: k[0] });
      } else if (navigator.vibrate) navigator.vibrate(k[1]);
    } catch (e) { /* ignore */ }
  }

  // ---------- background music (generated, no audio files) ----------
  const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], pent: [0, 2, 4, 7, 9, 12, 14] };
  const M = { ac: null, out: null, timer: 0, next: 0, step: 0, bar: 0, ducked: false, prev: 4, started: false };
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function note(freq, t0, dur, type, vol, attack, dest) {
    const o = M.ac.createOscillator(), g = M.ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || M.out);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function musicSetup() {
    if (M.ac) return true;
    try { M.ac = new (root.AudioContext || root.webkitAudioContext)(); } catch (e) { return false; }
    const ac = M.ac;
    M.master = ac.createGain(); M.master.gain.value = 0;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = (cfg.music && cfg.music.bright) || 2600;
    const dl = ac.createDelay(1); dl.delayTime.value = 0.36;
    const fb = ac.createGain(); fb.gain.value = 0.28;
    M.out = ac.createGain(); M.out.gain.value = 1;
    M.out.connect(lp); lp.connect(M.master);
    lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(M.master);
    M.master.connect(ac.destination);
    return true;
  }
  // Schedules one 8th-note step: pad chord at bar start, bass on beats 1 and 3, a wandering melody.
  function musicStep(t) {
    const m = cfg.music, sc = SCALES[m.scale] || SCALES.major, chords = m.chords || [0, 5, 3, 4];
    const beat = 60 / m.bpm / 2; // 8th note
    const deg = chords[M.bar % chords.length];
    const tone = (d, oct) => m.root + 12 * (oct || 0) + sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
    const s = M.step % 8;
    if (s === 0) [0, 2, 4].forEach((k) => note(midi(tone(deg + k, 0)), t, beat * 8.4, m.pad || 'sine', 0.05, beat * 2.5));
    if (s === 0 || s === 4) note(midi(tone(deg, -1)), t, beat * 3.5, 'triangle', m.bass == null ? 0.09 : m.bass, 0.02);
    const density = m.density == null ? 0.55 : m.density;
    if (Math.random() < density && !(s === 7 && Math.random() < 0.5)) {
      // step to a nearby chord tone most of the time, so the line sounds calm and connected
      const pool = [deg, deg + 2, deg + 4, deg + 7, deg + 9];
      let pick = pool.reduce((a, b) => (Math.abs(b - M.prev) < Math.abs(a - M.prev) && Math.random() < 0.7 ? b : a), pool[Math.floor(Math.random() * pool.length)]);
      if (Math.random() < 0.25) pick += Math.random() < 0.5 ? 1 : -1;
      M.prev = pick;
      note(midi(tone(pick, 1)), t, beat * (m.lead === 'sine' ? 3 : 2.2), m.lead || 'triangle', m.leadVol || 0.045, 0.01);
    }
    M.step++;
    if (M.step % 8 === 0) M.bar++;
    return beat;
  }
  function musicTick() {
    if (!M.ac || M.ac.state !== 'running') return;
    while (M.next < M.ac.currentTime + 0.3) M.next += musicStep(M.next);
  }
  function musicLevel() {
    if (!M.ac) return;
    const want = st.music && !M.ducked && !document.hidden ? ((cfg.music && cfg.music.volume) || 0.55) : 0;
    const t = M.ac.currentTime;
    M.master.gain.cancelScheduledValues(t);
    M.master.gain.setValueAtTime(M.master.gain.value, t);
    M.master.gain.linearRampToValueAtTime(want, t + (want ? 1.5 : 0.3));
  }
  function musicStart() {
    if (!cfg || !cfg.music || !st.music) return;
    if (!musicSetup()) return;
    if (M.ac.state === 'suspended') M.ac.resume();
    if (!M.timer) { M.next = M.ac.currentTime + 0.1; M.timer = setInterval(musicTick, 90); }
    musicLevel();
  }
  function musicStop() {
    if (!M.ac) return;
    musicLevel();
    setTimeout(() => { if (M.ac && (!st.music || document.hidden)) { clearInterval(M.timer); M.timer = 0; M.ac.suspend(); } }, 400);
  }
  // Quiet the music while a video ad plays.
  function duck(on) { M.ducked = !!on; if (M.ac) musicLevel(); }
  function setMusic(on) { st.music = !!on; persist(); if (on) musicStart(); else musicStop(); }
  function setVibro(on) { st.vibro = !!on; persist(); if (on) buzz('good'); }
  // Adds "Music" and "Vibration" switches to a settings window (box), styled like its buttons (cls).
  function settingsButtons(box, cls, opts) {
    opts = opts || {};
    const mk = (getOn, set, on, off) => {
      const b = document.createElement('button');
      b.className = cls || '';
      const paint = () => { b.textContent = getOn() ? T[on] : T[off]; };
      b.onclick = () => { set(!getOn()); paint(); if (opts.click) opts.click(); };
      paint();
      return b;
    };
    const out = [];
    if (cfg.music) out.push(mk(() => st.music, setMusic, 'musicOn', 'musicOff'));
    if (!cfg.ownVibration) out.push(mk(() => st.vibro, setVibro, 'vibroOn', 'vibroOff'));
    out.forEach((b) => (opts.before ? box.insertBefore(b, opts.before) : box.appendChild(b)));
    return out;
  }

  function init(c) {
    cfg = c;
    T = TXT[c.lang === 'ru' ? 'ru' : 'en'];
    load();
    injectCss();
    if (plugins.App && plugins.App.addListener) {
      try { plugins.App.addListener('backButton', back); } catch (e) { /* ignore */ }
    }
    if (c.store && c.store.onCoins) {
      c.store.onCoins((n) => {
        try { cfg.grant(n, 0); } catch (e) { /* ignore */ }
        if (cfg.toast) cfg.toast(tx('thanks', { n }));
        buzz('big');
      });
    }
    if (c.music) {
      // Browsers and WebViews only allow sound after the first touch.
      const first = () => { root.removeEventListener('pointerdown', first, true); musicStart(); };
      root.addEventListener('pointerdown', first, true);
      document.addEventListener('visibilitychange', () => { if (document.hidden) musicStop(); else if (M.ac) musicStart(); });
    }
  }

  root.Retention = {
    init, daily, dailyDue, confirm, back, win, review, buzz, coinShop, canShop, starChest, duck, setMusic, setVibro, settingsButtons,
    get music() { return st.music; }, get vibro() { return st.vibro; },
    isOpen: () => stack.length > 0,
    get state() { return st; },
  };
})(this);
