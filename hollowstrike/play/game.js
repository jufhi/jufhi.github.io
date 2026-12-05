/* Hollowstrike: a realistic, cinematic top-down survival shooter. Engine, game rules and UI. */
(function () {
  'use strict';
  const D = window.GD_DATA, A = window.GD_ART, S = window.GD_AUDIO;
  const Ads = window.GrimAds || { noAds: true, showRewarded: async () => true, runFinished: async () => {}, showBanner() {}, hideBanner() {}, onChange() {}, canBuy: () => false, hasPrivacySettings: () => false };

  // ---------- constants ----------
  const T = 32; // tile size in world pixels
  const MW = 64, MH = 64;
  const EMPTY = 0, DIRT = 1, STONE = 2, HARD = 3, GOLD = 4, CRYSTAL = 5, BEDROCK = 6, CHEST = 7, EMBER = 8;
  const LAYERS = 4, LAYER_TIME = [0, 95, 95, 95, 50], LIFT_TIME = 40, EMBER_GOAL = 5;
  const sealed = (t) => t === BEDROCK || t === CHEST || t === EMBER; // foes can't chew these
  const TILE_HP = [0, 10, 22, 45, 22, 22, Infinity, 6, 30];
  const MAX_WEAPONS = 4, MAX_PERKS = 4;
  const PRIVACY_URL = 'https://jufhi.github.io/hollowstrike/privacy-policy.html';

  // ---------- save ----------
  const SAVE_KEY = 'hollow.save.v1';
  const save = Object.assign({ gold: 0, forge: {}, owned: { oak: true }, dwarf: 'oak', unlocked: 1, depth: 1, best: {}, runs: 0, sound: true, lang: null, tut: false }, (() => {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; }
  })());
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }
  S.enabled = save.sound;

  let lang = save.lang || ((navigator.language || 'en').toLowerCase().startsWith('ru') ? 'ru' : 'en');
  const tr = (k) => (D.TEXT[lang] && D.TEXT[lang][k]) || D.TEXT.en[k] || k;
  const L = (o) => (o ? o[lang] || o.en : '');

  // ---------- canvas ----------
  const cv = document.getElementById('cv');
  const ctx = cv.getContext('2d');
  let cssW = 0, cssH = 0, dpr = 1, scale = 1, ps = 1; // dpr = canvas px per css px, ps = canvas px per world px
  let sprites = null, spriteKey = '';

  // Smooth, full-resolution cartoon rendering; the camera shows about 9 tiles across on a phone.
  function resize() {
    cssW = window.innerWidth; cssH = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.ceil(cssW * dpr); cv.height = Math.ceil(cssH * dpr);
    cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
    scale = Math.max(1, Math.min(cssW, cssH * 0.62) / (7.8 * T));
    ps = Math.round(scale * dpr * 8) / 8;
    ctx.imageSmoothingEnabled = true;
  }
  window.addEventListener('resize', resize);
  resize();

  function ensureSprites(depthIdx) {
    const key = ps.toFixed(3) + ':' + depthIdx;
    if (key === spriteKey) return;
    spriteKey = key;
    const P = D.DEPTHS[depthIdx];
    const sh = (draw) => A.sprite(T, T + A.BLOCK_H, ps, 0, A.BLOCK_H, draw);
    sprites = {
      P,
      floor: A.makeFloor(P, ps, T),
      blocks: {}, blockN: 0, tex: A.makeTextures(P, ps, T),
      actors: A.makeActors(D.DWARVES, ps),
      bits: A.makeBits(ps, P),
      cracks: [1, 2, 3].map((n) => sh((g) => {
        const r = A.rng(n * 31);
        g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 0.9;
        for (let k = 0; k < n * 2; k++) {
          let x = 16, y = 4; g.beginPath(); g.moveTo(x, y);
          const a = r() * 6.28;
          for (let s = 0; s < 3; s++) { x += Math.cos(a + (r() - 0.5)) * 6; y += Math.sin(a + (r() - 0.5)) * 6; g.lineTo(x, y); }
          g.stroke();
        }
      })),
    };
  }

  // ---------- map ----------
  function genMap(depth, seed, layer) {
    layer = layer || 1;
    const r = A.rng(seed);
    const N = MW * MH;
    let g = new Uint8Array(N);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      g[y * MW + x] = (x < 2 || y < 2 || x >= MW - 2 || y >= MH - 2) ? 1 : (r() < 0.47 ? 1 : 0);
    }
    for (let it = 0; it < 4; it++) {
      const n = new Uint8Array(N);
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
        if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) { n[y * MW + x] = 1; continue; }
        let c = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) c += g[(y + dy) * MW + x + dx];
        n[y * MW + x] = c >= 5 ? 1 : 0;
      }
      g = n;
    }
    const cx = MW >> 1, cy = MH >> 1;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      if (Math.hypot(x - cx, y - cy) < 3.6) g[y * MW + x] = 0;
    }
    // smooth value noise for rock hardness
    const G = 7, gw = Math.ceil(MW / G) + 2;
    const grid = []; for (let i = 0; i < gw * gw; i++) grid.push(r());
    const noise = (x, y) => {
      const fx = x / G, fy = y / G, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const a = grid[iy * gw + ix], b = grid[iy * gw + ix + 1], c = grid[(iy + 1) * gw + ix], d = grid[(iy + 1) * gw + ix + 1];
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
    };
    const tiles = new Uint8Array(N), hp = new Float32Array(N);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const i = y * MW + x;
      if (x === 0 || y === 0 || x === MW - 1 || y === MH - 1) tiles[i] = BEDROCK;
      else if (g[i]) {
        const h = noise(x, y) * 0.9 + Math.hypot(x - cx, y - cy) / 80 + (r() - 0.5) * 0.12 + (layer - 1) * 0.05;
        tiles[i] = h < 0.5 ? DIRT : h < 0.86 ? STONE : HARD;
      }
    }
    const isRock = (i) => tiles[i] >= DIRT && tiles[i] <= HARD;
    function vein(type, size) {
      for (let tries = 0; tries < 40; tries++) {
        let x = 2 + Math.floor(r() * (MW - 4)), y = 2 + Math.floor(r() * (MH - 4));
        if (!isRock(y * MW + x) || Math.hypot(x - cx, y - cy) < 5) continue;
        for (let k = 0; k < size; k++) {
          const i = y * MW + x;
          if (isRock(i)) tiles[i] = type;
          const d = Math.floor(r() * 4);
          x = Math.max(1, Math.min(MW - 2, x + [1, -1, 0, 0][d])); y = Math.max(1, Math.min(MH - 2, y + [0, 0, 1, -1][d]));
        }
        return;
      }
    }
    for (let k = 0; k < 26; k++) vein(GOLD, 3 + Math.floor(r() * 4));
    for (let k = 0; k < 16; k++) vein(CRYSTAL, 2 + Math.floor(r() * 3));
    for (let k = 0, placed = 0; k < 400 && placed < 6; k++) {
      const x = 2 + Math.floor(r() * (MW - 4)), y = 2 + Math.floor(r() * (MH - 4));
      if (isRock(y * MW + x) && Math.hypot(x - cx, y - cy) > 9) { tiles[y * MW + x] = CHEST; placed++; }
    }
    for (let k = 0, placed = 0; k < 600 && placed < 10; k++) { // ember crystals for the layer objective
      const x = 3 + Math.floor(r() * (MW - 6)), y = 3 + Math.floor(r() * (MH - 6)), d = Math.hypot(x - cx, y - cy);
      if (isRock(y * MW + x) && d > 5 && d < 22) { tiles[y * MW + x] = EMBER; placed++; }
    }
    for (let i = 0; i < N; i++) hp[i] = TILE_HP[tiles[i]];
    return { tiles, hp };
  }

  // ---------- state ----------
  let mode = 'menu'; // menu | game | forge | dwarves
  let paused = false;
  let run = null;
  let menuScene = null;
  let time = 0;
  const input = { x: 0, y: 0, keys: {}, joyId: null, ox: 0, oy: 0 };

  const dwarfById = (id) => D.DWARVES.find((d) => d.id === id) || D.DWARVES[0];

  function calcStats() {
    const f = save.forge, p = run.perks, cls = dwarfById(run.dwarf).bonus;
    return {
      maxHp: Math.round((100 + 15 * (f.hp || 0) + (cls.hp || 0)) * (1 + 0.2 * (p.beard || 0))),
      might: 1 + 0.06 * (f.might || 0) + 0.12 * (p.might || 0) + (cls.might || 0),
      cd: Math.max(0.55, 1 - 0.08 * (p.gear || 0)),
      speed: 118 * (1 + 0.04 * (f.boots || 0) + 0.08 * (p.boots || 0)),
      mine: 24 * (1 + 0.12 * (f.pick || 0) + 0.25 * (p.hone || 0) + (cls.mine || 0)),
      magnet: 68 * (1 + 0.1 * (f.magnet || 0) + 0.3 * (p.magnet || 0) + (cls.magnet || 0)),
      greed: 1 + 0.1 * (f.greed || 0) + 0.15 * (p.greed || 0),
      regen: 0.4 + 0.6 * (p.regen || 0),
      crit: 0.08 * (p.crit || 0),
      armor: Math.min(0.6, 0.07 * (p.armor || 0)),
    };
  }

  function newRun(depth) {
    const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
    const m = genMap(depth, seed);
    const dw = dwarfById(save.dwarf);
    run = {
      depth, di: depth - 1, mult: 1 + 0.5 * (depth - 1), t: 0,
      tiles: m.tiles, hp: m.hp, flow: new Float32Array(MW * MH), flowT: 0, flowDirty: true, flowTile: -1,
      player: { x: (MW / 2) * T, y: (MH / 2) * T, r: 11, hp: 100, inv: 0, fx: 1, fy: 0, moving: false, mineT: 0, walkT: 0 },
      dwarf: dw.id, weapons: [], perks: {}, perkPicks: {}, adReroll: 3, enemies: [], shots: [], foes: [], pickups: [], parts: [], texts: [], lights: [], rings: [], decals: [], muzz: [], booms: [], dustT: 0,
      level: 1, xp: 0, pendingLevels: 0, gold: 0, kills: 0, spawnT: 1.5, swarms: [45, 105, 165, 225, 285, 335], zaps: [], rocks: [],
      layer: 1, layerT: LAYER_TIME[1], lift: null, pod: null, podT: 40, embers: 0, objDone: false,
      boss: null, bossSpawned: false, revived: false, rerolls: save.forge.reroll || 0, over: false, shake: 0, stats: null,
      events: ((a) => [a[0], shuffle([a[1], 'dark'])[0], shuffle(['horde', 'hunt'])[0]])(shuffle(['cavein', 'goldrush'])), // mild, medium, hard event: null, eventT: 30 + Math.random() * 25, feat: null, dark: 0,
    };
    run.stats = calcStats();
    run.player.hp = run.stats.maxHp;
    addWeapon(dw.weapon);
    return run;
  }

  // ---------- layers, lift, supply drops ----------
  function enterLayer(n) {
    const m = genMap(run.depth, (Date.now() ^ (Math.random() * 1e9)) >>> 0, n);
    const p = run.player;
    // whatever lay on the floor comes along
    for (const k of run.pickups) { if (k.kind === 'gem' || k.kind === 'big') gainXp(k.v); else if (k.kind === 'gold') run.gold += k.v * run.stats.greed; }
    Object.assign(run, { layer: n, layerT: LAYER_TIME[n], tiles: m.tiles, hp: m.hp, flowDirty: true, flowTile: -1, lift: null, pod: null, podT: 25,
      embers: 0, objDone: false, enemies: [], shots: [], foes: [], pickups: [], parts: [], texts: [], rings: [], lights: [], decals: [], muzz: [], booms: [], spawnT: 2.5,
      zaps: [], rocks: [], event: null, eventT: n < LAYERS ? 22 + Math.random() * 30 : 1e9, dark: 0,
      feat: n === 1 ? null : ['worm', 'spit', 'puff', 'bat', 'tusk', 'gloom', 'shroom'][Math.floor(Math.random() * (n === 2 ? 4 : 7))] });
    p.x = (MW / 2) * T; p.y = (MH / 2) * T; p.inv = 2;
    document.body.classList.remove('fade'); void document.body.offsetWidth; document.body.classList.add('fade');
    setTimeout(() => document.body.classList.remove('fade'), 1200);
    showBig(tr('layerTitle') + ' ' + n + ' / ' + LAYERS + (n === LAYERS ? ' ☠' : ''), 1800);
    quest('layer', n, true);
    if (n > 1) window.Retention.buzz('good');
  }
  function carve(cx, cy, rad) {
    for (let ty = cy - rad; ty <= cy + rad; ty++) for (let tx = cx - rad; tx <= cx + rad; tx++) {
      if (tx < 1 || ty < 1 || tx >= MW - 1 || ty >= MH - 1) continue;
      const i = ty * MW + tx;
      if (run.tiles[i] !== EMPTY && run.tiles[i] !== BEDROCK) breakTile(i, false);
    }
  }
  function findSpot(minT, maxT) {
    const p = run.player, ptx = Math.floor(p.x / T), pty = Math.floor(p.y / T);
    for (let k = 0; k < 60; k++) {
      const a = Math.random() * 6.283, d = minT + Math.random() * (maxT - minT);
      const tx = Math.round(ptx + Math.cos(a) * d), ty = Math.round(pty + Math.sin(a) * d);
      if (tx >= 3 && ty >= 3 && tx < MW - 3 && ty < MH - 3) return [tx, ty];
    }
    return [Math.max(3, Math.min(MW - 4, ptx + minT)), pty];
  }
  function callLift() {
    const [tx, ty] = findSpot(6, 9);
    carve(tx, ty, 1);
    run.lift = { x: tx * T + T / 2, y: ty * T + T / 2, t: LIFT_TIME, board: 0, arrive: 1.4 };
    showBig(tr('liftArrived'), 2200);
    S.play('chest');
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function startEvent(id) {
    const p = run.player;
    run.eventT = 1e9;
    run.event = { id, t: { cavein: 9, goldrush: 1, dark: 22, horde: 1, hunt: 1 }[id], tick: 0 };
    showBig(tr(id === 'horde' ? 'horde' : id), 2000);
    S.play('roar', 500);
    if (id === 'goldrush') {
      const [tx, ty] = findSpot(5, 8);
      carve(tx, ty, 1);
      const cx = tx * T + T / 2, cy = ty * T + T / 2;
      for (let k = 0; k < 16 + run.di * 2; k++) { const a = (k / 16) * 6.283, d = 6 + Math.random() * 18; run.pickups.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, kind: 'gold', v: 1 + Math.floor(run.di / 2), vx: 0, vy: 0, mag: false, t: 0 }); }
      flash(cx, cy, 160, 1); ring(cx, cy, 60, '#ffd35a', 0.8);
      for (let k = 0; k < 8 + run.di * 2; k++) { const s2 = spawnPoint(140, 220); if (s2) spawnEnemy(Math.random() < 0.5 ? 'mite' : 'worm', s2.x, s2.y); }
    } else if (id === 'horde') {
      const mix = ['mite', 'mite', 'bat', 'worm', 'tusk', 'spit', 'puff'];
      for (let k = 0; k < 22 + run.di * 4; k++) { const s2 = spawnPoint(220, 320); if (s2) spawnEnemy(mix[k % mix.length], s2.x, s2.y); }
    } else if (id === 'hunt') {
      for (let k = 0; k < 2 + Math.min(3, run.di); k++) { const s2 = spawnPoint(240, 320); if (s2) makeElite(spawnEnemy(['tusk', 'golem', 'spit', 'worm'][k % 4], s2.x, s2.y)); }
    }
  }
  function updateEvent(dt) {
    const p = run.player;
    if (!run.event) {
      if (run.layer < LAYERS && !run.lift && run.events.length) { run.eventT -= dt; if (run.eventT <= 0) startEvent(run.events.shift()); }
    } else {
      const ev = run.event;
      ev.t -= dt;
      if (ev.id === 'cavein') {
        ev.tick -= dt;
        if (ev.tick <= 0) {
          ev.tick = 0.4;
          const a = Math.random() * 6.283, d = Math.random() < 0.2 ? Math.random() * 20 : 30 + Math.random() * 150;
          run.rocks.push({ x: p.x + Math.cos(a) * d + p.fx * 30, y: p.y + Math.sin(a) * d + p.fy * 30, t: 1.0, max: 1.0 });
        }
      }
      run.dark = ev.id === 'dark' ? Math.min(1, run.dark + dt * 0.8) : 0;
      if (ev.t <= 0) { run.event = null; run.dark = 0; }
    }
    if (run.dark && (!run.event || run.event.id !== 'dark')) run.dark = Math.max(0, run.dark - dt);
    for (let n = run.rocks.length - 1; n >= 0; n--) {
      const r = run.rocks[n];
      r.t -= dt;
      if (r.t > 0) continue;
      run.rocks.splice(n, 1);
      S.play('stomp', 90); run.shake = Math.max(run.shake, 3);
      chips(r.x, r.y, STONE, 7);
      if (Math.hypot(p.x - r.x, p.y - r.y) < 24 + p.r) hurtPlayer(10 * (1 + 0.25 * run.di));
      for (const e of run.enemies.slice()) if (Math.hypot(e.x - r.x, e.y - r.y) < 24 + e.r) hurtEnemy(e, 30, 0, 0);
    }
  }
  function updateLayer(dt) {
    const p = run.player;
    updateEvent(dt);
    if (run.layer < LAYERS) {
      if (!run.lift) { run.layerT -= dt; if (run.layerT <= 0) callLift(); }
      else {
        const L2 = run.lift;
        if (L2.arrive > 0) { L2.arrive -= dt; if (L2.arrive <= 0) { run.shake = 6; ring(L2.x, L2.y, 70, '#ffd35a', 0.5); chips(L2.x, L2.y, STONE, 10); } }
        L2.t -= dt;
        const on = L2.arrive <= 0 && Math.hypot(p.x - L2.x, p.y - L2.y) < 30;
        L2.board = on ? L2.board + dt : Math.max(0, L2.board - dt * 2);
        if (L2.board >= 1.4) { S.play('level'); run.gold += 10 * run.layer; enterLayer(run.layer + 1); return; }
        if (L2.t <= 0) { showBig(tr('liftLeft'), 2500); S.play('lose'); run.over = true; setTimeout(() => endRun(false), 1500); return; }
      }
    } else if (!run.bossSpawned) {
      run.layerT -= dt; if (run.layerT <= 0) spawnBoss();
    }
    // supply drops
    if (!run.pod) {
      run.podT -= dt;
      if (run.podT <= 0) {
        const [tx, ty] = findSpot(3, 5);
        carve(tx, ty, 0);
        run.pod = { x: tx * T + T / 2, y: ty * T + T / 2, fall: 1.1, life: 30 };
        toast(tr('supply'));
      }
    } else {
      const q = run.pod;
      if (q.fall > 0) {
        q.fall -= dt;
        if (q.fall <= 0) {
          run.shake = Math.max(run.shake, 6); S.play('stomp'); ring(q.x, q.y, 80, '#9cff8a', 0.45); flash(q.x, q.y, 140, 0.4);
          for (const e of run.enemies.slice()) { const d = Math.hypot(e.x - q.x, e.y - q.y); if (d < 60 + e.r) hurtEnemy(e, 40, ((e.x - q.x) / (d || 1)) * 200, ((e.y - q.y) / (d || 1)) * 200); }
        }
      } else {
        q.life -= dt;
        if (Math.hypot(p.x - q.x, p.y - q.y) < 26) {
          const heal = Math.round(run.stats.maxHp * 0.35);
          p.hp = Math.min(run.stats.maxHp, p.hp + heal); run.gold += 5;
          text(p.x, p.y - 24, '+' + heal, '#7dff7a', 15); S.play('chest'); ring(q.x, q.y, 60, '#9cff8a', 0.4);
          run.pod = null; run.podT = 55;
        } else if (q.life <= 0) { run.pod = null; run.podT = 55; }
      }
    }
  }

  // gentle early on, steeper after level 14 so a run doesn't end with every weapon maxed
  function xpNeed(l) { return Math.floor(3 + (l - 1) * 3.2 + Math.pow(l - 1, 1.6) * 0.5 + Math.pow(Math.max(0, l - 14), 2) * 1.0); }

  function wstats(w) {
    const s = Object.assign({}, D.WEAPONS[w.id].lv(w.lvl));
    if (w.oc) { s.dmg *= 1.4; if (s.cd > 0.2) s.cd *= 0.8; else if (s.cd) s.dmg *= 1.25; }
    return s;
  }
  function addWeapon(id) {
    const w = run.weapons.find((x) => x.id === id);
    if (w) { w.lvl = Math.min(5, w.lvl + 1); return; }
    run.weapons.push({ id, lvl: 1, t: 0.4, ang: 0, aim: 0 });
  }
  function addPerk(id, mul) {
    const before = run.stats.maxHp;
    run.perks[id] = (run.perks[id] || 0) + (mul || 1);
    run.perkPicks[id] = (run.perkPicks[id] || 0) + 1;
    run.stats = calcStats();
    const p = run.player;
    if (run.stats.maxHp > before) p.hp += run.stats.maxHp - before;
    if (id === 'beard') p.hp = Math.min(run.stats.maxHp, p.hp + 20);
  }

  // ---------- tiles ----------
  const tileAt = (x, y) => {
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return -1;
    return ty * MW + tx;
  };
  const solidI = (i) => i < 0 || run.tiles[i] !== EMPTY;

  function damageTile(i, amt, src) {
    if (i < 0) return;
    const ty = run.tiles[i];
    if (ty === EMPTY || ty === BEDROCK) return;
    if (src === 'enemy' && (ty === CHEST || ty === EMBER)) return;
    run.hp[i] -= amt;
    if (src === 'player' && Math.random() < 0.5) {
      const x = (i % MW) * T + T / 2, y = Math.floor(i / MW) * T + T / 2;
      chips(x, y, ty, 2);
    }
    if (run.hp[i] <= 0) breakTile(i, src !== 'enemy');
  }

  function tileColor(ty) {
    const P = D.DEPTHS[run.di];
    return ty === DIRT ? P.dirt : ty === HARD ? P.hard : ty === GOLD ? '#f2c230' : ty === CRYSTAL ? P.accent : ty === CHEST ? '#9a6233' : ty === EMBER ? '#ff7a2a' : P.stone;
  }
  function chips(x, y, ty, n) {
    const col = tileColor(ty);
    for (let k = 0; k < n; k++) part(x + (Math.random() - 0.5) * 20, y + (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 120, -40 - Math.random() * 80, 0.5, col, 2.5 + Math.random() * 2, 300);
  }

  function breakTile(i, drops) {
    const ty = run.tiles[i];
    run.tiles[i] = EMPTY; run.hp[i] = 0; run.flowDirty = true;
    const x = (i % MW) * T + T / 2, y = Math.floor(i / MW) * T + T / 2;
    chips(x, y, ty, 7);
    S.play('crumble', 70);
    if (!drops) return;
    quest('dig', 1);
    const gv = 1 + Math.floor((run.depth - 1) / 2);
    if (ty === GOLD) { const n = 2 + (Math.random() < 0.5 ? 1 : 0); for (let k = 0; k < n; k++) drop(x, y, 'gold', gv); }
    else if (ty === CRYSTAL) { drop(x, y, 'big', 6); drop(x, y, 'gem', 1); }
    else if (ty === CHEST) openChest(x, y);
    else if (ty === EMBER) {
      run.embers++; quest('ember', 1);
      flash(x, y, 90, 0.5); ring(x, y, 50, '#ff8a3a', 0.4); S.play('gold');
      for (let k = 0; k < 14; k++) part(x, y, (Math.random() - 0.5) * 220, (Math.random() - 0.5) * 220, 0.6, k % 2 ? '#ff8a3a' : '#ffe08a', 3, 0, true);
      text(x, y - 16, run.embers + ' / ' + EMBER_GOAL, '#ffb070', 14);
      if (run.embers >= EMBER_GOAL && !run.objDone) {
        run.objDone = true; showBig(tr('objDone'), 2000);
        run.gold += 15 + 5 * run.di; run.pendingChests = (run.pendingChests || 0) + 1;
      }
    }
    else if (Math.random() < (ty === HARD ? 0.12 : 0.04)) drop(x, y, 'gem', 1);
  }

  // ---------- flow field (Dijkstra from the player; rock costs more, so foes tunnel when needed) ----------
  const heapI = new Int32Array(MW * MH * 4), heapD = new Float32Array(MW * MH * 4);
  function computeFlow() {
    const dist = run.flow; dist.fill(1e9);
    const start = tileAt(run.player.x, run.player.y);
    if (start < 0) return;
    let n = 0;
    const push = (i, d) => {
      let k = n++;
      while (k > 0) { const p = (k - 1) >> 1; if (heapD[p] <= d) break; heapI[k] = heapI[p]; heapD[k] = heapD[p]; k = p; }
      heapI[k] = i; heapD[k] = d;
    };
    const pop = () => {
      const top = heapI[0]; n--;
      const li = heapI[n], ld = heapD[n];
      let k = 0;
      for (;;) {
        let c = k * 2 + 1; if (c >= n) break;
        if (c + 1 < n && heapD[c + 1] < heapD[c]) c++;
        if (heapD[c] >= ld) break;
        heapI[k] = heapI[c]; heapD[k] = heapD[c]; k = c;
      }
      heapI[k] = li; heapD[k] = ld;
      return top;
    };
    dist[start] = 0; push(start, 0);
    const tiles = run.tiles, hp = run.hp;
    while (n > 0) {
      const d0 = heapD[0], i = pop();
      if (d0 > dist[i]) continue;
      const x = i % MW, y = (i / MW) | 0;
      for (let k = 0; k < 4; k++) {
        const nx = x + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = y + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
        const j = ny * MW + nx, tt = tiles[j];
        if (sealed(tt)) continue;
        const nd = d0 + (tt === EMPTY ? 1 : 1 + hp[j] / 5);
        if (nd < dist[j] && n < heapI.length - 1) { dist[j] = nd; push(j, nd); }
      }
    }
    run.flowDirty = false; run.flowTile = start;
  }

  // ---------- helpers ----------
  function part(x, y, vx, vy, life, color, size, grav, add) {
    if (run.parts.length > 420) run.parts.shift();
    run.parts.push({ x, y, vx, vy, life, max: life, color, size, grav: grav || 0, add: !!add });
  }
  function text(x, y, s, color, size) {
    if (run.texts.length > 24) return;
    run.texts.push({ x, y, s, color: color || '#fff', size: size || 13, life: 0.7 });
  }
  function ring(x, y, r, color, life) { if (run.rings.length < 40) run.rings.push({ x, y, r, color, life: life || 0.35, max: life || 0.35 }); }
  function flash(x, y, r, life) { run.lights.push({ x, y, r, life, max: life }); }
  function decal(x, y, kind, r, col) { // stains that stay on the floor for the rest of the layer
    if (!run.decals) return;
    if (run.decals.length > 120) run.decals.shift();
    run.decals.push({ x, y, kind, r, col, rot: Math.random() * 6.28, seed: (Math.random() * 1e6) | 0, a: kind === 'scorch' ? 0.75 : 0.85 });
  }
  function muzzle(x, y, a) { // flash at the gun barrel plus an ejected brass casing
    if (!run.muzz) return;
    const mx = x + Math.cos(a) * 22, my = y + Math.sin(a) * 22;
    run.muzz.push({ x: mx, y: my, a, life: 0.06 });
    const ca = a + Math.PI / 2 + (Math.random() - 0.5) * 0.6, cs = 70 + Math.random() * 50;
    part(x + Math.cos(a) * 6, y + Math.sin(a) * 6, Math.cos(ca) * cs, Math.sin(ca) * cs, 0.5, '#c8a040', 1.6, 0);
    run.player.aimA = a; run.player.aimT = 0.5;
  }
  function drop(x, y, kind, v) {
    const a = Math.random() * 6.28, s = 40 + Math.random() * 60;
    run.pickups.push({ x, y, kind, v, vx: Math.cos(a) * s, vy: Math.sin(a) * s, mag: false, t: 0 });
  }
  function collide(e) {
    const r = e.r;
    const x0 = Math.floor((e.x - r) / T), x1 = Math.floor((e.x + r) / T), y0 = Math.floor((e.y - r) / T), y1 = Math.floor((e.y + r) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (tx >= 0 && ty >= 0 && tx < MW && ty < MH && run.tiles[ty * MW + tx] === EMPTY) continue;
      const cx = Math.max(tx * T, Math.min(e.x, tx * T + T)), cy = Math.max(ty * T, Math.min(e.y, ty * T + T));
      let dx = e.x - cx, dy = e.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      if (d2 > 0.0001) {
        const d = Math.sqrt(d2), push = r - d;
        e.x += (dx / d) * push; e.y += (dy / d) * push;
      } else {
        const mx = tx * T + T / 2, my = ty * T + T / 2;
        dx = e.x - mx; dy = e.y - my;
        if (Math.abs(dx) > Math.abs(dy)) e.x = mx + Math.sign(dx || 1) * (T / 2 + r); else e.y = my + Math.sign(dy || 1) * (T / 2 + r);
      }
    }
  }
  function nearest(x, y, maxR) {
    let best = null, bd = maxR * maxR;
    for (const e of run.enemies) {
      if (e.under) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  function lineClear(x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 12);
    for (let k = 1; k < n; k++) if (solidI(tileAt(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n))) return false;
    return true;
  }
  function pickWeighted(list) {
    let sum = 0; for (const o of list) sum += o.weight;
    let r = Math.random() * sum;
    for (const o of list) { r -= o.weight; if (r <= 0) return o; }
    return list[list.length - 1];
  }

  // ---------- enemies ----------
  function spawnEnemy(type, x, y) {
    const b = D.ENEMIES[type];
    const hpMul = type === 'boss' ? run.mult * 2.1 : run.mult * (1 + Math.pow(Math.min(1.2, run.t / D.RUN_TIME), 1.5) * 1.7) // slow at first, same toughness at the end;
    const e = { type, x, y, r: b.r, hp: b.hp * hpMul, max: b.hp * hpMul, speed: b.speed * (1 + 0.05 * run.di) * (0.9 + Math.random() * 0.2),
      dmg: b.dmg * (1.15 + 0.25 * run.di + 0.25 * run.t / D.RUN_TIME), xp: b.xp, vx: 0, vy: 0, kx: 0, ky: 0, pop: 0, seed: Math.random() * 10, shoot: 1 + Math.random() * 2, fuse: -1, cd: {}, a1: 3, a2: 5, a3: 7, dash: 0, tele: 0, dcd: 1 + Math.random() * 2, under: false, heal: 2 + Math.random() * 2 };
    run.enemies.push(e);
    return e;
  }
  function spawnPoint(minD, maxD) {
    const p = run.player;
    let rockFallback = -1;
    for (let k = 0; k < 16; k++) {
      const a = Math.random() * 6.28, d = minD + Math.random() * (maxD - minD);
      const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
      const tx = Math.floor(x / T), ty = Math.floor(y / T);
      if (tx < 1 || ty < 1 || tx >= MW - 1 || ty >= MH - 1) continue;
      const i = ty * MW + tx;
      if (run.tiles[i] === EMPTY) return { x: tx * T + T / 2, y: ty * T + T / 2 };
      if (!sealed(run.tiles[i]) && rockFallback < 0) rockFallback = i;
    }
    if (rockFallback >= 0) { // burst out of the wall
      breakTile(rockFallback, false);
      return { x: (rockFallback % MW) * T + T / 2, y: Math.floor(rockFallback / MW) * T + T / 2 };
    }
    return null;
  }
  function makeElite(e) {
    e.elite = true; e.hp *= 5; e.max = e.hp; e.r *= 1.3; e.dmg *= 1.4; e.speed *= 0.9; e.xp *= 5;
    return e;
  }
  function spawner(dt) {
    const t = run.t;
    run.spawnT -= dt;
    if (run.swarms.length && t >= run.swarms[0]) {
      run.swarms.shift();
      showBig(tr('swarm'), 1600);
      const kinds = [['bat'], ['mite'], ['worm', 'mite'], ['gloom', 'bat'], ['tusk', 'mite']][Math.floor(Math.random() * (t > 150 ? 5 : t > 90 ? 3 : 2))];
      for (let k = 0; k < 14 + run.di * 3 + Math.floor(t / 60) * 2; k++) { const s = spawnPoint(230, 300); if (s) spawnEnemy(kinds[k % kinds.length], s.x, s.y); }
    }
    if (run.spawnT > 0 || run.enemies.length > 180) return;
    let interval = Math.max(0.17, 1.15 - 0.95 * (t / D.RUN_TIME)) / (1 + 0.15 * run.di);
    if (run.bossSpawned) interval *= 2.2;
    if (run.lift) interval *= 0.6;
    if (run.dark) interval *= 0.7;
    run.spawnT = interval;
    const weights = [{ id: 'mite', weight: 10 }];
    if (t > 15) weights.push({ id: 'bat', weight: 5 });
    if (t > 55) weights.push({ id: 'worm', weight: 2.5 });
    if (t > 60) weights.push({ id: 'spit', weight: 2.5 });
    if (t > 70) weights.push({ id: 'puff', weight: 3 });
    if (t > 130) weights.push({ id: 'tusk', weight: 1.8 });
    if (t > 110) weights.push({ id: 'golem', weight: 1.6 });
    if (t > 130) weights.push({ id: 'shroom', weight: 1.1 });
    if (t > 150) weights.push({ id: 'gloom', weight: 3 });
    for (const w of weights) if (w.id === run.feat) w.weight *= 3;
    if (run.feat && !weights.some((w) => w.id === run.feat) && t > 20) weights.push({ id: run.feat, weight: 3 });
    const group = 1 + Math.floor(t / 48);
    for (let k = 0; k < group; k++) {
      const s = spawnPoint(260, 380);
      if (!s) continue;
      const e = spawnEnemy(pickWeighted(weights).id, s.x + (Math.random() - 0.5) * 10, s.y + (Math.random() - 0.5) * 10);
      if (t > 75 && e.type !== 'bat' && e.type !== 'gloom' && Math.random() < 0.05 + run.di * 0.01) makeElite(e);
    }
  }
  function spawnBoss() {
    run.bossSpawned = true;
    const s = spawnPoint(280, 320) || { x: run.player.x + 300, y: run.player.y };
    run.boss = spawnEnemy('boss', s.x, s.y);
    showBig(tr('bossWarn'), 2400);
    S.play('roar');
    run.shake = 10;
    document.getElementById('bossbar').classList.remove('hidden');
    document.getElementById('bossname').textContent = tr('boss');
  }

  function hurtEnemy(e, dmg, kx, ky) {
    if (e.hp <= 0 || e.under) return;
    dmg *= run.stats.might;
    const crit = run.stats.crit && Math.random() < run.stats.crit;
    if (crit) dmg *= 3;
    if (e.type === 'tusk' && e.dash <= 0 && e.tele <= 0) dmg *= 0.6; // shell up front
    e.hp -= dmg; e.pop = 0.12;
    if (e.type !== 'boss') { const kb = e.dash > 0 ? 0.2 : 1; e.kx += (kx || 0) * kb; e.ky += (ky || 0) * kb; }
    text(e.x + (Math.random() - 0.5) * 8, e.y - e.r, Math.round(dmg) + (crit ? '!' : ''), crit ? '#ff7a3a' : dmg >= 30 ? '#ffd35a' : '#fff', crit ? 18 : dmg >= 30 ? 13 : 10);
    S.play('hit', 45);
    if (e.hp <= 0) killEnemy(e);
  }
  function killEnemy(e) {
    run.kills++;
    quest('kill', 1); if (e.elite) quest('elite', 1);
    ring(e.x, e.y, e.r * 1.8, 'rgba(200,230,120,.5)', 0.22);
    S.play('kill', 40);
    const col = { mite: '#6a7a1e', bat: '#7a8a2a', spit: '#8ad02a', puff: '#a0b030', golem: '#5a6a20', boss: '#7a9a20', tusk: '#6a7a1e', worm: '#8a5a3a', shroom: '#5ab08a', gloom: '#6a8ac0' }[e.type];
    decal(e.x, e.y, 'ichor', e.r * (e.type === 'boss' ? 2.2 : 1.3), col);
    for (let k = 0; k < 8; k++) part(e.x, e.y, (Math.random() - 0.5) * 160, (Math.random() - 0.5) * 160, 0.45, col, 3, 0);
    if (e.type === 'boss') { victoryBlast(e); return; }
    if (e.elite) {
      flash(e.x, e.y, 140, 0.5); ring(e.x, e.y, 70, '#ff5d6c', 0.5);
      for (let k = 0; k < 2; k++) drop(e.x, e.y, 'gold', 1 + Math.floor(run.di / 2));
      if (Math.random() < 0.3) drop(e.x, e.y, 'meat', 30);
      if (Math.random() < 0.25) run.pendingChests = (run.pendingChests || 0) + 1;
    }
    drop(e.x, e.y, e.xp >= 5 ? 'big' : 'gem', e.xp);
    if (Math.random() < 0.035 + (e.type === 'golem' ? 0.25 : 0)) drop(e.x, e.y, 'gold', 1 + Math.floor(run.di / 2));
    if (Math.random() < 0.015) drop(e.x, e.y, 'meat', 30);
    if (e.type === 'puff') explode(e.x, e.y, 46, 10, 'enemy');
    if (e.type === 'gloom' && !e.small) { // splits in two
      for (let k = 0; k < 2; k++) {
        const g = spawnEnemy('gloom', e.x + (k ? 8 : -8), e.y);
        g.small = true; g.r *= 0.7; g.hp = g.max = e.max * 0.35; g.xp = 1; g.speed *= 1.2; g.kx = (k ? 1 : -1) * 160;
      }
    }
    if (e.type === 'shroom') { // spore burst slows nothing, just a pretty cloud
      for (let k = 0; k < 10; k++) part(e.x, e.y, (Math.random() - 0.5) * 90, -20 - Math.random() * 60, 0.9, '#8affd0', 2, 0, true);
    }
  }

  function hurtPlayer(dmg) {
    const p = run.player;
    if (p.inv > 0 || run.over) return;
    dmg *= 1 - run.stats.armor;
    p.hp -= dmg; p.inv = 0.7; run.shake = Math.max(run.shake, 5);
    S.play('hurt', 120);
    window.Retention.buzz('tap');
    if (p.hp <= 0) { p.hp = 0; playerDown(); }
  }

  function explode(x, y, R, dmg, src) {
    S.play('boom', 60);
    run.shake = Math.max(run.shake, src === 'enemy' ? 4 : 7);
    flash(x, y, R * 2.2, 0.35);
    decal(x, y, 'scorch', R * 0.8);
    if (run.booms) run.booms.push({ x, y, r: R, life: 0.45, max: 0.45 });
    for (let k = 0; k < 22; k++) {
      const a = Math.random() * 6.28, s = 60 + Math.random() * 220;
      part(x, y, Math.cos(a) * s, Math.sin(a) * s, 0.5, k % 3 ? '#ffb347' : '#ffe58a', 3 + Math.random() * 3, 0, true);
    }
    for (let k = 0; k < 12; k++) part(x, y, (Math.random() - 0.5) * 90, (Math.random() - 0.5) * 90, 1.4, 'rgba(60,56,52,.55)', 10 + Math.random() * 6, -25);
    if (src === 'enemy') {
      const p = run.player;
      if (Math.hypot(p.x - x, p.y - y) < R + p.r) hurtPlayer(dmg * (1 + 0.25 * run.di));
    } else {
      for (const e of run.enemies.slice()) {
        const d = Math.hypot(e.x - x, e.y - y);
        if (d < R + e.r) hurtEnemy(e, dmg, ((e.x - x) / (d || 1)) * 120, ((e.y - y) / (d || 1)) * 120);
      }
    }
    const tr0 = Math.floor((x - R) / T), tr1 = Math.floor((x + R) / T), tc0 = Math.floor((y - R) / T), tc1 = Math.floor((y + R) / T);
    for (let ty = tc0; ty <= tr1 + (tc1 - tr1); ty++) for (let tx = tr0; tx <= tr1; tx++) {
      if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) continue;
      const d = Math.hypot(tx * T + T / 2 - x, ty * T + T / 2 - y);
      if (d < R) damageTile(ty * MW + tx, (src === 'enemy' ? 18 : dmg * 0.9) * (1 - d / R * 0.5), src === 'enemy' ? 'enemy' : 'player');
    }
  }

  function updateEnemies(dt) {
    const p = run.player;
    const list = run.enemies;
    for (let n = list.length - 1; n >= 0; n--) {
      const e = list[n];
      if (e.hp <= 0) { list.splice(n, 1); continue; }
      e.pop = Math.max(0, e.pop - dt);
      for (const k in e.cd) e.cd[k] -= dt;
      let dx = p.x - e.x, dy = p.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      let mx = dx / dist, my = dy / dist, sp = e.speed;
      const b = D.ENEMIES[e.type];
      let chewTile = -1;
      if (e.type === 'bat') {
        const w = Math.sin(time * 5 + e.seed) * 0.6;
        const c = Math.cos(w), s = Math.sin(w);
        [mx, my] = [mx * c - my * s, mx * s + my * c];
      } else if (e.type === 'boss') {
        e.a1 -= dt; e.a2 -= dt;
        const rage = e.hp < e.max * 0.5;
        if (rage && !e.rage) { e.rage = true; showBig('!!!', 900); S.play('roar'); run.shake = 10; e.speed *= 1.35; }
        if (rage) { e.a3 -= dt; if (e.a3 <= 0) { // rock rain
          e.a3 = 4.5;
          for (let k = 0; k < 8 + run.di * 2; k++) { const a = Math.random() * 6.283, d = Math.random() * 170; run.rocks.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, t: 0.9 + Math.random() * 0.6, max: 1.3 }); }
        } }
        if (e.a1 <= 0) { // acid ring
          e.a1 = rage ? 2.3 : 3.4;
          for (let k = 0; k < (rage ? 16 : 12); k++) { const a = (k / 12) * 6.28 + time; run.foes.push({ x: e.x, y: e.y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, life: 3, dmg: 10 * (1 + 0.25 * run.di) }); }
        }
        if (e.a2 <= 0) { // call the brood
          e.a2 = 5.5;
          for (let k = 0; k < 4 + run.di; k++) spawnEnemy('mite', e.x + (Math.random() - 0.5) * 40, e.y + (Math.random() - 0.5) * 40);
          S.play('roar', 2000);
        }
        // the broodmother bores straight through rock
        const r = e.r * 0.8;
        for (let ty = Math.floor((e.y - r) / T); ty <= Math.floor((e.y + r) / T); ty++) for (let tx = Math.floor((e.x - r) / T); tx <= Math.floor((e.x + r) / T); tx++) {
          if (tx > 0 && ty > 0 && tx < MW - 1 && ty < MH - 1) { const i = ty * MW + tx; if (run.tiles[i] !== EMPTY && !sealed(run.tiles[i])) damageTile(i, b.chew * dt, 'enemy'); }
        }
      } else if (e.type === 'gloom') {
        const w = Math.sin(time * 3 + e.seed) * 0.9;
        const c = Math.cos(w), s = Math.sin(w);
        [mx, my] = [mx * c - my * s, mx * s + my * c];
      } else if (b.burrow) {
        // tunnels straight at you; can't be hit while under the rock
        const ti = tileAt(e.x, e.y);
        const was = e.under;
        e.under = ti >= 0 && run.tiles[ti] !== EMPTY;
        if (was !== e.under) { chips(e.x, e.y, STONE, 4); if (!e.under) e.stun = 0.5; }
        if (e.stun > 0) { e.stun -= dt; sp = 0; }
        if (e.under && Math.random() < dt * 8) part(e.x + (Math.random() - 0.5) * 12, e.y + 4, (Math.random() - 0.5) * 30, -40, 0.4, '#8a7a6a', 2, 120);
        if (!(e.stun > 0)) sp = e.under ? e.speed * 0.8 : e.speed * 1.1;
      } else {
        if (dist > T * 1.4 || !lineClear(e.x, e.y, p.x, p.y)) {
          const ti = tileAt(e.x, e.y);
          if (ti >= 0) {
            const x = ti % MW, y = (ti / MW) | 0;
            let best = -1, bd = run.flow[ti];
            for (let k = 0; k < 8; k++) {
              const ox = [1, -1, 0, 0, 1, 1, -1, -1][k], oy = [0, 0, 1, -1, 1, -1, 1, -1][k];
              const nx = x + ox, ny = y + oy;
              if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
              const j = ny * MW + nx;
              if (k >= 4 && (run.tiles[y * MW + nx] !== EMPTY || run.tiles[ny * MW + x] !== EMPTY || run.tiles[j] !== EMPTY)) continue;
              const v = run.flow[j] + (k >= 4 ? 0.4 : 0);
              if (v < bd) { bd = v; best = j; }
            }
            if (best >= 0) {
              const tx = (best % MW) * T + T / 2, ty = ((best / MW) | 0) * T + T / 2;
              const ddx = tx - e.x, ddy = ty - e.y, dd = Math.hypot(ddx, ddy) || 1;
              mx = ddx / dd; my = ddy / dd;
              if (run.tiles[best] !== EMPTY) chewTile = best;
            }
          }
        }
        if (b.ranged && dist < 160 && lineClear(e.x, e.y, p.x, p.y)) {
          sp = dist < 110 ? -e.speed * 0.5 : 0;
          e.shoot -= dt;
          if (e.shoot <= 0) {
            e.shoot = 3.0;
            run.foes.push({ x: e.x, y: e.y, vx: (dx / dist) * 120, vy: (dy / dist) * 120, life: 2.6, dmg: 7 * (1 + 0.25 * run.di) });
          }
        }
        if (b.healer) {
          if (dist < 150 && lineClear(e.x, e.y, p.x, p.y)) sp = dist < 120 ? -e.speed : 0;
          e.heal -= dt;
          if (e.heal <= 0) {
            e.heal = 3.2;
            ring(e.x, e.y, 110, '#4fdcaa', 0.6);
            for (const o of list) if (o !== e && o.type !== 'boss' && o.hp > 0 && Math.hypot(o.x - e.x, o.y - e.y) < 110) {
              const h = o.max * 0.3; o.hp = Math.min(o.max, o.hp + h);
              part(o.x, o.y - o.r, 0, -40, 0.6, '#8affd0', 2, 0, true);
            }
          }
        }
        if (b.charge) {
          e.dcd -= dt;
          if (e.tele > 0) { // wind-up: stands still, then rushes
            e.tele -= dt; sp = 0; mx = e.cx; my = e.cy;
            if (e.tele <= 0) { e.dash = 0.45; S.play('throw', 200); }
          } else if (e.dash > 0) {
            e.dash -= dt; mx = e.cx; my = e.cy; sp = 290;
            if (Math.random() < 0.5) part(e.x, e.y + 6, -mx * 40, -my * 40, 0.3, '#8a7a6a', 3, 0);
            const ti = tileAt(e.x + mx * (e.r + 4), e.y + my * (e.r + 4));
            if (ti >= 0 && run.tiles[ti] !== EMPTY && !sealed(run.tiles[ti])) damageTile(ti, 60, 'enemy');
            if (e.dash <= 0) e.dcd = 3.2 + Math.random();
          } else if (e.dcd <= 0 && dist < 190 && lineClear(e.x, e.y, p.x, p.y)) {
            e.tele = 0.9; e.cx = dx / dist; e.cy = dy / dist; sp = 0;
          }
        }
        if (b.boom) {
          if (e.fuse < 0 && dist < 34) e.fuse = 0.75;
          if (e.fuse >= 0) { sp = 0; e.fuse -= dt; if (e.fuse <= 0) { e.hp = 0; explode(e.x, e.y, 58, 16, 'enemy'); run.kills++; drop(e.x, e.y, 'gem', e.xp); continue; } }
        }
      }
      e.vx = mx * sp; e.vy = my * sp;
      e.x += (e.vx + e.kx) * dt; e.y += (e.vy + e.ky) * dt;
      const kd = Math.pow(0.002, dt); e.kx *= kd; e.ky *= kd;
      if (!b.fly && !b.burrow && e.type !== 'boss') {
        collide(e);
        if (chewTile >= 0) {
          const cx = (chewTile % MW) * T + T / 2, cy = ((chewTile / MW) | 0) * T + T / 2;
          if (Math.hypot(cx - e.x, cy - e.y) < T / 2 + e.r + 6) damageTile(chewTile, b.chew * dt, 'enemy');
        }
      }
      e.x = Math.max(T, Math.min((MW - 1) * T, e.x)); e.y = Math.max(T, Math.min((MH - 1) * T, e.y));
      if (dist < e.r + p.r - 2 && b.dmg > 0 && !e.under && !(e.stun > 0)) hurtPlayer(e.dmg);
    }
    // keep foes from stacking on one spot
    for (let a = 0; a < list.length; a++) {
      const e = list[a];
      if (e.type === 'bat' || e.type === 'gloom' || e.under) continue;
      for (let c = a + 1; c < list.length; c++) {
        const f = list[c];
        if (f.type === 'bat' || f.type === 'gloom' || f.under) continue;
        const dx = f.x - e.x, dy = f.y - e.y, rr = e.r + f.r - 4;
        if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr || d2 < 0.01) continue;
        const d = Math.sqrt(d2), push = (rr - d) / 2, ux = dx / d, uy = dy / d;
        const we = e.type === 'boss' ? 0 : 1, wf = f.type === 'boss' ? 0 : 1;
        e.x -= ux * push * we * (wf ? 1 : 2); e.y -= uy * push * we * (wf ? 1 : 2);
        f.x += ux * push * wf * (we ? 1 : 2); f.y += uy * push * wf * (we ? 1 : 2);
      }
    }
  }

  // ---------- weapons ----------
  function updateWeapons(dt) {
    const p = run.player, st = run.stats;
    for (const w of run.weapons) {
      const s = wstats(w);
      w.t -= dt;
      if (w.id === 'pick') {
        if (w.t > 0) continue;
        const tg = nearest(p.x, p.y, 240);
        const base = tg ? Math.atan2(tg.y - p.y, tg.x - p.x) : Math.atan2(p.fy, p.fx);
        for (let k = 0; k < s.count; k++) {
          const a = base + (k - (s.count - 1) / 2) * 0.55;
          run.shots.push({ kind: 'pick', x: p.x, y: p.y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, life: 0.45, back: false, dmg: s.dmg, hit: new Set(), spin: 0 });
        }
        S.play('throw', 80);
        w.t = s.cd * st.cd;
      } else if (w.id === 'rivet') {
        if (w.t > 0) continue;
        const tg = nearest(p.x, p.y, 300);
        if (!tg) { w.t = 0.1; continue; }
        const base = Math.atan2(tg.y - p.y, tg.x - p.x);
        for (let k = 0; k < s.count; k++) {
          const a = base + (k - (s.count - 1) / 2) * 0.14;
          run.shots.push({ kind: 'rivet', x: p.x, y: p.y - 4, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, life: 0.7, dmg: s.dmg, ang: a });
        }
        muzzle(p.x, p.y, base);
        S.play('shoot', 60);
        w.t = s.cd * st.cd;
      } else if (w.id === 'flame') {
        const tg = nearest(p.x, p.y, s.range + 30);
        const want = tg ? Math.atan2(tg.y - p.y, tg.x - p.x) : Math.atan2(p.fy, p.fx);
        let da = want - w.aim; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283;
        w.aim += da * Math.min(1, dt * 10);
        w.on = !!tg || p.moving;
        if (!w.on) continue;
        for (let k = 0; k < 3; k++) {
          const a = w.aim + (Math.random() - 0.5) * s.arc * 1.6, sp2 = s.range * (2 + Math.random() * 1.5);
          part(p.x + Math.cos(w.aim) * 10, p.y + Math.sin(w.aim) * 10, Math.cos(a) * sp2, Math.sin(a) * sp2, 0.32, Math.random() < 0.5 ? '#ff7a2a' : '#ffd24a', 4 + Math.random() * 4, -30, true);
        }
        if (w.t > 0) continue;
        w.t = s.cd * st.cd;
        for (const e of run.enemies.slice()) {
          const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
          if (d > s.range + e.r) continue;
          let da2 = Math.atan2(dy, dx) - w.aim; while (da2 > Math.PI) da2 -= 6.283; while (da2 < -Math.PI) da2 += 6.283;
          if (Math.abs(da2) < s.arc || d < e.r + 14) hurtEnemy(e, s.dmg, 0, 0);
        }
        damageTile(tileAt(p.x + Math.cos(w.aim) * 30, p.y + Math.sin(w.aim) * 30), s.dmg * 0.6, 'player');
      } else if (w.id === 'wisp') {
        w.ang += dt * 3.3;
        w.pos = [];
        for (let k = 0; k < s.count; k++) {
          const a = w.ang + (k / s.count) * 6.283;
          const x = p.x + Math.cos(a) * s.radius, y = p.y + Math.sin(a) * s.radius;
          w.pos.push([x, y]);
          for (const e of run.enemies) {
            if ((e.cd.wisp || 0) > 0) continue;
            if (Math.abs(e.x - x) < e.r + 10 && Math.abs(e.y - y) < e.r + 10) { e.cd.wisp = 0.45; hurtEnemy(e, s.dmg, (e.x - p.x) * 0.8, (e.y - p.y) * 0.8); }
          }
        }
      } else if (w.id === 'dyna') {
        if (w.t > 0) continue;
        w.t = s.cd * st.cd;
        for (let k = 0; k < s.count; k++) {
          const near = run.enemies.filter((e) => Math.hypot(e.x - p.x, e.y - p.y) < 230);
          let tx, ty;
          if (near.length) { const e = near[Math.floor(Math.random() * near.length)]; tx = e.x; ty = e.y; }
          else { const a = Math.random() * 6.28; tx = p.x + Math.cos(a) * 90; ty = p.y + Math.sin(a) * 90; }
          run.shots.push({ kind: 'dyna', x: p.x, y: p.y, sx: p.x, sy: p.y, tx, ty, t: 0, dur: 0.55, fuse: 0.3 + k * 0.12, dmg: s.dmg, radius: s.radius });
        }
        S.play('throw', 80);
      } else if (w.id === 'quake') {
        if (w.t > 0) continue;
        w.t = s.cd * st.cd;
        S.play('stomp');
        run.shake = Math.max(run.shake, 3);
        run.shots.push({ kind: 'ring', x: p.x, y: p.y, r: 10, max: s.radius, life: 0.35 });
        for (const e of run.enemies.slice()) {
          const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
          if (d < s.radius + e.r) hurtEnemy(e, s.dmg, (dx / d) * 260, (dy / d) * 260);
        }
      } else if (w.id === 'bolt') {
        if (w.t > 0) continue;
        let tg = nearest(p.x, p.y, 260);
        if (!tg) { w.t = 0.15; continue; }
        w.t = s.cd * st.cd;
        const hit = new Set(), pts = [[p.x, p.y - 8]];
        for (let j = 0; j <= s.jumps && tg; j++) {
          hit.add(tg); pts.push([tg.x, tg.y]);
          hurtEnemy(tg, s.dmg * (j ? 0.85 : 1), 0, 0);
          let nb = null, bd = 140 * 140;
          for (const e of run.enemies) { if (hit.has(e) || e.under || e.hp <= 0) continue; const d = (e.x - tg.x) ** 2 + (e.y - tg.y) ** 2; if (d < bd) { bd = d; nb = e; } }
          tg = nb;
        }
        run.zaps.push({ pts, life: 0.18 });
        flash(pts[1][0], pts[1][1], 90, 0.2);
        S.play('shoot', 60);
      } else if (w.id === 'spikes') {
        if (w.t > 0) continue;
        w.t = s.cd * st.cd;
        run.shots.push({ kind: 'spike', x: p.x - p.fx * 10, y: p.y - p.fy * 10 + 4, r: s.radius, life: s.life, max: s.life, dmg: s.dmg, seed: Math.random() * 100 });
      }
    }
  }

  function updateShots(dt) {
    const p = run.player;
    for (let n = run.shots.length - 1; n >= 0; n--) {
      const s = run.shots[n];
      let dead = false;
      if (s.kind === 'pick') {
        s.spin += dt * 18;
        if (!s.back) {
          s.life -= dt;
          const i = tileAt(s.x + s.vx * dt, s.y + s.vy * dt);
          if (solidI(i)) { damageTile(i, s.dmg * 0.9 * (run.stats.mine / 24), 'player'); s.back = true; s.hit.clear(); }
          else { s.x += s.vx * dt; s.y += s.vy * dt; }
          if (s.life <= 0) { s.back = true; s.hit.clear(); }
        } else {
          const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy) || 1;
          s.x += (dx / d) * 400 * dt; s.y += (dy / d) * 400 * dt;
          if (d < 16) dead = true;
        }
        for (const e of run.enemies) {
          if (s.hit.has(e)) continue;
          if (Math.abs(e.x - s.x) < e.r + 10 && Math.abs(e.y - s.y) < e.r + 10) { s.hit.add(e); hurtEnemy(e, s.dmg, s.vx * 0.15, s.vy * 0.15); }
        }
      } else if (s.kind === 'rivet') {
        s.life -= dt;
        s.x += s.vx * dt; s.y += s.vy * dt;
        const i = tileAt(s.x, s.y);
        if (solidI(i)) { damageTile(i, s.dmg * 0.9, 'player'); dead = true; }
        else for (const e of run.enemies) {
          if (Math.abs(e.x - s.x) < e.r + 3 && Math.abs(e.y - s.y) < e.r + 3) { hurtEnemy(e, s.dmg, s.vx * 0.08, s.vy * 0.08); dead = true; break; }
        }
        if (s.life <= 0) dead = true;
      } else if (s.kind === 'dyna') {
        if (s.t < s.dur) {
          s.t += dt;
          const k = Math.min(1, s.t / s.dur);
          s.x = s.sx + (s.tx - s.sx) * k; s.y = s.sy + (s.ty - s.sy) * k - Math.sin(k * Math.PI) * 40;
        } else {
          s.fuse -= dt;
          if (Math.random() < 0.6) part(s.x + 2, s.y - 10, (Math.random() - 0.5) * 40, -60, 0.25, '#ffe58a', 2, 0, true);
          if (s.fuse <= 0) { explode(s.x, s.y, s.radius, s.dmg, 'player'); dead = true; }
        }
      } else if (s.kind === 'ring') {
        s.life -= dt; s.r += (s.max - s.r) * Math.min(1, dt * 14);
        if (s.life <= 0) dead = true;
      } else if (s.kind === 'spike') {
        s.life -= dt;
        for (const e of run.enemies) {
          if (e.under || (e.cd.spike || 0) > 0 || D.ENEMIES[e.type].fly) continue;
          if (Math.abs(e.x - s.x) < s.r + e.r * 0.5 && Math.abs(e.y - s.y) < s.r * 0.7 + e.r * 0.5) { e.cd.spike = 0.4; hurtEnemy(e, s.dmg, 0, 0); }
        }
        if (s.life <= 0) dead = true;
      }
      if (dead) run.shots.splice(n, 1);
    }
    for (let n = run.foes.length - 1; n >= 0; n--) {
      const f = run.foes[n];
      f.life -= dt; f.x += f.vx * dt; f.y += f.vy * dt;
      let dead = f.life <= 0 || solidI(tileAt(f.x, f.y));
      if (!dead && Math.hypot(f.x - p.x, f.y - p.y) < p.r + 5) { hurtPlayer(f.dmg); dead = true; }
      if (dead) run.foes.splice(n, 1);
    }
  }

  // ---------- player ----------
  function updatePlayer(dt) {
    const p = run.player, st = run.stats;
    let ix = input.x, iy = input.y;
    const kx = (input.keys.ArrowRight || input.keys.KeyD ? 1 : 0) - (input.keys.ArrowLeft || input.keys.KeyA ? 1 : 0);
    const ky = (input.keys.ArrowDown || input.keys.KeyS ? 1 : 0) - (input.keys.ArrowUp || input.keys.KeyW ? 1 : 0);
    if (kx || ky) { const l = Math.hypot(kx, ky); ix = kx / l; iy = ky / l; }
    const len = Math.hypot(ix, iy);
    p.moving = len > 0.15;
    if (p.moving) {
      p.fx = ix / len; p.fy = iy / len; p.walkT += dt * 9;
      run.dustT -= dt;
      if (run.dustT <= 0) { run.dustT = 0.14; part(p.x - p.fx * 6 + (Math.random() - 0.5) * 6, p.y + 12, -p.fx * 20, -10, 0.45, 'rgba(200,180,150,.45)', 4, -10); }
    }
    const ox = p.x, oy = p.y;
    p.x += ix * st.speed * dt; p.y += iy * st.speed * dt;
    collide(p);
    // walking into rock digs it
    if (p.moving) {
      const moved = Math.hypot(p.x - ox, p.y - oy);
      const tx = p.x + p.fx * (p.r + 6), ty = p.y + p.fy * (p.r + 6);
      const i = tileAt(tx, ty);
      if (moved < st.speed * dt * 0.7 && solidI(i)) {
        damageTile(i, st.mine * dt, 'player');
        p.mineT -= dt;
        if (p.mineT <= 0) { p.mineT = 0.22; S.play('dig', 150); }
      }
    }
    p.inv = Math.max(0, p.inv - dt);
    if (st.regen) p.hp = Math.min(st.maxHp, p.hp + st.regen * dt);
    // flow field follows the player
    run.flowT -= dt;
    const pt = tileAt(p.x, p.y);
    if ((run.flowDirty || pt !== run.flowTile) && run.flowT <= 0) { computeFlow(); run.flowT = 0.25; }
  }

  function updatePickups(dt) {
    const p = run.player, st = run.stats;
    for (let n = run.pickups.length - 1; n >= 0; n--) {
      const k = run.pickups[n];
      k.t += dt;
      k.x += k.vx * dt; k.y += k.vy * dt;
      const fr = Math.pow(0.02, dt); k.vx *= fr; k.vy *= fr;
      const dx = p.x - k.x, dy = p.y - k.y, d = Math.hypot(dx, dy) || 1;
      if (!k.mag && d < st.magnet && k.t > 0.25) k.mag = true;
      if (k.mag) { const s = 260 + k.t * 60; k.x += (dx / d) * s * dt; k.y += (dy / d) * s * dt; }
      if (d < p.r + 8 && k.t > 0.2) {
        run.pickups.splice(n, 1);
        if (k.kind === 'gem' || k.kind === 'big') { gainXp(k.v); S.play('gem', 40); }
        else if (k.kind === 'gold') { run.gold += k.v * st.greed; S.play('gold', 50); text(p.x, p.y - 20, '+' + k.v, '#ffd35a', 12); }
        else if (k.kind === 'meat') { p.hp = Math.min(st.maxHp, p.hp + k.v); text(p.x, p.y - 20, '+' + k.v, '#7dff7a', 14); S.play('gem'); }
      }
    }
    if (run.pickups.length > 300) { // merge far gems so phones stay fast
      const old = run.pickups.splice(0, 60);
      let v = 0; for (const o of old) if (o.kind === 'gem' || o.kind === 'big') v += o.v; else run.pickups.push(o);
      if (v) run.pickups.push({ x: p.x + 60, y: p.y, kind: 'big', v, vx: 0, vy: 0, mag: true, t: 1 });
    }
  }

  function gainXp(v) {
    run.xp += v;
    while (run.xp >= xpNeed(run.level)) {
      run.xp -= xpNeed(run.level); run.level++; run.pendingLevels++;
      const p = run.player;
      ring(p.x, p.y, 120, '#7fd0ff', 0.6); flash(p.x, p.y, 220, 0.6);
      for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283; part(p.x, p.y, Math.cos(a) * 160, Math.sin(a) * 160, 0.6, k % 2 ? '#7fd0ff' : '#fff6c8', 3, 0, true); }
    }
  }

  function updateFx(dt) {
    for (let n = run.parts.length - 1; n >= 0; n--) {
      const q = run.parts[n];
      q.life -= dt; if (q.life <= 0) { run.parts.splice(n, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.grav * dt;
      const f = Math.pow(0.05, dt); q.vx *= f; q.vy *= f;
    }
    for (let n = run.texts.length - 1; n >= 0; n--) { const q = run.texts[n]; q.life -= dt; q.y -= 30 * dt; if (q.life <= 0) run.texts.splice(n, 1); }
    for (let n = run.lights.length - 1; n >= 0; n--) { const q = run.lights[n]; q.life -= dt; if (q.life <= 0) run.lights.splice(n, 1); }
    for (let n = run.rings.length - 1; n >= 0; n--) { const q = run.rings[n]; q.life -= dt; if (q.life <= 0) run.rings.splice(n, 1); }
    if (run.zaps) for (let n = run.zaps.length - 1; n >= 0; n--) { run.zaps[n].life -= dt; if (run.zaps[n].life <= 0) run.zaps.splice(n, 1); }
    if (run.booms) for (let n = run.booms.length - 1; n >= 0; n--) { run.booms[n].life -= dt; if (run.booms[n].life <= 0) run.booms.splice(n, 1); }
    if (run.muzz) for (let n = run.muzz.length - 1; n >= 0; n--) { run.muzz[n].life -= dt; if (run.muzz[n].life <= 0) run.muzz.splice(n, 1); }
    if (run.player.aimT > 0) run.player.aimT -= dt;
    run.shake = Math.max(0, run.shake - dt * 25);
  }

  function update(dt) {
    run.t += dt;
    updatePlayer(dt);
    updateWeapons(dt);
    updateShots(dt);
    if (!run.over) { spawner(dt); updateLayer(dt); }
    updateEnemies(dt);
    updatePickups(dt);
    updateFx(dt);
    if (!paused && !run.over) {
      if (run.pendingChests > 0) { run.pendingChests--; openLevelUp('chest'); }
      else if (run.pendingLevels > 0) { run.pendingLevels--; openLevelUp('level'); }
    }
  }

  // ---------- rendering ----------
  function blockSprite(t, v, m) {
    const key = t * 256 + v * 16 + m;
    if (!sprites.blocks[key] && ++sprites.blockN > 700) { sprites.blocks = {}; sprites.blockN = 1; } // keep memory bounded
    return sprites.blocks[key] || (sprites.blocks[key] = A.makeBlock(t, sprites.P, v, m, ps, T));
  }

  // cinematic layers: a half-resolution light map and a film-grain tile
  let lightCv = null, lightCtx = null, grainCv = null, lastLook = 0;
  function grainTile() {
    if (grainCv) return grainCv;
    grainCv = document.createElement('canvas'); grainCv.width = grainCv.height = 160;
    const g = grainCv.getContext('2d'), im = g.createImageData(160, 160);
    for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (Math.random() - 0.5) * 110; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
    return grainCv;
  }
  const angTo = (cur, want, k) => { let d = want - cur; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; return cur + d * k; };

  function overlay3d(R, p) {
    const c = ctx;
    const pr = (x, y, h) => { const s = window.R3D.project(x, y, h); return [s[0] * dpr, s[1] * dpr]; };
    // vignette and film grain
    const v = c.createRadialGradient(cv.width / 2, cv.height / 2, Math.min(cv.width, cv.height) * 0.35, cv.width / 2, cv.height / 2, Math.max(cv.width, cv.height) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
    c.fillStyle = v; c.fillRect(0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.07;
    c.save(); c.translate((Math.random() * 160) | 0, (Math.random() * 160) | 0); c.fillStyle = c.createPattern(grainTile(), 'repeat'); c.fillRect(-160, -160, cv.width + 160, cv.height + 160); c.restore();
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    // warnings on the ground: falling rock, charge lanes
    if (R.rocks) for (const r of R.rocks) {
      const [x, y] = pr(r.x, r.y, 0), [x2] = pr(r.x + 24, r.y, 0), rr = Math.abs(x2 - x);
      c.strokeStyle = ((time * 8) | 0) % 2 ? 'rgba(255,60,50,.9)' : 'rgba(255,176,46,.9)'; c.lineWidth = 2 * dpr; c.setLineDash([6 * dpr, 5 * dpr]);
      c.beginPath(); c.ellipse(x, y, rr, rr * 0.95, 0, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    }
    if (R.enemies) for (const e of R.enemies) if (e.tele > 0) {
      const [x0, y0] = pr(e.x + e.cx * 14, e.y + e.cy * 14, 1), [x1, y1] = pr(e.x + e.cx * 190, e.y + e.cy * 190, 1);
      c.strokeStyle = ((time * 16) | 0) % 2 ? 'rgba(255,50,40,.8)' : 'rgba(255,50,40,.35)'; c.lineWidth = 3 * dpr; c.setLineDash([8 * dpr, 6 * dpr]);
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]);
    }
    const bar = (x, y, h, w, f, col, bh) => {
      const [sx, sy] = pr(x, y, h), [sx2] = pr(x + w, y, h), bw = Math.round(Math.abs(sx2 - sx)), hh = Math.max(2, Math.round(bh * dpr));
      const bx = Math.round(sx - bw / 2), by = Math.round(sy);
      c.fillStyle = 'rgba(0,0,0,.65)'; c.fillRect(bx - 1, by - 1, bw + 2, hh + 2);
      c.fillStyle = col; c.fillRect(bx, by, Math.max(0, bw * f), hh);
    };
    if (run) {
      if (R.enemies) for (const e of R.enemies) if (!e.under && e.hp < e.max && e.type !== 'boss') bar(e.x, e.y, e.r * 2.2 + 10, Math.max(14, e.r * 1.6), e.hp / e.max, e.elite ? '#ff5a3a' : '#d84a3a', 2);
      bar(p.x, p.y, 44, 28, p.hp / run.stats.maxHp, p.hp / run.stats.maxHp < 0.3 ? '#ff3a3a' : '#7ad86a', 3);
    }
    if (mode === 'menu') {
      const g = c.createLinearGradient(0, 0, 0, cv.height);
      g.addColorStop(0, 'rgba(5,7,10,.55)'); g.addColorStop(0.35, 'rgba(5,7,10,0)'); g.addColorStop(0.7, 'rgba(5,7,10,0)'); g.addColorStop(1, 'rgba(5,7,10,.7)');
      c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
    }
    const txt = (str, x, y, col, size) => {
      c.font = '600 ' + Math.round(size * dpr) + 'px Oswald, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = Math.max(2, size * 0.22) * dpr; c.strokeText(str, x, y);
      c.fillStyle = col; c.fillText(str, x, y);
    };
    const [pcx, pcy] = pr(p.x, p.y, 0);
    const arrow = (wx, wy, color, label) => {
      const dx = wx - p.x, dy = wy - p.y, d = Math.hypot(dx, dy);
      if (d < 110) return;
      const a = Math.atan2(dy, dx), R0 = Math.min(cv.width, cv.height) * 0.36;
      const ax = pcx + Math.cos(a) * R0, ay = pcy + Math.sin(a) * R0 * 1.25;
      c.save(); c.translate(ax, ay); c.rotate(a); c.scale(dpr, dpr);
      c.globalAlpha = 0.75 + Math.sin(time * 6) * 0.25;
      c.strokeStyle = color; c.lineWidth = 2.4; c.lineJoin = 'miter';
      for (const o of [-6, 2]) { c.beginPath(); c.moveTo(o - 5, -9); c.lineTo(o + 5, 0); c.lineTo(o - 5, 9); c.stroke(); }
      c.restore(); c.globalAlpha = 1;
      if (label) txt(label, ax, ay + 20 * dpr, color, 12);
    };
    if (run && R.lift) arrow(R.lift.x, R.lift.y, '#ffb02e', Math.round(Math.hypot(R.lift.x - p.x, R.lift.y - p.y) / T) + ' M');
    if (run && R.pod && R.pod.fall <= 0) arrow(R.pod.x, R.pod.y, '#7ad86a', '');
    if (R.texts) {
      for (const q of R.texts) { const [x, y] = pr(q.x, q.y, 30); c.globalAlpha = Math.min(1, q.life * 3); txt(q.s, x, y, q.color, q.size >= 18 ? 18 : q.size >= 13 ? 12 : 10); }
      c.globalAlpha = 1;
    }
    if (run && run.player.inv > 0.3 && run.player.inv <= 0.7) {
      const g = c.createRadialGradient(cv.width / 2, cv.height / 2, cv.height * 0.3, cv.width / 2, cv.height / 2, cv.height * 0.75);
      g.addColorStop(0, 'rgba(160,0,0,0)'); g.addColorStop(1, 'rgba(160,0,0,' + (run.player.inv - 0.3) * 1.2 + ')');
      c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
    }
  }

  function render() {
    const c = ctx, INK = A.INK, H = A.BLOCK_H;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    const R = run || menuScene;
    if (!R) { c.fillStyle = '#0b0f14'; c.fillRect(0, 0, cv.width, cv.height); return; }
    ensureSprites(R.di);
    const P = sprites.P, p = R.player;
    c.fillStyle = '#07090c'; c.fillRect(0, 0, cv.width, cv.height);
    const vw = cv.width / ps, vh = cv.height / ps;
    let camX = p.x - vw / 2, camY = p.y - vh / 2 + (mode === 'menu' ? vh * 0.07 : -12);
    camX = Math.max(-T, Math.min(MW * T + T - vw, camX)); camY = Math.max(-T - H, Math.min(MH * T + T - vh, camY));
    if (R.shake) { camX += (Math.random() - 0.5) * R.shake; camY += (Math.random() - 0.5) * R.shake; }
    camX = Math.round(camX * ps) / ps; camY = Math.round(camY * ps) / ps;
    const X = (wx) => (wx - camX) * ps, Y = (wy) => (wy - camY) * ps;
    const at = (x, y, fn) => { c.save(); c.translate(X(x), Y(y)); c.scale(ps, ps); c.lineJoin = 'round'; c.lineCap = 'round'; fn(c); c.restore(); };
    const ell = (x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, Math.PI * 2); };
    const tx0 = Math.max(0, Math.floor(camX / T)), tx1 = Math.min(MW - 1, Math.floor((camX + vw) / T));
    const ty0 = Math.max(0, Math.floor(camY / T)), ty1 = Math.min(MH - 1, Math.floor((camY + vh + H) / T));
    const tiles = R.tiles, hp = R.hp;
    const isWall = (t) => t !== EMPTY && t !== CHEST;
    const cellX = (tx) => Math.round(X(tx * T)), cellY = (ty) => Math.round(Y(ty * T));
    const vhash = (tx, ty) => { let v = (tx * 73856093) ^ (ty * 19349663); v = Math.imul(v ^ (v >>> 16), 0x45d9f3b); v = Math.imul(v ^ (v >>> 16), 0x45d9f3b); v = ((v ^ (v >>> 16)) >>> 0) % 14; return v > 7 ? 0 : v; };
    const onScreen = (x, y, m) => x > camX - m && x < camX + vw + m && y > camY - m && y < camY + vh + m;

    // where everyone looks: the soldier tracks the nearest foe, otherwise faces the way they walk
    {
      let want = p.look === undefined ? 0 : p.look, best = 300 * 300;
      if (p.aimT > 0) want = p.aimA;
      else {
        let tg = null;
        if (R.enemies) for (const e of R.enemies) { if (e.under) continue; const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2; if (d < best) { best = d; tg = e; } }
        if (tg) want = Math.atan2(tg.y - p.y, tg.x - p.x);
        else if (p.moving) want = Math.atan2(p.fy, p.fx);
        else if (mode === 'menu') want = -0.5 + Math.sin(time * 0.4) * 0.9;
      }
      p.look = p.look === undefined ? want : angTo(p.look, want, 0.22);
      if (R.enemies) for (const e of R.enemies) {
        const sp = Math.hypot(e.vx || 0, e.vy || 0);
        const w2 = (e.tele > 0 || e.dash > 0) ? Math.atan2(e.cy, e.cx) : sp > 8 ? Math.atan2(e.vy, e.vx) : Math.atan2(p.y - e.y, p.x - e.x);
        e.look = e.look === undefined ? w2 : angTo(e.look, w2, 0.15);
      }
    }

    if (window.R3D && window.R3D.ok) { // real 3D scene; the 2D canvas only carries the overlay
      window.R3D.frame(R, { P, time, mode, di: R.di, cx: camX + vw / 2, cy: camY + vh / 2, vh, aspect: cv.width / cv.height, cssW, cssH, dpr,
        hero: dwarfById(R.dwarf), tileHp: TILE_HP, flameLv: (l) => D.WEAPONS.flame.lv(l) });
      c.clearRect(0, 0, cv.width, cv.height);
      overlay3d(R, p);
      return;
    }
    // ---- floor ----
    const items = [];
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const i = ty * MW + tx, t = tiles[i];
      if (isWall(t)) continue;
      const sx = cellX(tx), sy = cellY(ty), w = cellX(tx + 1) - sx, h = cellY(ty + 1) - sy;
      A.texTile(c, sprites.tex.floor, sprites.tex, (tx & 3) + (ty & 3) * 4, sx, sy, w, h, T);
      const dv = vhash(tx, ty); if (dv >= 1 && dv <= 5) c.drawImage(sprites.floor[0][dv], sx, sy, w, h);
      // contact shadows at the foot of the rock
      if (ty > 0 && isWall(tiles[i - MW])) { const gr = c.createLinearGradient(0, sy, 0, sy + 12 * ps); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(sx, sy, w, Math.ceil(12 * ps)); }
      if (tx > 0 && isWall(tiles[i - 1])) { const gr = c.createLinearGradient(sx, 0, sx + 8 * ps, 0); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(sx, sy, Math.ceil(8 * ps), h); }
      if (tx < MW - 1 && isWall(tiles[i + 1])) { const gr = c.createLinearGradient(sx + w, 0, sx + w - 6 * ps, 0); gr.addColorStop(0, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(sx + w - Math.ceil(6 * ps), sy, Math.ceil(6 * ps), h); }
      if (t === CHEST) items.push({ y: ty * T + 20, fn: () => draw(sprites.bits.chest, tx * T + 16, ty * T + 18) });
    }
    // ---- stains: alien ichor and blast scorch ----
    if (R.decals) for (const d of R.decals) {
      if (!onScreen(d.x, d.y, 60)) continue;
      at(d.x, d.y, () => {
        c.rotate(d.rot); c.globalAlpha = d.a;
        const r = A.rng(d.seed), rr = d.r;
        if (d.kind === 'scorch') {
          const g = c.createRadialGradient(0, 0, 0, 0, 0, rr * 1.4); g.addColorStop(0, 'rgba(8,6,4,.85)'); g.addColorStop(0.5, 'rgba(14,10,8,.5)'); g.addColorStop(1, 'rgba(20,16,12,0)');
          c.fillStyle = g; ell(0, 0, rr * 1.4, rr * 1.2); c.fill();
          c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.2;
          for (let k = 0; k < 9; k++) { const a = r() * 6.28, l = rr * (0.8 + r() * 0.9); c.beginPath(); c.moveTo(Math.cos(a) * rr * 0.4, Math.sin(a) * rr * 0.4); c.lineTo(Math.cos(a) * l, Math.sin(a) * l); c.stroke(); }
        } else {
          c.fillStyle = d.col;
          ell(0, 0, rr * 0.75, rr * 0.55); c.fill();
          for (let k = 0; k < 7; k++) { const a = r() * 6.28, l = rr * (0.5 + r() * 0.9), s2 = rr * (0.12 + r() * 0.22); ell(Math.cos(a) * l, Math.sin(a) * l, s2, s2 * 0.8); c.fill(); }
          c.fillStyle = 'rgba(0,0,0,.28)'; ell(rr * 0.1, rr * 0.1, rr * 0.45, rr * 0.3); c.fill();
          c.fillStyle = 'rgba(255,255,220,.18)'; ell(-rr * 0.25, -rr * 0.2, rr * 0.2, rr * 0.1); c.fill();
        }
        c.globalAlpha = 1;
      });
    }

    const draw = (spr, x, y, flip, sc, white) => {
      sc = sc || 1;
      const w = spr.width * sc, h = spr.height * sc;
      const top = Y(y) - spr.oy * ps * sc;
      if (flip) {
        const left = X(x) + spr.ox * ps * sc - w;
        c.save(); c.translate(left + w, top); c.scale(-1, 1);
        c.drawImage(spr, 0, 0, w, h);
        if (white && spr.white) { c.globalAlpha = white; c.drawImage(spr.white, 0, 0, w, h); c.globalAlpha = 1; }
        c.restore();
      } else {
        const left = X(x) - spr.ox * ps * sc;
        c.drawImage(spr, left, top, w, h);
        if (white && spr.white) { c.globalAlpha = white; c.drawImage(spr.white, left, top, w, h); c.globalAlpha = 1; }
      }
    };
    const drawRot = (spr, x, y, a, sc, white) => { // sprites seen from above turn to face where they go
      sc = sc || 1;
      const w = spr.width * sc, h = spr.height * sc;
      c.save(); c.translate(X(x), Y(y)); c.rotate(a);
      c.drawImage(spr, -spr.ox * ps * sc, -spr.oy * ps * sc, w, h);
      if (white && spr.white) { c.globalAlpha = white; c.drawImage(spr.white, -spr.ox * ps * sc, -spr.oy * ps * sc, w, h); }
      c.restore();
    };
    const B = sprites.bits;

    // ---- things flat on the ground ----
    if (R.shots) for (const s of R.shots) if (s.kind === 'spike') { // proximity mine with a blinking arming light
      c.globalAlpha = Math.min(1, s.life / 0.6);
      draw(B.mine, s.x, s.y);
      if (((time * 3 + s.seed) | 0) % 2) at(s.x, s.y, () => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 6); g.addColorStop(0, 'rgba(255,60,40,.9)'); g.addColorStop(1, 'rgba(255,60,40,0)'); c.fillStyle = g; ell(0, 0, 6, 6); c.fill(); });
      c.globalAlpha = 0.12; at(s.x, s.y, () => { c.strokeStyle = '#ff3a2a'; c.lineWidth = 0.6; ell(0, 0, s.r, s.r); c.stroke(); });
      c.globalAlpha = 1;
    }
    if (R.rocks) for (const r of R.rocks) {
      const k = 1 - Math.max(0, r.t) / r.max;
      at(r.x, r.y, () => {
        c.fillStyle = 'rgba(0,0,0,' + (0.25 + k * 0.35) + ')'; ell(0, 0, 10 + 14 * k, 6 + 8 * k); c.fill();
        c.strokeStyle = ((time * 8) | 0) % 2 ? 'rgba(255,60,50,.9)' : 'rgba(255,176,46,.9)'; c.lineWidth = 1.4; c.setLineDash([4, 3]); ell(0, 0, 24, 24); c.stroke(); c.setLineDash([]);
      });
    }
    const shadow = (x, y, r) => { at(x + 2, y + 3, () => {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.2); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(0.6, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; ell(0, 0, r * 1.2, r * 1.1); c.fill(); }); };
    if (R.enemies) for (const e of R.enemies) {
      if (!e.under) shadow(e.x + (e.type === 'bat' || e.type === 'gloom' ? 5 : 0), e.y + (e.type === 'bat' || e.type === 'gloom' ? 8 : 0), e.r);
      if (e.under) at(e.x, e.y, () => { // the floor heaves over a burrowing worm
        const wob = ((time * 7 + e.seed) | 0) % 2 ? 1 : -1;
        c.fillStyle = A.shade(P.dirt, -0.25); ell(0, 0, 11, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 0.8; c.stroke();
        c.fillStyle = A.shade(P.dirt, 0.05); ell(wob, -1, 5, 3); c.fill();
      });
      if (e.tele > 0) at(e.x, e.y, () => {
        c.strokeStyle = ((time * 16) | 0) % 2 ? 'rgba(255,50,40,.75)' : 'rgba(255,50,40,.35)'; c.lineWidth = 2; c.setLineDash([6, 5]);
        c.beginPath(); c.moveTo(e.cx * 14, e.cy * 14); c.lineTo(e.cx * 190, e.cy * 190); c.stroke(); c.setLineDash([]);
      });
    }
    shadow(p.x, p.y, 12);

    // ---- standing things ----
    if (R.pickups) for (const k of R.pickups) {
      const bob = Math.sin(time * 5 + k.x) * 0.8;
      items.push({ y: k.y, fn: () => draw(k.kind === 'gem' ? B.gem : k.kind === 'big' ? B.bigGem : k.kind === 'gold' ? B.gold : B.meat, k.x, k.y - 2 + bob) });
    }
    if (R.lift) items.push({ y: R.lift.y + 14, fn: () => { // extraction elevator: steel platform on cables
      const q = R.lift, drop2 = Math.max(0, q.arrive) * 260;
      at(q.x, q.y + 6, () => { c.fillStyle = 'rgba(0,0,0,.45)'; ell(0, 0, 30 * (1 - Math.min(1, q.arrive) * 0.5), 22 * (1 - Math.min(1, q.arrive) * 0.5)); c.fill(); });
      c.strokeStyle = 'rgba(30,32,36,.95)'; c.lineWidth = 1.2 * ps;
      for (const dx of [-22, 22]) { c.beginPath(); c.moveTo(X(q.x + dx), 0); c.lineTo(X(q.x + dx), Y(q.y - drop2 - 14)); c.stroke(); }
      at(q.x, q.y - drop2, () => {
        c.fillStyle = '#2a2e33'; c.fillRect(-27, -20, 54, 40);
        c.save(); c.beginPath(); c.rect(-27, -20, 54, 40); c.clip();
        c.fillStyle = '#c8a028'; c.fillRect(-27, -20, 54, 40);
        c.fillStyle = '#141414'; for (let x = -80; x < 80; x += 8) { c.beginPath(); c.moveTo(x, 20); c.lineTo(x + 4, 20); c.lineTo(x + 44, -20); c.lineTo(x + 40, -20); c.closePath(); c.fill(); }
        c.restore();
        c.fillStyle = '#3a3f46'; c.fillRect(-23, -16, 46, 32);
        c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 0.5; for (let x = -21; x < 23; x += 3) { c.beginPath(); c.moveTo(x, -16); c.lineTo(x, 16); c.stroke(); }
        c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(-23, -16, 46, 3);
        for (const [x, y] of [[-24, -17], [24, -17], [-24, 17], [24, 17]]) { c.fillStyle = '#596068'; ell(x, y, 2.2, 2.2); c.fill(); }
        const on = (time * 3 | 0) % 2;
        c.fillStyle = on ? '#3cff8a' : '#1a5a30'; ell(0, -18, 2.4, 2.4); c.fill();
        if (q.board > 0) { c.strokeStyle = '#3cff8a'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 34, -Math.PI / 2, -Math.PI / 2 + (q.board / 1.4) * Math.PI * 2); c.stroke(); }
      });
    } });
    if (R.pod) items.push({ y: R.pod.y + 10, fn: () => { // supply drop on a parachute
      const q = R.pod, hh = Math.max(0, q.fall) * 320;
      at(q.x + hh * 0.15, q.y + 8 + hh * 0.1, () => { c.fillStyle = 'rgba(0,0,0,' + (0.45 - Math.min(1, q.fall) * 0.3) + ')'; ell(0, 0, 15 + Math.min(1, q.fall) * 12, 12 + Math.min(1, q.fall) * 10); c.fill(); });
      at(q.x, q.y - hh, () => {
        if (q.fall > 0) {
          const sc2 = 1 + Math.min(1, q.fall) * 0.6;
          c.save(); c.scale(sc2, sc2);
          for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#5a6048' : '#6a7056'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 24, k * Math.PI / 4, (k + 1) * Math.PI / 4); c.closePath(); c.fill(); }
          c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 0.5; ell(0, 0, 24, 24); c.stroke();
          c.fillStyle = '#3a3e30'; ell(0, 0, 4, 4); c.fill();
          c.restore();
        } else {
          draw(B.chest, q.x, q.y - hh);
          const on = (time * 4 | 0) % 2; c.fillStyle = on ? '#3cff8a' : '#1a5a30'; ell(0, -9, 2, 2); c.fill();
        }
      });
    } });
    if (R.enemies) for (const e of R.enemies) {
      if (e.under) continue;
      const fly = e.type === 'bat' || e.type === 'gloom';
      items.push({ y: e.y + e.r * 0.5, fn: () => {
        const f = ((time * (fly ? 14 : 8) + e.seed) | 0) % 2;
        const fl = Math.max(Math.min(0.85, e.pop * 8), (e.fuse >= 0 || e.tele > 0) && ((time * 14) | 0) % 2 ? 0.7 : 0);
        const spr = (e.elite ? sprites.actors.elite : sprites.actors.enemy)[e.type][f];
        if (e.small) c.globalAlpha = 0.85;
        drawRot(spr, e.x, e.y - (fly ? 4 + Math.sin(time * 5 + e.seed) * 1.5 : 0), e.look || 0, (e.small ? 0.75 : 1) * (fly ? 1.05 : 1), fl);
        c.globalAlpha = 1;
      } });
    }
    {
      const blink = p.inv > 0 && ((time * 20) | 0) % 2 === 0;
      if (!blink) items.push({ y: p.y + 8, fn: () => {
        const fr = p.moving ? ((p.walkT | 0) % 2) : 0;
        drawRot(sprites.actors.dwarf[R.dwarf][fr], p.x, p.y, p.look || 0, 1, p.inv > 0.5 && p.inv < 0.7 ? 0.7 : 0);
      } });
    }
    // ---- blocks and standing things, row by row from the back ----
    items.sort((a, b) => a.y - b.y);
    let ii = 0;
    const rowOf = (y) => Math.floor(y / T);
    const eggs = [];
    while (ii < items.length && rowOf(items[ii].y) < ty0) items[ii++].fn();
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const i = ty * MW + tx, t = tiles[i];
        if (!isWall(t)) continue;
        const m = (ty > 0 && !isWall(tiles[i - MW]) ? 1 : 0) | (tx < MW - 1 && !isWall(tiles[i + 1]) ? 2 : 0) |
          (ty < MH - 1 && !isWall(tiles[i + MW]) ? 4 : 0) | (tx > 0 && !isWall(tiles[i - 1]) ? 8 : 0);
        const v = (tx & 3) + (ty & 3) * 4, spr = blockSprite(t, v, m);
        const sx = cellX(tx), sy = cellY(ty), w = cellX(tx + 1) - sx;
        const top = Math.round(Y(ty * T - H));
        c.drawImage(spr, sx, top, w, spr.height * (w / spr.width));
        if (t !== BEDROCK && hp[i] < TILE_HP[t]) {
          const f = hp[i] / TILE_HP[t];
          c.drawImage(sprites.cracks[f < 0.34 ? 2 : f < 0.67 ? 1 : 0], sx, top, w, spr.height * (w / spr.width));
        }
        if (t === EMBER) eggs.push([tx * T + 16, ty * T + 2]);
      }
      while (ii < items.length && rowOf(items[ii].y) <= ty) items[ii++].fn();
    }
    while (ii < items.length) items[ii++].fn();

    // ---- things in the air ----
    if (R.rocks) for (const r of R.rocks) if (r.t < 0.45) {
      const hh = r.t / 0.45 * 220;
      at(r.x, r.y - hh - 6, () => { A.ball(c, 0, 0, 8, 7, P.stone); c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 0.8; ell(0, 0, 8, 7); c.stroke(); });
    }
    const turn = (a) => ((Math.round(a / (Math.PI / 8)) % 16) + 16) % 16;
    c.lineCap = 'round';
    if (R.shots) for (const s of R.shots) {
      if (s.kind === 'pick') { // strike drone flies nose first
        const a = s.px !== undefined && (s.x !== s.px || s.y !== s.py) ? Math.atan2(s.y - s.py, s.x - s.px) : (s.da || 0);
        s.da = a; s.px = s.x; s.py = s.y;
        draw(B.pick[turn(a)], s.x, s.y - 4);
      } else if (s.kind === 'rivet') { // tracer round
        const a = s.ang, x1 = X(s.x), y1 = Y(s.y), x0 = X(s.x - Math.cos(a) * 26), y0 = Y(s.y - Math.sin(a) * 26);
        const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(255,170,60,0)'); g.addColorStop(0.7, 'rgba(255,200,110,.8)'); g.addColorStop(1, '#fff6dc');
        c.strokeStyle = g; c.lineWidth = 1.6 * ps; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      }
      else if (s.kind === 'dyna') draw(B.dyna[turn(s.t < s.dur ? s.t * 12 : 0)], s.x, s.y - 4 - (s.t < s.dur ? Math.sin(s.t / s.dur * Math.PI) * 18 : 0));
      else if (s.kind === 'ring') {
        c.globalAlpha = Math.min(1, s.life / 0.35);
        at(s.x, s.y, () => { c.strokeStyle = 'rgba(160,220,255,.35)'; c.lineWidth = 6; ell(0, 0, s.r, s.r); c.stroke(); c.strokeStyle = 'rgba(220,245,255,.9)'; c.lineWidth = 1.2; c.stroke(); });
        c.globalAlpha = 1;
      }
    }
    if (R.foes) for (const f of R.foes) draw(B.acid, f.x, f.y - 4);
    c.globalCompositeOperation = 'lighter';
    if (R.zaps) for (const z of R.zaps) {
      const pts = [];
      for (let q = 0; q < z.pts.length - 1; q++) {
        const [x0, y0] = z.pts[q], [x1, y1] = z.pts[q + 1];
        const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 10));
        for (let j = 0; j <= n; j++) { const jit = j > 0 && j < n ? (Math.random() - 0.5) * 10 : 0; pts.push([X(x0 + (x1 - x0) * j / n + jit), Y(y0 + (y1 - y0) * j / n + jit - 4)]); }
      }
      c.lineJoin = 'round';
      for (const [col, wd] of [['rgba(60,140,255,.35)', 8], ['rgba(140,200,255,.8)', 2.6], ['#ffffff', 1]]) {
        c.strokeStyle = col; c.lineWidth = wd * ps / 2; c.beginPath();
        pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
      }
    }
    if (R.booms) for (const q of R.booms) at(q.x, q.y, () => { // fireball: hot core, orange body, dark edge
      const k = 1 - q.life / q.max, r = q.r * (0.5 + k * 0.7), al = Math.min(1, (1 - k) * 1.6);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, 'rgba(255,235,190,' + al + ')'); g.addColorStop(0.3, 'rgba(255,150,40,' + al * 0.8 + ')'); g.addColorStop(0.7, 'rgba(180,50,10,' + al * 0.35 + ')'); g.addColorStop(1, 'rgba(60,10,0,0)');
      c.fillStyle = g; ell(0, 0, r, r); c.fill();
    });
    if (R.muzz) for (const m of R.muzz) at(m.x, m.y, () => { // muzzle flash
      c.rotate(m.a); const k = m.life / 0.06;
      const g = c.createRadialGradient(4, 0, 0, 4, 0, 14); g.addColorStop(0, 'rgba(255,240,200,' + k + ')'); g.addColorStop(0.4, 'rgba(255,170,60,' + 0.7 * k + ')'); g.addColorStop(1, 'rgba(255,120,30,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -4); c.lineTo(16, 0); c.lineTo(0, 4); c.lineTo(5, 0); c.closePath(); c.fill(); ell(3, 0, 6, 4); c.fill();
    });
    c.globalCompositeOperation = 'source-over';
    if (R.weapons) for (const w of R.weapons) {
      if (w.id === 'wisp' && w.pos) for (const [x, y] of w.pos) draw(B.moth, x, y - 6 + Math.sin(time * 9 + x) * 1);
      if (w.id === 'flame' && w.on) at(p.x, p.y, () => {
        const lv = D.WEAPONS.flame.lv(w.lvl), r = lv.range, a = w.aim, sp = lv.arc;
        c.globalCompositeOperation = 'lighter';
        const g = c.createRadialGradient(0, 0, 6, 0, 0, r);
        g.addColorStop(0, 'rgba(255,230,160,.6)'); g.addColorStop(0.45, 'rgba(255,130,30,.4)'); g.addColorStop(1, 'rgba(160,30,0,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); c.arc(0, 0, r, a - sp, a + sp); c.closePath(); c.fill();
        c.globalCompositeOperation = 'source-over';
      });
    }
    if (R.rings) for (const q of R.rings) {
      const k = 1 - q.life / q.max;
      c.globalAlpha = (1 - k) * 0.7;
      at(q.x, q.y, () => {
        c.strokeStyle = q.color; c.lineWidth = Math.max(0.4, (1 - k) * 3); ell(0, 0, q.r * k, q.r * k); c.stroke();
      });
    }
    c.globalAlpha = 1;
    if (R.parts) {
      for (const q of R.parts) {
        const al = Math.min(1, q.life / q.max * 1.5), x = X(q.x), y = Y(q.y);
        if (q.add) { // embers and sparks glow
          const r = Math.max(1.2, q.size * ps * 0.8);
          c.globalCompositeOperation = 'lighter';
          c.globalAlpha = al * 0.22; c.fillStyle = q.color; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
          c.globalAlpha = al * 0.8; c.beginPath(); c.arc(x, y, r * 0.3, 0, Math.PI * 2); c.fill();
          c.globalCompositeOperation = 'source-over';
        } else if (q.size >= 6) { // smoke puffs grow and fade
          const r = q.size * ps * (1.6 - q.life / q.max * 0.8);
          c.globalAlpha = al * 0.5; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, q.color); g.addColorStop(1, 'rgba(40,40,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
        } else if (q.size >= 3) { // rock chips and gore
          const r = q.size * ps * 0.45;
          c.globalAlpha = al; c.fillStyle = q.color; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x, y - r * 0.8); c.lineTo(x + r, y + r * 0.2); c.lineTo(x - r * 0.2, y + r); c.closePath(); c.fill();
          c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(x + r, y + r * 0.2); c.lineTo(x - r * 0.2, y + r); c.lineTo(x, y); c.closePath(); c.fill();
        } else { // casings and tiny bits: short streaks along their motion
          const l = Math.max(1, Math.hypot(q.vx, q.vy) * 0.012);
          c.globalAlpha = al; c.strokeStyle = q.color; c.lineWidth = Math.max(1, q.size * ps * 0.7);
          const a = Math.atan2(q.vy, q.vx) || 0;
          c.beginPath(); c.moveTo(x - Math.cos(a) * l * ps, y - Math.sin(a) * l * ps); c.lineTo(x, y); c.stroke();
        }
      }
      c.globalAlpha = 1;
    }

    // ---- light: dark ambient, a flashlight on the gun, and every flash, flame and egg lights its surroundings ----
    {
      const LW = Math.ceil(cv.width / 2), LH = Math.ceil(cv.height / 2);
      if (!lightCv || lightCv.width !== LW || lightCv.height !== LH) { lightCv = document.createElement('canvas'); lightCv.width = LW; lightCv.height = LH; lightCtx = lightCv.getContext('2d'); }
      const L = lightCtx, dk = R.dark || 0;
      L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, LW, LH);
      L.fillStyle = 'rgba(3,5,9,' + (mode === 'menu' ? 0.5 : 0.62 + 0.3 * dk) + ')'; L.fillRect(0, 0, LW, LH);
      L.globalCompositeOperation = 'destination-out';
      const hole = (wx, wy, r, k) => {
        const sx = X(wx) / 2, sy = Y(wy) / 2, rr = r * ps / 2;
        if (sx < -rr || sy < -rr || sx > LW + rr || sy > LH + rr) return;
        const g = L.createRadialGradient(sx, sy, 0, sx, sy, rr); g.addColorStop(0, 'rgba(0,0,0,' + k + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
        L.fillStyle = g; L.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
      };
      hole(p.x, p.y, 95, 0.8);
      { // flashlight cone, soft edged
        const len = (250 - 110 * dk) * ps / 2, sx = X(p.x) / 2, sy = Y(p.y) / 2;
        L.save(); L.translate(sx, sy); L.rotate(p.look || 0);
        for (const [spr, k] of [[0.5, 0.35], [0.36, 0.45], [0.22, 0.4]]) {
          const g = L.createRadialGradient(0, 0, 0, 0, 0, len); g.addColorStop(0, 'rgba(0,0,0,' + k + ')'); g.addColorStop(0.6, 'rgba(0,0,0,' + k * 0.7 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
          L.fillStyle = g; L.beginPath(); L.moveTo(0, 0); L.arc(0, 0, len, -spr, spr); L.closePath(); L.fill();
        }
        L.restore();
      }
      if (R.lights) for (const q of R.lights) hole(q.x, q.y, q.r * 1.3, Math.min(1, q.life / q.max * 1.4));
      if (R.muzz) for (const m of R.muzz) hole(m.x, m.y, 90, 0.7);
      for (const [x, y] of eggs) hole(x, y, 55, 0.45 + 0.15 * Math.sin(time * 3 + x));
      if (R.lift) hole(R.lift.x, R.lift.y - Math.max(0, R.lift.arrive) * 260, 110, 0.75);
      if (R.pod) hole(R.pod.x, R.pod.y, 60, 0.5);
      if (R.weapons) for (const w of R.weapons) if (w.id === 'flame' && w.on) hole(p.x + Math.cos(w.aim) * 50, p.y + Math.sin(w.aim) * 50, 150, 0.85);
      if (R.zaps) for (const z of R.zaps) for (const [zx, zy] of z.pts) hole(zx, zy, 60, 0.6);
      if (R.parts) { let nGlow = 0; for (const q of R.parts) if (q.add && nGlow++ < 40) hole(q.x, q.y, q.size * 7, 0.35 * Math.min(1, q.life / q.max * 2)); }
      if (R.foes) for (const f of R.foes) hole(f.x, f.y, 26, 0.5);
      c.drawImage(lightCv, 0, 0, cv.width, cv.height);
      // coloured bloom on top of the darkness
      c.globalCompositeOperation = 'lighter';
      const bloom = (wx, wy, r, col) => { const sx = X(wx), sy = Y(wy), rr = r * ps; const g = c.createRadialGradient(sx, sy, 0, sx, sy, rr); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(sx - rr, sy - rr, rr * 2, rr * 2); };
      if (R.lights) for (const q of R.lights) bloom(q.x, q.y, q.r * 0.9, 'rgba(255,140,50,' + (0.35 * q.life / q.max) + ')');
      if (R.muzz) for (const m of R.muzz) bloom(m.x, m.y, 40, 'rgba(255,170,70,.28)');
      for (const [x, y] of eggs) bloom(x, y, 34, 'rgba(120,255,80,' + (0.16 + 0.08 * Math.sin(time * 3 + x)) + ')');
      c.globalCompositeOperation = 'source-over';
    }
    // ---- colour grade: teal shadows, warm highlights, heavy vignette, film grain ----
    {
      c.globalCompositeOperation = 'soft-light';
      const g = c.createLinearGradient(0, 0, cv.width, cv.height);
      g.addColorStop(0, 'rgba(255,190,120,.35)'); g.addColorStop(0.5, 'rgba(128,128,128,0)'); g.addColorStop(1, 'rgba(30,90,120,.45)');
      c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
      c.globalCompositeOperation = 'multiply';
      const v = c.createRadialGradient(cv.width / 2, cv.height / 2, Math.min(cv.width, cv.height) * 0.3, cv.width / 2, cv.height / 2, Math.max(cv.width, cv.height) * 0.72);
      v.addColorStop(0, 'rgb(255,255,255)'); v.addColorStop(1, 'rgb(70,74,80)');
      c.fillStyle = v; c.fillRect(0, 0, cv.width, cv.height);
      c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.09;
      const gp = c.createPattern(grainTile(), 'repeat');
      c.save(); c.translate((Math.random() * 160) | 0, (Math.random() * 160) | 0); c.fillStyle = gp; c.fillRect(-160, -160, cv.width + 160, cv.height + 160); c.restore();
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    // ---- health bars: thin tactical strips ----
    const bar = (x, y, w, f, col, h) => {
      const bx = Math.round(X(x) - w * ps / 2), by = Math.round(Y(y)), bw = Math.round(w * ps), bh = Math.max(2, Math.round((h || 2) * ps));
      c.fillStyle = 'rgba(0,0,0,.65)'; c.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      c.fillStyle = col; c.fillRect(bx, by, Math.max(0, bw * f), bh);
    };
    if (run) {
      if (R.enemies) for (const e of R.enemies) if (!e.under && e.hp < e.max && e.type !== 'boss') bar(e.x, e.y - e.r - 8, Math.max(14, e.r * 1.6), e.hp / e.max, e.elite ? '#ff5a3a' : '#d84a3a', 1.5);
      bar(p.x, p.y - 26, 28, p.hp / run.stats.maxHp, p.hp / run.stats.maxHp < 0.3 ? '#ff3a3a' : '#7ad86a', 2.2);
    }
    if (mode === 'menu') {
      const g = c.createLinearGradient(0, 0, 0, cv.height);
      g.addColorStop(0, 'rgba(5,7,10,.55)'); g.addColorStop(0.35, 'rgba(5,7,10,0)'); g.addColorStop(0.7, 'rgba(5,7,10,0)'); g.addColorStop(1, 'rgba(5,7,10,.7)');
      c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
    }
    // ---- markers to the lift and supply drop ----
    const txt = (str, x, y, col, size) => {
      c.font = '600 ' + Math.round(size * dpr) + 'px Oswald, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = Math.max(2, size * 0.22) * dpr; c.strokeText(str, x, y);
      c.fillStyle = col; c.fillText(str, x, y);
    };
    const arrow = (wx, wy, color, label) => {
      const dx = wx - p.x, dy = wy - p.y, d = Math.hypot(dx, dy);
      if (d < 110) return;
      const a = Math.atan2(dy, dx), R0 = Math.min(cv.width, cv.height) * 0.36;
      const ax = cv.width / 2 + Math.cos(a) * R0, ay = cv.height / 2 + Math.sin(a) * R0 * 1.25;
      c.save(); c.translate(ax, ay); c.rotate(a); c.scale(dpr, dpr);
      c.globalAlpha = 0.75 + Math.sin(time * 6) * 0.25;
      c.strokeStyle = color; c.lineWidth = 2.4; c.lineJoin = 'miter';
      for (const o of [-6, 2]) { c.beginPath(); c.moveTo(o - 5, -9); c.lineTo(o + 5, 0); c.lineTo(o - 5, 9); c.stroke(); }
      c.restore(); c.globalAlpha = 1;
      if (label) txt(label, ax, ay + 20 * dpr, color, 12);
    };
    if (run && R.lift) arrow(R.lift.x, R.lift.y, '#ffb02e', Math.round(Math.hypot(R.lift.x - p.x, R.lift.y - p.y) / T) + ' M');
    if (run && R.pod && R.pod.fall <= 0) arrow(R.pod.x, R.pod.y, '#7ad86a', '');
    // ---- floating numbers ----
    if (R.texts) {
      for (const q of R.texts) {
        c.globalAlpha = Math.min(1, q.life * 3);
        txt(q.s, X(q.x), Y(q.y), q.color, q.size >= 18 ? 18 : q.size >= 13 ? 12 : 10);
      }
      c.globalAlpha = 1;
    }
    if (run && run.player.inv > 0.3 && run.player.inv <= 0.7) {
      const g = c.createRadialGradient(cv.width / 2, cv.height / 2, cv.height * 0.3, cv.width / 2, cv.height / 2, cv.height * 0.75);
      g.addColorStop(0, 'rgba(160,0,0,0)'); g.addColorStop(1, 'rgba(160,0,0,' + (run.player.inv - 0.3) * 1.2 + ')');
      c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
    }
  }

  // ---------- HUD ----------
  const $ = (id) => document.getElementById(id);
  const hudCache = {};
  function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
  function setWidth(id, f) { const v = Math.round(Math.max(0, Math.min(1, f)) * 1000) / 10 + '%'; if (hudCache[id] !== v) { hudCache[id] = v; $(id).style.width = v; } }
  function fmtTime(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function updateHud() {
    if (!run) return;
    const p = run.player;
    setWidth('xpfill', run.xp / xpNeed(run.level));
    setText('lvl', String(run.level));
    setWidth('hpfill', p.hp / run.stats.maxHp);
    setText('hptext', Math.ceil(p.hp) + '/' + run.stats.maxHp);
    setText('timer', run.lift ? '⬆ ' + fmtTime(run.lift.t) : run.bossSpawned ? '☠' : fmtTime(run.layerT));
    const tc = run.lift ? 'timer lift' : 'timer';
    if (hudCache.tc !== tc) { hudCache.tc = tc; $('timer').className = tc; }
    setText('layertext', tr('layer') + ' ' + run.layer + '/' + LAYERS);
    setText('embertext', Math.min(run.embers, EMBER_GOAL) + '/' + EMBER_GOAL);
    const ec = run.objDone ? 'done' : '';
    if (hudCache.ec !== ec) { hudCache.ec = ec; $('embertext').className = ec; }
    setText('goldnow', String(Math.floor(run.gold)));
    if (run.boss) setWidth('bossfill', run.boss.hp / run.boss.max);
    const lk = run.weapons.map((w) => w.id + w.lvl + (w.oc ? '*' : '')).join() + '|' + Object.keys(run.perkPicks).map((k) => k + run.perkPicks[k]).join();
    if (hudCache.load !== lk) {
      hudCache.load = lk;
      let h = '';
      for (const w of run.weapons) h += '<span class="slot w' + (w.oc ? ' oc' : '') + '"><img src="' + A.icon(D.WEAPONS[w.id].icon) + '" alt=""><b>' + (w.oc ? '★' : w.lvl) + '</b></span>';
      for (const id in run.perkPicks) h += '<span class="slot p"><img src="' + A.icon(D.PERKS[id].icon) + '" alt=""><b>' + run.perkPicks[id] + '</b></span>';
      $('loadbar').innerHTML = h;
    }
  }
  let bigTimer = 0;
  function showBig(s, ms) {
    const el = $('bigmsg'); el.textContent = s; el.classList.add('show');
    clearTimeout(bigTimer); bigTimer = setTimeout(() => el.classList.remove('show'), ms || 1500);
  }
  let toastTimer = 0;
  function toast(s) {
    const el = $('toast'); el.textContent = s; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  // ---------- modal ----------
  const modal = $('modal'), card = $('modalcard');
  function openModal(html) { card.innerHTML = html; modal.classList.remove('hidden'); card.style.animation = 'none'; void card.offsetWidth; card.style.animation = ''; }
  function closeModal() { modal.classList.add('hidden'); card.innerHTML = ''; }
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  function rollRarity(min) {
    const list = D.RARITY.slice(min || 0);
    return D.RARITY.indexOf(pickWeighted(list));
  }
  function buildChoices(n, minRarity) {
    const pool = [];
    for (const w of run.weapons) {
      if (w.lvl < 5) pool.push({ kind: 'w', id: w.id, lvl: w.lvl + 1, weight: 3, r: w.lvl === 4 ? 1 : 0 });
      else if (!w.oc) pool.push({ kind: 'oc', id: w.id, weight: 2.5, r: 3 });
    }
    if (run.weapons.length < MAX_WEAPONS) for (const id in D.WEAPONS) if (!run.weapons.some((w) => w.id === id)) pool.push({ kind: 'w', id, lvl: 1, weight: 2, r: 1 });
    const owned = Object.keys(run.perkPicks);
    for (const id of owned) if (run.perkPicks[id] < 5) pool.push({ kind: 'p', id, lvl: run.perkPicks[id] + 1, weight: 2 });
    if (owned.length < MAX_PERKS) for (const id in D.PERKS) if (!run.perkPicks[id]) pool.push({ kind: 'p', id, lvl: 1, weight: 1.4 });
    const out = [];
    while (out.length < n && pool.length) {
      const o = Object.assign({}, pickWeighted(pool));
      pool.splice(pool.findIndex((q) => q.kind === o.kind && q.id === o.id), 1);
      if (o.kind === 'p') o.r = rollRarity(minRarity);
      out.push(o);
    }
    if (!out.length) out.push({ kind: 'heal', weight: 1, r: 0 });
    return out;
  }
  function fmtNum(v) { return Math.round(v * 10) / 10; }
  function choiceHtml(o, k) {
    let ic, name, desc, tag;
    const R = D.RARITY[o.r || 0];
    if (o.kind === 'w') {
      const W = D.WEAPONS[o.id]; ic = W.icon; name = L(W.name);
      desc = o.lvl === 1 ? L(W.desc) : W.up[lang][o.lvl - 1] || W.up.en[o.lvl - 1];
      tag = o.lvl === 1 ? tr('newItem') : tr('level') + ' ' + o.lvl;
    } else if (o.kind === 'oc') {
      ic = D.WEAPONS[o.id].icon; name = L(D.MASTERY[o.id]); desc = tr('masteryDesc'); tag = '★ ' + tr('mastery');
    } else if (o.kind === 'p') {
      const Pk = D.PERKS[o.id]; ic = Pk.icon; name = L(Pk.name);
      desc = L(Pk.fx).replace('{v}', fmtNum(Pk.base * R.mul));
      tag = o.lvl === 1 ? tr('newItem') : tr('level') + ' ' + o.lvl;
    } else { ic = 'heal'; name = tr('heal'); desc = tr('healDesc'); tag = ''; }
    let pips = '';
    if (o.kind === 'w' || o.kind === 'p') { for (let q = 1; q <= 5; q++) pips += '<i class="' + (q < o.lvl ? 'on' : q === o.lvl ? 'new' : '') + '"></i>'; }
    return '<button class="ucard r-' + R.id + ' k-' + o.kind + '" style="animation-delay:' + (0.05 + k * 0.09) + 's" data-k="' + k + '">' +
      '<span class="rar">' + esc(L(R.name)) + '</span>' +
      '<span class="uic"><img src="' + A.icon(ic) + '" alt=""></span>' +
      '<span class="utag">' + esc(tag) + '</span>' +
      '<span class="uname">' + esc(name) + '</span>' +
      '<span class="udesc">' + esc(desc) + '</span>' +
      (pips ? '<span class="upips">' + pips + '</span>' : '') + '</button>';
  }
  function loadoutHtml() {
    let h = '<div class="loadout">';
    for (const w of run.weapons) h += '<span><img src="' + A.icon(D.WEAPONS[w.id].icon) + '" alt=""><b>' + (w.oc ? '★' : w.lvl) + '</b></span>';
    for (const id in run.perkPicks) h += '<span><img src="' + A.icon(D.PERKS[id].icon) + '" alt=""><b>' + run.perkPicks[id] + '</b></span>';
    return h + '</div>';
  }
  function openLevelUp(kind, keep) {
    paused = true;
    if (!keep) { if (kind === 'level') S.play('level'); else S.play('chest'); window.Retention.buzz('good'); }
    const choices = buildChoices(3, kind === 'chest' ? 2 : 0);
    let h = '<div class="burst"></div><h3>' + tr(kind === 'chest' ? 'chest' : 'levelUp') + '</h3><div class="sub">' + tr('chooseOne') + '</div><div class="ucards">';
    choices.forEach((o, k) => { h += choiceHtml(o, k); });
    h += '</div>';
    if (choices[0].kind !== 'heal') {
      h += '<div class="rerolls">';
      if (run.rerolls > 0) h += '<button class="btn dark" id="rerollbtn"><img src="' + A.icon('reroll') + '" alt="">' + tr('reroll') + ' (' + run.rerolls + ')</button>';
      if (run.adReroll > 0) h += '<button class="btn green" id="adreroll"><img src="' + A.icon('reroll') + '" alt="">' + tr('moreCards') + ' <span class="ad">▶</span></button>';
      h += '</div>';
    }
    h += loadoutHtml();
    openModal(h);
    card.querySelectorAll('.ucard').forEach((b) => b.addEventListener('click', () => {
      const o = choices[+b.dataset.k];
      S.play('click');
      if (o.kind === 'w') addWeapon(o.id);
      else if (o.kind === 'oc') { const w = run.weapons.find((x) => x.id === o.id); if (w) w.oc = true; flash(run.player.x, run.player.y, 260, 0.7); ring(run.player.x, run.player.y, 140, '#ffb02e', 0.6); }
      else if (o.kind === 'p') addPerk(o.id, D.RARITY[o.r].mul);
      else { run.player.hp = Math.min(run.stats.maxHp, run.player.hp + 40); run.gold += 15; }
      closeModal(); paused = false;
    }));
    const rb = $('rerollbtn');
    if (rb) rb.addEventListener('click', () => { run.rerolls--; S.play('click'); openLevelUp(kind, true); });
    const ab = $('adreroll');
    if (ab) ab.addEventListener('click', async () => {
      ab.disabled = true;
      const ok = await Ads.showRewarded();
      if (!ok) { toast(tr('noVideo')); ab.disabled = false; return; }
      run.adReroll--; openLevelUp(kind, true);
    });
  }
  function openChest(x, y) {
    quest('chest', 1);
    run.gold += (8 + 4 * run.di) * run.stats.greed;
    for (let k = 0; k < 4; k++) drop(x, y, 'gold', 1 + Math.floor(run.di / 2));
    flash(x, y, 120, 0.6); ring(x, y, 90, '#ffd35a', 0.5);
    for (let k = 0; k < 18; k++) { const a = Math.random() * 6.283, sp = 60 + Math.random() * 140; part(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.7, k % 2 ? '#ffd35a' : '#fff6c8', 3, 120, true); }
    run.pendingChests = (run.pendingChests || 0) + 1;
  }

  function openPause() {
    if (!run || run.over || paused) return;
    paused = true;
    openModal('<h3>' + tr('paused') + '</h3><div class="sub">' + esc(L(D.DEPTHS[run.di].name)) + ' · ' + fmtTime(run.t) + '</div>' + loadoutHtml() +
      '<div class="btns"><button class="btn gold" id="resumebtn">' + tr('resume') + '</button><button class="btn dark" id="quitbtn">' + tr('quit') + '</button></div>');
    $('resumebtn').onclick = () => { closeModal(); paused = false; };
    $('quitbtn').onclick = () => { closeModal(); endRun(false); };
  }

  function playerDown() {
    if (run.over) return;
    if (!run.revived) {
      paused = true;
      S.play('lose');
      openModal('<h3>' + tr('revive') + '</h3><div class="sub">' + esc(L(D.DEPTHS[run.di].name)) + '</div>' +
        '<div class="btns"><button class="btn green big" id="revbtn">' + tr('reviveBtn') + ' <span class="ad">▶ ' + tr('watch') + '</span></button><button class="btn dark" id="giveup">' + tr('giveUp') + '</button></div>');
      $('revbtn').onclick = async () => {
        $('revbtn').disabled = true;
        const ok = await Ads.showRewarded();
        if (!ok) { toast(tr('noVideo')); $('revbtn').disabled = false; return; }
        run.revived = true;
        const p = run.player;
        p.hp = Math.ceil(run.stats.maxHp * 0.6); p.inv = 2.5;
        for (const e of run.enemies) { if (e.type !== 'boss' && Math.hypot(e.x - p.x, e.y - p.y) < 200) e.hp = 0; }
        flash(p.x, p.y, 300, 0.8);
        closeModal(); paused = false;
      };
      $('giveup').onclick = () => { closeModal(); endRun(false); };
    } else {
      S.play('lose');
      endRun(false);
    }
  }

  function victoryBlast(boss) {
    run.boss = null;
    flash(boss.x, boss.y, 400, 1.2);
    for (let k = 0; k < 60; k++) { const a = Math.random() * 6.28, s = 80 + Math.random() * 300; part(boss.x, boss.y, Math.cos(a) * s, Math.sin(a) * s, 0.9, k % 2 ? '#e59bff' : '#ffe58a', 4, 0, true); }
    for (const e of run.enemies) e.hp = 0;
    for (let k = 0; k < 12; k++) drop(boss.x, boss.y, 'gold', 2 + run.di);
    S.play('win');
    run.over = true;
    setTimeout(() => endRun(true), 1800);
  }

  function endRun(won) {
    if (!run || run.ended) return;
    run.ended = true; run.over = true; paused = true;
    $('bossbar').classList.add('hidden');
    const bonus = won ? 40 * run.depth : 0;
    const gold = Math.floor(run.gold) + bonus;
    save.gold += gold; save.runs++;
    if (won || run.t >= 90) window.Retention.win(); // a "good moment" for the Play rating prompt
    quest('gold', gold); quest('run', 1); if (won) quest('win', 1);
    window.Retention.buzz(won ? 'big' : 'bad');
    const b = save.best[run.depth] || { t: 0, won: false };
    save.best[run.depth] = { t: Math.max(b.t, Math.floor(run.t)), won: b.won || won };
    let unlocked = false;
    if (won && run.depth >= save.unlocked && run.depth < D.DEPTHS.length) { save.unlocked = run.depth + 1; save.depth = run.depth + 1; unlocked = true; }
    store();
    let doubled = false;
    const html = () => '<h3>' + tr(won ? 'victory' : 'defeat') + '</h3><div class="sub">' + tr('depth') + ' ' + run.depth + ' · ' + esc(L(D.DEPTHS[run.di].name)) + ' · ' + tr('layer') + ' ' + run.layer + '/' + LAYERS + '</div>' +
      '<div class="stats"><div><b>' + fmtTime(run.t) + '</b><span>' + tr('time') + '</span></div><div><b>' + run.kills + '</b><span>' + tr('kills') + '</span></div><div><b>' + run.level + '</b><span>' + tr('level') + '</span></div></div>' +
      loadoutHtml() +
      '<div class="goldline"><img src="' + A.icon('gold') + '" alt=""><b>+' + (doubled ? gold * 2 : gold) + '</b></div>' +
      (bonus ? '<div class="sub">' + tr('bonus') + ': +' + bonus + '</div>' : '') +
      (unlocked ? '<div class="sub" style="color:#8fe06a">' + tr('unlockDepth') + '</div>' : '') +
      '<div class="btns">' + (!doubled && gold > 0 ? '<button class="btn green" id="dblbtn">' + tr('double') + ' <span class="ad">▶ ' + tr('watch') + '</span></button>' : '') +
      '<button class="btn gold" id="contbtn">' + tr('cont') + '</button></div>';
    const wire = () => {
      const db = $('dblbtn');
      if (db) db.onclick = async () => {
        db.disabled = true;
        const ok = await Ads.showRewarded();
        if (!ok) { toast(tr('noVideo')); db.disabled = false; return; }
        doubled = true; save.gold += gold; store();
        S.play('gold');
        openModal(html()); wire();
      };
      $('contbtn').onclick = async () => {
        closeModal();
        await Ads.runFinished(save.runs);
        goMenu();
      };
    };
    setTimeout(() => { openModal(html()); wire(); if (!won) S.play('lose', 1500); }, won ? 0 : 400);
  }

  // ---------- screens ----------
  function showScreen(id) {
    for (const s of ['menu', 'forge', 'dwarves']) $(s).classList.toggle('hidden', s !== id);
  }
  function buildMenuScene() {
    const di = Math.min(save.depth, save.unlocked) - 1;
    const m = genMap(di + 1, 1234 + di * 77);
    // open a small cave around the hero for the title scene
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (Math.hypot(x - MW / 2, (y - MH / 2) * 1.3) < 4.4) { m.tiles[y * MW + x] = EMPTY; m.hp[y * MW + x] = 0; }
    menuScene = { di, tiles: m.tiles, hp: m.hp, dwarf: save.dwarf, player: { x: (MW / 2) * T, y: (MH / 2) * T + 8, fx: 1, fy: 0, moving: false, inv: 0, walkT: 0 }, enemies: [], pickups: [], shake: 0 };
    // a few watchers in the dark
    const eyes = [['mite', -150, -60], ['bat', 140, -150], ['spit', 160, 90], ['mite', -130, 150]];
    for (const [type, dx, dy] of eyes) menuScene.enemies.push({ type, x: menuScene.player.x + dx, y: menuScene.player.y + dy, r: D.ENEMIES[type].r, vx: dx > 0 ? -1 : 1, seed: Math.random() * 10, pop: 0, fuse: -1 });
  }
  function refreshMenu() {
    const d = Math.min(save.depth, save.unlocked);
    save.depth = d;
    const P = D.DEPTHS[d - 1];
    $('dnum').textContent = d;
    $('dname').textContent = L(P.name);
    const b = save.best[d];
    $('dbest').textContent = b ? (b.won ? '✓ ' : '') + tr('best') + ': ' + fmtTime(b.t) : '';
    $('dprev').disabled = d <= 1;
    $('dnext').disabled = d >= save.unlocked;
    $('goldtotal').textContent = save.gold;
    if ($('questbtn')) refreshExtras();
    document.querySelectorAll('.goldtotal2').forEach((el) => { el.textContent = save.gold; });
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = tr(el.dataset.t); });
    $('dwarficon').src = A.dwarfPortrait(dwarfById(save.dwarf), 56);
  }
  function goMenu() {
    mode = 'menu'; run = null; paused = false;
    $('hud').classList.add('hidden'); $('joy').classList.add('hidden');
    showScreen('menu');
    buildMenuScene(); refreshMenu();
    Ads.showBanner();
    setTimeout(() => { if (mode === 'menu' && modal.classList.contains('hidden')) window.Retention.daily(); }, 600);
  }
  function startRun() {
    S.unlock();
    Ads.hideBanner();
    mode = 'game';
    newRun(Math.min(save.depth, save.unlocked));
    showScreen(null);
    $('hud').classList.remove('hidden');
    $('bossbar').classList.add('hidden');
    for (const k in hudCache) delete hudCache[k];
    paused = false;
    if (!save.tut) {
      paused = true;
      openModal('<h3>Hollowstrike</h3><div class="sub" style="font-size:1.05rem;color:var(--text)">' + tr('howto') + '</div><div class="btns"><button class="btn gold" id="tutok">' + tr('tutorialOk') + '</button></div>');
      $('tutok').onclick = () => { save.tut = true; store(); closeModal(); paused = false; };
    }
  }

  function renderForge() {
    const list = $('forgelist'); list.innerHTML = '';
    for (const f of D.FORGE) {
      const lvl = save.forge[f.id] || 0, cost = D.forgeCost(f, lvl), maxed = lvl >= f.max;
      const row = document.createElement('div'); row.className = 'row';
      let pips = ''; for (let k = 0; k < f.max; k++) pips += '<i class="' + (k < lvl ? 'on' : '') + '"></i>';
      row.innerHTML = '<img class="ic" src="' + A.icon(f.icon) + '" alt=""><div class="info"><div class="name">' + esc(L(f.name)) + '</div><div class="sub">' + esc(L(f.desc)) + '</div><div class="pips">' + pips + '</div></div>' +
        '<button class="btn ' + (maxed ? 'dark' : 'gold') + '"' + (maxed || save.gold < cost ? ' disabled' : '') + '>' + (maxed ? tr('max') : '<img src="' + A.icon('gold') + '" alt="">' + cost) + '</button>';
      row.querySelector('button').onclick = () => {
        if (save.gold < cost || maxed) return;
        save.gold -= cost; save.forge[f.id] = lvl + 1; store(); S.play('gold'); renderForge(); refreshMenu();
      };
      list.appendChild(row);
    }
  }
  function renderDwarves() {
    const list = $('dwarflist'); list.innerHTML = '';
    for (const d of D.DWARVES) {
      const own = !!save.owned[d.id], sel = save.dwarf === d.id;
      const row = document.createElement('div'); row.className = 'row' + (sel ? ' sel' : '');
      const W = D.WEAPONS[d.weapon];
      row.innerHTML = '<img class="portrait" src="' + A.dwarfPortrait(d, 144) + '" alt=""><div class="info"><div class="name">' + esc(L(d.name)) + '</div><div class="sub">' + esc(L(d.role)) + '</div><div class="sub">' + esc(L(d.desc)) + '</div></div>' +
        (own ? '<button class="btn ' + (sel ? 'dark' : 'green') + '"' + (sel ? ' disabled' : '') + '>' + tr(sel ? 'selected' : 'select') + '</button>'
          : '<button class="btn gold"' + (save.gold < d.cost ? ' disabled' : '') + '><img src="' + A.icon('gold') + '" alt="">' + d.cost + '</button>');
      row.querySelector('button').onclick = () => {
        if (!own) { if (save.gold < d.cost) return; save.gold -= d.cost; save.owned[d.id] = true; S.play('chest'); }
        save.dwarf = d.id; store(); renderDwarves(); refreshMenu();
        if (menuScene) menuScene.dwarf = d.id;
      };
      void W;
      list.appendChild(row);
    }
  }

  function openSettings() {
    const adsLine = Ads.noAds ? '<div class="sub">' + tr('adsRemoved') + '</div>'
      : '<button class="btn gold" id="buyads">' + tr('removeAds') + (Ads.price ? ' · ' + esc(Ads.price) : '') + '</button>';
    openModal('<h3>' + tr('settings') + '</h3>' +
      '<div class="setrow"><span>' + tr('sound') + '</span><button class="btn dark" id="sndbtn">' + tr(save.sound ? 'on' : 'off') + '</button></div>' +
      '<div class="setrow"><span>' + (lang === 'ru' ? 'Музыка' : 'Music') + '</span><button class="btn dark" id="musbtn">' + tr(window.Retention.music ? 'on' : 'off') + '</button></div>' +
      '<div class="setrow"><span>' + (lang === 'ru' ? 'Вибрация' : 'Vibration') + '</span><button class="btn dark" id="vibbtn">' + tr(window.Retention.vibro ? 'on' : 'off') + '</button></div>' +
      '<div class="setrow"><span>' + tr('language') + '</span><button class="btn dark" id="langbtn">' + (lang === 'ru' ? 'Русский' : 'English') + '</button></div>' +
      '<div class="btns">' + adsLine +
      (Ads.canBuy() ? '<button class="btn dark" id="restorebtn">' + tr('restore') + '</button>' : '') +
      (Ads.hasPrivacySettings() ? '<button class="btn dark" id="adprivbtn">' + tr('adsPrivacy') + '</button>' : '') +
      '<button class="linkbtn" id="privbtn">' + tr('privacy') + '</button>' +
      '<button class="btn gold" id="closeset">' + tr('close') + '</button></div>');
    $('sndbtn').onclick = () => { save.sound = !save.sound; S.enabled = save.sound; store(); openSettings(); };
    $('musbtn').onclick = () => { window.Retention.setMusic(!window.Retention.music); openSettings(); };
    $('vibbtn').onclick = () => { window.Retention.setVibro(!window.Retention.vibro); openSettings(); };
    $('langbtn').onclick = () => { lang = lang === 'ru' ? 'en' : 'ru'; save.lang = lang; store(); refreshMenu(); openSettings(); };
    const ba = $('buyads');
    if (ba) ba.onclick = async () => {
      if (!Ads.canBuy()) { toast(lang === 'ru' ? 'Покупка доступна в приложении из Google Play.' : 'Purchases work in the Google Play app.'); return; }
      const r = await Ads.buyRemoveAds();
      if (r === 'failed') toast(tr('noVideo'));
    };
    const rs = $('restorebtn'); if (rs) rs.onclick = () => Ads.restore();
    const ap = $('adprivbtn'); if (ap) ap.onclick = () => Ads.privacySettings();
    $('privbtn').onclick = () => window.open(PRIVACY_URL, '_blank');
    $('closeset').onclick = closeModal;
  }
  Ads.onChange(() => { if (mode === 'menu' && !modal.classList.contains('hidden') && $('closeset')) openSettings(); });

  // ---------- input ----------
  const joy = $('joy'), knob = $('joyknob');
  cv.addEventListener('pointerdown', (e) => {
    if (mode !== 'game' || paused || input.joyId !== null) return;
    S.unlock();
    input.joyId = e.pointerId; input.ox = e.clientX; input.oy = e.clientY; input.x = input.y = 0;
    joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px';
    knob.style.transform = 'translate(0,0)';
    joy.classList.remove('hidden');
  });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerId !== input.joyId) return;
    let dx = e.clientX - input.ox, dy = e.clientY - input.oy;
    const d = Math.hypot(dx, dy), max = 50;
    if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
    input.x = dx / max; input.y = dy / max;
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  });
  const release = (e) => { if (e.pointerId !== input.joyId) return; input.joyId = null; input.x = input.y = 0; joy.classList.add('hidden'); };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('keydown', (e) => { input.keys[e.code] = true; if (e.code === 'Escape' && mode === 'game') openPause(); });
  window.addEventListener('keyup', (e) => { input.keys[e.code] = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'game') openPause(); });

  $('playbtn').onclick = () => { S.play('click'); startRun(); };
  $('dprev').onclick = () => { if (save.depth > 1) { save.depth--; store(); buildMenuScene(); refreshMenu(); } };
  $('dnext').onclick = () => { if (save.depth < save.unlocked) { save.depth++; store(); buildMenuScene(); refreshMenu(); } };
  $('forgebtn').onclick = () => { S.play('click'); mode = 'forge'; showScreen('forge'); renderForge(); refreshMenu(); };
  $('dwarfbtn').onclick = () => { S.play('click'); mode = 'dwarves'; showScreen('dwarves'); renderDwarves(); refreshMenu(); };
  document.querySelectorAll('.back').forEach((b) => { b.onclick = () => { S.play('click'); mode = 'menu'; showScreen('menu'); refreshMenu(); }; });
  $('setbtn').onclick = () => { S.play('click'); openSettings(); };
  $('pausebtn').onclick = openPause;
  $('forgeicon').src = A.icon('quake');
  document.querySelectorAll('.goldimg').forEach((el) => { el.src = A.icon('gold'); });
  $('goldicon').src = A.icon('gold');
  $('embericon').src = A.icon('ember');
  $('forgeicon').src = A.icon('hone');

  // ---------- loop ----------
  let last = performance.now();
  function frame(now) {
    let dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    if (mode === 'game' && run && !paused) {
      const steps = dt > 1 / 45 ? 2 : 1;
      for (let k = 0; k < steps; k++) update(dt / steps);
    }
    if (mode === 'game' && run) updateHud();
    render();
    requestAnimationFrame(frame);
  }

  // ---------- daily quests and the free video chest ----------
  const QUESTS = [
    { id: 'kill', n: [120, 250, 400], r: 60 }, { id: 'dig', n: [60, 120, 200], r: 50 }, { id: 'ember', n: [5, 10, 15], r: 70 },
    { id: 'chest', n: [2, 3, 5], r: 60 }, { id: 'elite', n: [3, 6, 10], r: 80 }, { id: 'layer', n: [2, 3, 4], r: 90, max: true },
    { id: 'gold', n: [150, 300, 500], r: 60 }, { id: 'run', n: [2, 3, 4], r: 50 }, { id: 'win', n: [1, 1, 1], r: 150 },
  ];
  const QTXT = {
    ru: { title: 'Задания дня', kill: 'Победите врагов: {n}', dig: 'Раскопайте блоков: {n}', ember: 'Соберите угольки: {n}', chest: 'Откройте сундуки: {n}',
      elite: 'Победите элитных врагов: {n}', layer: 'Спуститесь на слой {n}', gold: 'Принесите золота за забеги: {n}', run: 'Сыграйте забегов: {n}', win: 'Победите босса глубины',
      claim: 'Забрать', done: 'Получено', newDay: 'Новые задания завтра', btn: 'Задания', chestFree: 'Бесплатный сундук', chestIn: 'Сундук через {t}', chestGot: 'В сундуке +{n} золота!', noVideo: 'Видео не досмотрено' },
    en: { title: 'Daily quests', kill: 'Defeat enemies: {n}', dig: 'Dig blocks: {n}', ember: 'Collect embers: {n}', chest: 'Open chests: {n}',
      elite: 'Defeat elite enemies: {n}', layer: 'Reach layer {n}', gold: 'Bring back gold from runs: {n}', run: 'Play runs: {n}', win: 'Defeat a depth boss',
      claim: 'Claim', done: 'Claimed', newDay: 'New quests tomorrow', btn: 'Quests', chestFree: 'Free chest', chestIn: 'Chest in {t}', chestGot: 'The chest had +{n} gold!', noVideo: 'The video didn’t finish' },
  };
  const qt = (k, v) => String((QTXT[lang] || QTXT.en)[k]).replace(/\{(\w+)\}/g, (_, x) => (v && v[x] != null ? v[x] : ''));
  function dayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function questsToday() {
    const day = dayKey();
    if (!save.q || save.q.day !== day) {
      // three different quests a day, chosen by the date so they stay put after a restart
      let seed = 0; for (const c of day) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
      seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0; seed = (seed ^ (seed >>> 13)) >>> 0;
      const pool = QUESTS.filter((q) => q.id !== 'win' || save.runs >= 3);
      const tier = Math.min(2, Math.floor((save.unlocked - 1) / 2));
      const list = [];
      while (list.length < 3) {
        seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
        const q = pool[(seed >>> 16) % pool.length];
        if (!list.some((x) => x.id === q.id)) list.push({ id: q.id, n: q.n[tier], have: 0, r: q.r + 20 * tier, got: false, max: !!q.max });
      }
      save.q = { day, list };
      store();
    }
    return save.q.list;
  }
  // progress for every quest of this kind (max: keep the highest value instead of adding)
  function quest(id, v, max) {
    const list = questsToday();
    for (const q of list) if (q.id === id && !q.got) q.have = max ? Math.max(q.have, v) : q.have + v;
    // saved with the run's gold in endRun; mid-run progress is cheap to lose
  }
  function questsReady() { return questsToday().filter((q) => !q.got && q.have >= q.n).length; }
  function openQuests() {
    const list = questsToday();
    let h = '<h3>' + qt('title') + '</h3><div class="quests">';
    list.forEach((q, k) => {
      const ok = q.have >= q.n, f = Math.min(1, q.have / q.n);
      h += '<div class="quest' + (q.got ? ' got' : '') + '"><div class="qtext">' + esc(qt(q.id, { n: q.n })) + '<div class="qbar"><i style="width:' + Math.round(f * 100) + '%"></i></div>' +
        '<span class="qnum">' + Math.min(q.have, q.n) + ' / ' + q.n + '</span></div>' +
        (q.got ? '<span class="qdone">✓</span>' : '<button class="btn ' + (ok ? 'green' : 'dark') + '" data-k="' + k + '"' + (ok ? '' : ' disabled') + '><img src="' + A.icon('gold') + '" alt="">' + q.r + '</button>') + '</div>';
    });
    h += '</div><div class="sub">' + qt('newDay') + '</div><div class="btns"><button class="btn gold" id="closeset">' + tr('close') + '</button></div>';
    openModal(h);
    card.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
      const q = list[+b.dataset.k];
      if (q.got || q.have < q.n) return;
      q.got = true; save.gold += q.r; store();
      S.play('chest'); window.Retention.buzz('good');
      refreshMenu(); openQuests();
    }));
    $('closeset').onclick = () => { closeModal(); refreshMenu(); };
  }
  const CHEST_COOLDOWN = 4 * 3600 * 1000;
  function chestLeft() { return Math.max(0, (save.vchest || 0) + CHEST_COOLDOWN - Date.now()); }
  function refreshExtras() {
    const n = questsReady();
    $('questbtn').innerHTML = '<span>' + qt('btn') + '</span>' + (n ? '<i class="badge">' + n + '</i>' : '');
    const left = chestLeft(), cb = $('chestbtn');
    if (left <= 0) { cb.disabled = false; cb.innerHTML = '<img src="' + A.icon('gold') + '" alt=""><span>' + qt('chestFree') + ' ▶</span>'; }
    else {
      const m = Math.ceil(left / 60000);
      cb.disabled = true; cb.innerHTML = '<span>' + qt('chestIn', { t: m >= 60 ? Math.floor(m / 60) + (lang === 'ru' ? ' ч ' : 'h ') + (m % 60) + (lang === 'ru' ? ' мин' : 'm') : m + (lang === 'ru' ? ' мин' : 'm') }) + '</span>';
    }
  }
  $('questbtn').onclick = () => { S.play('click'); openQuests(); };
  $('chestbtn').onclick = async () => {
    if (chestLeft() > 0) return;
    S.play('click');
    const cb = $('chestbtn'); cb.disabled = true;
    const ok = await Ads.showRewarded();
    if (!ok) { toast(qt('noVideo')); refreshExtras(); return; }
    const g = 40 + 25 * save.unlocked;
    save.gold += g; save.vchest = Date.now(); store();
    S.play('chest'); window.Retention.buzz('big'); toast(qt('chestGot', { n: g }));
    refreshMenu();
  };
  setInterval(() => { if (mode === 'menu') refreshExtras(); }, 30000);
  $('goldtotal').parentNode.addEventListener('click', () => window.Retention.coinShop());

  // ---------- daily reward, Android Back, Play rating ----------
  window.Retention.init({
    music: { bpm: 92, root: 38, scale: 'minor', chords: [0, 5, 3, 6], pad: 'sawtooth', lead: 'triangle', leadVol: 0.02, density: 0.3, bass: 0.16, bright: 1300 },
    shopTitle: lang === 'ru' ? 'Кредиты' : 'Credits',
    store: Ads.coinPacks && { canBuy: () => Ads.canBuy(), packs: () => Ads.coinPacks(), buy: (id) => Ads.buyCoins(id), onCoins: (fn) => Ads.onCoins(fn) },
    key: 'hollow', lang, rewards: [30, 40, 50, 70, 90, 120, 250], reviewAt: 6,
    coinHtml: '<img class="rt-coin" src="' + A.icon('gold') + '" alt="">',
    theme: { card: '#161c22', text: '#e8ecef', sub: '#9aa6b0', accent: '#ffb02e', accentText: '#1a1000', good: '#5ccf6e', tile: 'rgba(255,255,255,.06)', back: 'rgba(4,6,8,.8)' },
    ready: () => save.runs > 0,
    grant: (n) => { save.gold += n; store(); refreshMenu(); S.play('gold'); },
    showRewarded: () => Ads.showRewarded(), toast,
    onBack: () => {
      if (document.querySelector('.ad-stub')) return true;
      if (!modal.classList.contains('hidden')) {
        const b = $('closeset') || $('resumebtn') || $('tutok');
        if (b) b.click();
        return true; // level-up, revive and result windows wait for a choice
      }
      if (mode === 'game') { openPause(); return true; }
      if (mode === 'forge' || mode === 'dwarves') { document.querySelector('#' + mode + ' .back').click(); return true; }
      return false;
    },
  });

  goMenu();
  requestAnimationFrame(frame);

  // test hooks (used by automated checks; harmless in the app)
  window.GD = { get run() { return run; }, get save() { return save; }, get mode() { return mode; }, get paused() { return paused; }, startRun, goMenu, update, input, store, xpNeed, enterLayer: (n) => enterLayer(n), spawn: (t, x, y) => spawnEnemy(t, x, y), event: (id) => startEvent(id), addWeapon: (id) => addWeapon(id) };
})();
