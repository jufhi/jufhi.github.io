/* Retention helpers shared by Spinlet Games titles (one copy per game, configured in game.js):
   - Daily reward: a 7-day streak calendar, the reward can be doubled with a rewarded video.
   - Android Back button: the game decides (pause, close a window, leave a level);
     on the main menu the app is sent to the background instead of being killed.
   - Google Play in-app review: asked after the Nth win (Google decides whether to show it).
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
    },
    en: {
      title: 'Daily reward', day: 'Day {n}', claim: 'Claim', double: '×2 with a video',
      note: 'Come back every day: day 7 has a big prize!', restart: 'Your streak was broken, back to day 1.',
      noVideo: 'The video didn’t finish, here is the normal reward', got: '+{n}',
      exitTitle: 'Leave this level?', exitText: 'Progress on this level will be lost.', exitYes: 'Leave', exitNo: 'Keep playing',
    },
  };
  const COIN = '<svg viewBox="0 0 24 24" class="rt-coin"><circle cx="12" cy="12" r="10" fill="#f4b528"/><circle cx="12" cy="12" r="7.2" fill="#ffd44a"/><path d="M12 7.5v9M9.5 9.5h4a1.6 1.6 0 010 3.2h-3a1.6 1.6 0 000 3.2h4" fill="none" stroke="#c98a0c" stroke-width="1.7" stroke-linecap="round"/></svg>';
  const VIDEO = '<svg viewBox="0 0 24 24" class="rt-ico"><rect x="2.5" y="5" width="19" height="14" rx="3.5" fill="currentColor" opacity=".25"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg>';

  let cfg = null, T = TXT.en, st = { last: '', streak: 0, wins: 0, asked: 0 }, dailyShown = false;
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

  function init(c) {
    cfg = c;
    T = TXT[c.lang === 'ru' ? 'ru' : 'en'];
    load();
    injectCss();
    if (plugins.App && plugins.App.addListener) {
      try { plugins.App.addListener('backButton', back); } catch (e) { /* ignore */ }
    }
  }

  root.Retention = {
    init, daily, dailyDue, confirm, back, win, review,
    isOpen: () => stack.length > 0,
    get state() { return st; },
  };
})(this);
