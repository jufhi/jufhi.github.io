/* Grimdelve: a dwarf survival-digging roguelite. Engine, game rules and UI. */
(function () {
  'use strict';
  const D = window.GD_DATA, A = window.GD_ART, S = window.GD_AUDIO;
  const Ads = window.GrimAds || { noAds: false, showRewarded: async () => false, onChange() {}, canBuy: () => false, hasPrivacySettings: () => false };

  // ---------- constants ----------
  const C = window.GD_COLLISION, E = window.GD_ECONOMY;
  const T = 32; // tile size in world pixels
  const MW = 64, MH = 64;
  const EMPTY = 0, DIRT = 1, STONE = 2, HARD = 3, GOLD = 4, CRYSTAL = 5, BEDROCK = 6, CHEST = 7, EMBER = 8, IRON = 9;
  const LAYERS = 4, LAYER_TIME = [0, 95, 95, 95, 50], LIFT_TIME = 40, EMBER_GOAL = 5;
  const sealed = (t) => t === BEDROCK || t === CHEST || t === EMBER; // foes can't chew these
  const TILE_HP = [0, 10, 22, 45, 22, 22, Infinity, 6, 30, 28];
  const MAX_WEAPONS = 4, MAX_PERKS = 4;
  const PRIVACY_URL = 'https://jufhi.github.io/grimdelve/privacy-policy.html';

  // ---------- save ----------
  const SAVE_KEY = 'grim.save.v1';
  const save = Object.assign({ gold: 0, forge: {}, owned: { oak: true }, dwarf: 'oak', unlocked: 1, depth: 1, best: {}, runs: 0, sound: true, lang: null, tut: false }, (() => {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; }
  })());
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }
  save.resources = E.bag(save.resources);
  // Existing players who cleared the old final depth can enter the new chapter.
  while (save.unlocked < D.DEPTHS.length && save.best[save.unlocked] && save.best[save.unlocked].won) save.unlocked++;
  store();
  S.enabled = save.sound;

  let lang = save.lang || ((navigator.language || 'en').toLowerCase().startsWith('ru') ? 'ru' : 'en');
  const tr = (k) => (D.TEXT[lang] && D.TEXT[lang][k]) || D.TEXT.en[k] || k;
  const L = (o) => (o ? o[lang] || o.en : '');

  // ---------- canvas ----------
  const cv = document.getElementById('cv');
  const ctx = cv.getContext('2d', { willReadFrequently: true }); // every frame is read back to snap it to the palette
  const light = document.createElement('canvas');
  const lctx = light.getContext('2d', { willReadFrequently: true }); // read back every frame for the dither
  let cssW = 0, cssH = 0, dpr = 1, scale = 1, ps = 1; // ps = device pixels per world pixel
  let sprites = null, spriteKey = '';

  // Retro pixel look: the world is drawn into a small canvas at a fixed art scale and blown up with hard pixels.
  const ART = 0.5; // art pixels per world pixel (a 32-unit tile is 16 art pixels, like old consoles)
  let px = 3; // screen css px per art pixel
  function resize() {
    cssW = window.innerWidth; cssH = window.innerHeight;
    px = Math.max(2, Math.round(Math.min(cssW, cssH * 0.62) / (8.4 * T * ART)));
    dpr = 1 / px; // canvas pixels per css px
    cv.width = Math.ceil(cssW / px); cv.height = Math.ceil(cssH / px);
    cv.style.width = cv.width * px + 'px'; cv.style.height = cv.height * px + 'px';
    document.documentElement.style.setProperty('--pxs', px + 'px');
    light.width = cv.width; light.height = cv.height;
    scale = ART * px;
    ps = ART;
    ctx.imageSmoothingEnabled = false;
    spriteKey = '';
  }
  window.addEventListener('resize', resize);
  document.body.classList.toggle('crt', save.crt === true);
  resize();

  function ensureSprites(depthIdx) {
    const key = ps.toFixed(3) + ':' + depthIdx + ':' + gfxN + ':' + heroN;
    if (key === spriteKey) return;
    spriteKey = key;
    const P = D.DEPTHS[depthIdx];
    const sh = (draw) => A.sprite(T, T, ps, 0, 0, draw);
    sprites = {
      P,
      biome: window.GD_BIOMES.create(P),
      tiles: A.makeTiles(P, ps, T),
      walls: {},
      actors: A.makeActors(D.DWARVES, ps, heroN),
      bits: A.makeBits(ps, P),
      shadowTop: sh((g) => { const gr = g.createLinearGradient(0, 0, 0, 12); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, T, 12); }),
      shadowL: sh((g) => { const gr = g.createLinearGradient(0, 0, 8, 0); gr.addColorStop(0, 'rgba(0,0,0,.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 8, T); }),
      shadowR: sh((g) => { const gr = g.createLinearGradient(T, 0, T - 8, 0); gr.addColorStop(0, 'rgba(0,0,0,.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(T - 8, 0, 8, T); }),
      vignette: (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
        const gr = g.createRadialGradient(128, 128, 60, 128, 128, 182); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.55)');
        g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return c; })(),
      cracks: [1, 2, 3].map((n) => A.pixelate(sh((g) => {
        const r = A.rng(n * 31);
        g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1.6;
        for (let k = 0; k < n * 2; k++) {
          let x = 16, y = 16; g.beginPath(); g.moveTo(x, y);
          const a = r() * 6.28;
          for (let s = 0; s < 3; s++) { x += Math.cos(a + (r() - 0.5)) * 6; y += Math.sin(a + (r() - 0.5)) * 6; g.lineTo(x, y); }
          g.stroke();
        }
      }))),
    };
    styleSprites(sprites);
  }

  // 16-bit console readability: the play field is darker and calmer, everything that moves gets a bold
  // two-tone outline (dark line inside, coloured line outside) so it never blends into the rock.
  function rgbMod(c, f) { // f(r,g,b) -> [r,g,b] on every opaque pixel, in place
    const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const o = f(d[i], d[i + 1], d[i + 2]); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; }
    g.putImageData(im, 0, 0);
    return c;
  }
  const satBoost = (k) => (r, g, b) => { const l = 0.3 * r + 0.59 * g + 0.11 * b; return [l + (r - l) * k, l + (g - l) * k, l + (b - l) * k]; };
  function rim(c, color, w) { // grows the silhouette by w art pixels in one colour, the sprite on top
    w = w || 1;
    const out = document.createElement('canvas'); out.width = c.width + w * 2; out.height = c.height + w * 2;
    const g = out.getContext('2d');
    const sil = document.createElement('canvas'); sil.width = c.width; sil.height = c.height;
    const sg = sil.getContext('2d'); sg.drawImage(c, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = color; sg.fillRect(0, 0, sil.width, sil.height);
    for (let dy = -w; dy <= w; dy++) for (let dx = -w; dx <= w; dx++) if (dx || dy) g.drawImage(sil, w + dx, w + dy);
    g.drawImage(c, w, w);
    out.ox = (c.ox || 0) + w / ps; out.oy = (c.oy || 0) + w / ps; out.w = c.w; out.h = c.h; out.eyes = c.eyes;
    const white = document.createElement('canvas'); white.width = out.width; white.height = out.height;
    const wg = white.getContext('2d'); wg.drawImage(out, 0, 0); wg.globalCompositeOperation = 'source-in'; wg.fillStyle = '#fff'; wg.fillRect(0, 0, white.width, white.height);
    out.white = white; white.ox = out.ox; white.oy = out.oy;
    return out;
  }
  // Graphics concepts: one table drives sprite outlines, world colours, darkness and the final palette.
  // Pick with ?gfx=N in the URL or save.gfx (0 = the default 16-bit console look).
  const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
  const cmod = (sat, bri, tint) => (r, g, b) => { const l = lum(r, g, b); tint = tint || [1, 1, 1];
    return [Math.min(255, (l + (r - l) * sat) * bri * tint[0]), Math.min(255, (l + (g - l) * sat) * bri * tint[1]), Math.min(255, (l + (b - l) * sat) * bri * tint[2])]; };
  const post4 = (r, g, b) => [Math.round(r / 85) * 85, Math.round(g / 85) * 85, Math.round(b / 85) * 85];
  const GFX = [
    { id: 'console16', ru: '16-бит консоль (сейчас)', en: '16-bit console (current)',
      floor: cmod(0.55, 0.7), rock: cmod(1.15, 1.12), spr: cmod(1.25, 1),
      hero: [['#fff1a0', 1]], foe: [['#d8503a', 1]], elite: [['#ff2a3a', 1], ['#ffd35a', 1]], loot: '#fff6d0', shot: '#ffffff', acid: '#ff3a2a',
      edge: '#0a0503', lip: 'rgba(255,240,200,.35)', fog: 1, lamp: 1, glow: 1, vig: 1 },
    { id: 'megadrive', ru: 'Mega Drive: 512 цветов, жёсткий контраст', en: 'Mega Drive: 512 colours, hard contrast',
      floor: cmod(0.12, 0.62, [0.9, 0.95, 1.2]), rock: cmod(1.35, 1.25), spr: cmod(1.4, 1.08),
      hero: [['#000000', 1], ['#ffffff', 1]], foe: [['#000000', 1], ['#ff2400', 1]], elite: [['#000000', 1], ['#ff0000', 1], ['#ffff00', 1]], loot: '#ffffff', shot: '#ffffff', acid: '#ff0000',
      edge: '#000000', lip: 'rgba(255,255,255,.55)', fogC: [0, 0, 8], fog: 0.85, lamp: 1.1, glow: 0.35, lampC: [210, 220, 255], vig: 0, post: 'md' },
    { id: 'snes', ru: 'Super Nintendo: тёплый и светлый', en: 'Super Nintendo: warm and bright',
      floor: cmod(0.75, 0.62, [1.0, 0.95, 1.05]), rock: cmod(1.15, 1.2, [1.05, 1, 0.95]), spr: cmod(1.25, 1.08),
      hero: [['#3a1a10', 1], ['#ffffff', 1]], foe: [['#2a0c10', 1], ['#ff7a5a', 1]], elite: [['#2a0c10', 1], ['#ff4a6a', 1], ['#fff08a', 1]], loot: '#fffbe8', shot: '#fff8e0', acid: '#ff5a3a',
      edge: '#2a160c', lip: 'rgba(255,250,220,.6)', fog: 0.6, lamp: 1.3, glow: 1.2, vig: 0.6, post: 'snes' },
    { id: 'nes', ru: '8-бит NES: чёрный фон, 54 цвета', en: '8-bit NES: black floor, 54 colours',
      floor: cmod(0.35, 0.38), rock: cmod(1.3, 1.2), spr: cmod(1.5, 1.1),
      hero: [['#ffffff', 1]], foe: [['#f83800', 1]], elite: [['#f83800', 1], ['#fca044', 1]], loot: '#fcfcfc', shot: '#fcfcfc', acid: '#f83800',
      edge: '#000000', lip: 'rgba(252,252,252,.7)', fog: 0.7, lamp: 1, glow: 0, vig: 0, post: 'nes' },
    { id: 'gameboy', ru: 'Game Boy: 4 оттенка зелёного', en: 'Game Boy: 4 shades of green',
      floor: cmod(0, 0.22), rock: cmod(0, 1.15), spr: cmod(0, 1.25),
      hero: [['#000000', 1], ['#ffffff', 1]], foe: [['#ffffff', 1]], elite: [['#ffffff', 1], ['#000000', 1], ['#ffffff', 1]], loot: '#ffffff', shot: '#ffffff', acid: '#000000',
      edge: '#000000', lip: 'rgba(255,255,255,.8)', fog: 0.35, lamp: 1.1, glow: 0, vig: 0, post: 'gb' },
    { id: 'neon', ru: 'Неон-аркада: тёмный фон, светящиеся контуры', en: 'Neon arcade: dark floor, glowing outlines',
      floor: cmod(0.25, 0.28, [0.8, 0.9, 1.3]), rock: cmod(0.5, 0.55, [0.8, 0.9, 1.35]), spr: cmod(1.5, 1.2),
      hero: [['#000000', 1], ['#2ef6ff', 1], ['#0a6a8a', 1]], foe: [['#000000', 1], ['#ff2ad4', 1], ['#5a0a50', 1]], elite: [['#000000', 1], ['#ff2a5a', 1], ['#ffe02a', 1]], loot: '#fff36a', shot: '#aaffff', acid: '#ff2ad4',
      edge: '#25d8ff', lip: 'rgba(120,240,255,.5)', fogC: [2, 4, 18], fog: 0.7, lamp: 1.4, glow: 0.7, lampC: [60, 170, 255], vig: 0.8 },
    { id: 'mono', ru: 'Серый мир, цветные герои и враги', en: 'Grey world, coloured heroes and foes',
      floor: cmod(0, 0.55, [1.02, 1, 0.94]), rock: cmod(0.05, 1.05, [1.04, 1, 0.92]), spr: cmod(1.45, 1.1),
      hero: [['#1a1008', 1], ['#ffd23a', 1]], foe: [['#1a0808', 1], ['#ff3a2a', 1]], elite: [['#1a0808', 1], ['#ff2a2a', 1], ['#ffd23a', 1]], loot: '#9ff0ff', shot: '#ffffff', acid: '#ff3a2a',
      edge: '#0c0a08', lip: 'rgba(255,255,255,.4)', fogC: [10, 10, 12], fog: 0.6, lamp: 1.1, glow: 0.7, lampC: [235, 235, 245], vig: 0.7 },
    { id: 'comic', ru: 'Комикс: толстые чёрные контуры, плоские цвета', en: 'Comic: thick black outlines, flat colours',
      floor: cmod(0.5, 1.15, [1.05, 1, 0.92]), rock: (r, g, b) => post4(...cmod(1.3, 1.2)(r, g, b)), spr: (r, g, b) => post4(...cmod(1.4, 1.12)(r, g, b)),
      hero: [['#000000', 2], ['#ffffff', 1]], foe: [['#000000', 2], ['#ff4a2a', 1]], elite: [['#000000', 2], ['#ff2a2a', 1], ['#ffea2a', 1]], loot: '#000000', shot: '#000000', acid: '#000000',
      edge: '#000000', edgeW: 2, lip: 'rgba(255,255,255,.6)', fog: 0.2, lamp: 1.5, glow: 0.3, vig: 0 },
  ];
  let gfxN = +((location.search.match(/[?&]gfx=(\d)/) || [])[1] ?? save.gfx ?? 0) || 0;
  let G = GFX[gfxN] || GFX[0];
  let heroN = +((location.search.match(/[?&]hero=(\d)/) || [])[1] ?? save.heroArt ?? 2) || 0;
  function setHero(n) { heroN = n | 0; spriteKey = ''; }
  function setGfx(n) { gfxN = Math.max(0, Math.min(GFX.length - 1, n | 0)); G = GFX[gfxN]; spriteKey = ''; }
  const rims = (c, list) => { for (const [col, w] of list) c = rim(c, col, w); return c; };
  function styleSprites(S) {
    for (const t of [0, 7]) S.tiles[t] = S.tiles[t].map((c) => rgbMod(c, G.floor));
    for (const id in S.actors.dwarf) S.actors.dwarf[id] = S.actors.dwarf[id].map((c) => rims(rgbMod(c, G.spr), G.hero));
    for (const k in S.actors.enemy) {
      const base = S.actors.enemy[k], el = S.actors.elite[k];
      S.actors.enemy[k] = base.map((c) => rims(rgbMod(c, G.spr), G.foe));
      S.actors.elite[k] = el.map((c) => rims(rgbMod(c, G.spr), G.elite));
    }
    const B = S.bits;
    for (const k of ['gem', 'bigGem', 'gold', 'meat']) B[k] = rim(B[k], k === 'meat' && G.loot !== '#000000' ? '#ffffff' : G.loot);
    B.acid = rim(B.acid, G.acid);
    for (const k of ['pick', 'rivet', 'dyna']) if (Array.isArray(B[k])) B[k] = B[k].map((c) => rim(c, G.shot));
  }
  // final palette per concept: a 15-bit lookup table, built once per concept
  const MD_LV = [0, 52, 87, 116, 144, 172, 206, 255];
  const NES_PAL = ['7c7c7c', '0000fc', '0000bc', '4428bc', '940084', 'a80020', 'a81000', '881400', '503000', '007800', '006800', '005800', '004058',
    'bcbcbc', '0078f8', '0058f8', '6844fc', 'd800cc', 'e40058', 'f83800', 'e45c10', 'ac7c00', '00b800', '00a800', '00a844', '008888',
    'f8f8f8', '3cbcfc', '6888fc', '9878f8', 'f878f8', 'f85898', 'f87858', 'fca044', 'f8b800', 'b8f818', '58d854', '58f898', '00e8d8', '787878',
    'fcfcfc', 'a4e4fc', 'b8b8f8', 'd8b8f8', 'f8b8f8', 'f8a4c0', 'f0d0b0', 'fce0a8', 'f8d878', 'd8f878', 'b8f8b8', 'b8f8d8', '00fcfc', '000000']
    .map((h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
  const GB_PAL = [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]];
  const luts = {};
  let MD_PAL = null;
  function postLut(kind) {
    if (luts[kind]) return luts[kind];
    const lut = new Uint32Array(32768);
    const nearest = (pal, r, g, b) => { let best = pal[0], bd = 1e9; for (const q of pal) { const dr = r - q[0], dg = g - q[1], db = b - q[2], d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11; if (d < bd) { bd = d; best = q; } } return best; };
    const snapLv = (v) => { let best = 0; for (const q of MD_LV) if (Math.abs(q - v) < Math.abs(best - v)) best = q; return best; };
    for (let i = 0; i < 32768; i++) {
      const r = ((i >> 10) & 31) * 8.23, g = ((i >> 5) & 31) * 8.23, b = (i & 31) * 8.23;
      let q;
      if (kind === 'md') q = nearest(MD_PAL || (MD_PAL = MD_LV.flatMap((a) => MD_LV.flatMap((b2) => MD_LV.map((c2) => [a, b2, c2])))), r, g, b);
      else if (kind === 'snes') q = [Math.min(255, r * 1.04 + 6), Math.min(255, g * 1.02 + 3), b * 0.96];
      else if (kind === 'nes') q = nearest(NES_PAL, r, g, b);
      else if (kind === 'gb') { const l = lum(r, g, b); q = GB_PAL[l < 50 ? 0 : l < 110 ? 1 : l < 185 ? 2 : 3]; }
      else q = nearest(PALETTE, r, g, b);
      lut[i] = (255 << 24) | ((q[2] | 0) << 16) | ((q[1] | 0) << 8) | (q[0] | 0);
    }
    return (luts[kind] = lut);
  }
  function gfxPost(kind) {
    if (!(run || menuScene)) return;
    const lut = postLut(kind), amp = kind === 'gb' ? 30 : 0;
    const w = cv.width, h = cv.height, im = ctx.getImageData(0, 0, w, h), d = im.data, out = new Uint32Array(d.buffer);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, o = i * 4, t = amp ? (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * amp : 0;
      const r = Math.max(0, Math.min(255, d[o] + t)), g = Math.max(0, Math.min(255, d[o + 1] + t)), b = Math.max(0, Math.min(255, d[o + 2] + t));
      out[i] = lut[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)];
    }
    ctx.putImageData(im, 0, 0);
  }

  // ---------- map ----------
  function genMap(depth, seed, layer) {
    layer = layer || 1;
    const r = A.rng(seed);
    const profile = D.DEPTHS[depth - 1], supply = E.plan(save, depth, D.FORGE);
    const N = MW * MH;
    let g = new Uint8Array(N);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      g[y * MW + x] = (x < 2 || y < 2 || x >= MW - 2 || y >= MH - 2) ? 1 : (r() < (profile.density || 0.47) ? 1 : 0);
    }
    for (let it = 0; it < (profile.smoothing || 4); it++) {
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
    for (let k = 0; k < supply.crystalVeins; k++) vein(CRYSTAL, 2 + Math.floor(r() * 3));
    for (let k = 0; k < supply.ironVeins; k++) vein(IRON, 3 + Math.floor(r() * 3));
    for (let k = 0, placed = 0; k < 400 && placed < 6; k++) {
      const x = 2 + Math.floor(r() * (MW - 4)), y = 2 + Math.floor(r() * (MH - 4));
      if (isRock(y * MW + x) && Math.hypot(x - cx, y - cy) > 9) { tiles[y * MW + x] = CHEST; placed++; }
    }
    for (let k = 0, placed = 0; k < 900 && placed < supply.emberNodes; k++) { // ember crystals for the layer objective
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
  function checkpointRun() {
    if (!run || run.over || run.ended || !(run.player.hp > 0)) return;
    try { save.activeRun = window.RunSnapshot.encode(run); store(); } catch (e) { /* storage unavailable */ }
  }
  function clearCheckpoint() { delete save.activeRun; store(); }
  function restoreRun() {
    if (!save.activeRun) return false;
    const restored = window.RunSnapshot.decode(save.activeRun, MW * MH, D.DEPTHS.length);
    if (!restored) { clearCheckpoint(); return false; }
    run = restored; run.cargo = E.bag(run.cargo);
    run.stats = calcStats();
    input.x = input.y = 0; input.joyId = null; input.keys = {};
    return true;
  }
  setInterval(() => { if (mode === 'game') checkpointRun(); }, 5000);
  window.addEventListener('pagehide', checkpointRun);
  let menuScene = null;
  let time = 0;
  const input = { x: 0, y: 0, keys: {}, joyId: null, ox: 0, oy: 0 };

  const dwarfById = (id) => D.DWARVES.find((d) => d.id === id) || D.DWARVES[0];

  function calcStats() {
    const f = save.forge, p = run.perks, cls = dwarfById(run.dwarf).bonus, bonus = E.bonuses(f);
    return {
      maxHp: Math.round((100 + bonus.maxHp + 15 * (f.hp || 0) + (cls.hp || 0)) * (1 + 0.2 * (p.beard || 0))),
      might: 1 + 0.06 * (f.might || 0) + 0.12 * (p.might || 0) + (cls.might || 0),
      cd: Math.max(0.55, 1 - 0.08 * (p.gear || 0)),
      speed: 118 * (1 + bonus.speed + 0.04 * (f.boots || 0) + 0.08 * (p.boots || 0)),
      mine: 24 * (1 + bonus.mine + 0.12 * (f.pick || 0) + 0.25 * (p.hone || 0) + (cls.mine || 0)),
      magnet: bonus.magnet + 68 * (1 + 0.1 * (f.magnet || 0) + 0.3 * (p.magnet || 0) + (cls.magnet || 0)),
      greed: 1 + 0.1 * (f.greed || 0) + 0.15 * (p.greed || 0),
      regen: 0.4 + 0.6 * (p.regen || 0),
      crit: bonus.crit + 0.08 * (p.crit || 0),
      forgeBonus: bonus,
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
      dwarf: dw.id, cargo: E.bag(), weapons: [], perks: {}, perkPicks: {}, enemies: [], shots: [], foes: [], pickups: [], parts: [], texts: [], lights: [], rings: [], dustT: 0,
      level: 1, xp: 0, pendingLevels: 0, gold: 0, kills: 0, spawnT: 1.5, swarms: [45, 105, 165, 225, 285, 335], zaps: [], rocks: [],
      layer: 1, layerT: LAYER_TIME[1], lift: null, pod: null, podT: 40, embers: 0, objDone: false,
      boss: null, bossSpawned: false, revived: false, rerolls: save.forge.reroll || 0, over: false, shake: 0, stats: null,
      events: ((a) => [a[0], shuffle([a[1], 'dark'])[0], shuffle(['horde', 'hunt'])[0]])(shuffle(['cavein', 'goldrush'])), // mild, medium, hard
      event: null, eventT: 30 + Math.random() * 25, feat: D.DEPTHS[depth - 1].foe || null, dark: 0,
    };
    run.stats = calcStats();
    run.player.hp = run.stats.maxHp;
    addWeapon(dw.weapon);
    run.weapons[0].lvl = run.stats.forgeBonus.startWeapon;
    if (run.stats.forgeBonus.startXp) gainXp(run.stats.forgeBonus.startXp);
    checkpointRun();
    return run;
  }

  // ---------- layers, lift, supply drops ----------
  function enterLayer(n) {
    const m = genMap(run.depth, (Date.now() ^ (Math.random() * 1e9)) >>> 0, n);
    const p = run.player;
    // whatever lay on the floor comes along
    for (const k of run.pickups) { if (k.kind === 'gem' || k.kind === 'big') gainXp(k.v); else if (k.kind === 'gold') run.gold += k.v * run.stats.greed; }
    Object.assign(run, { layer: n, layerT: LAYER_TIME[n], tiles: m.tiles, hp: m.hp, flowDirty: true, flowTile: -1, lift: null, pod: null, podT: 25,
      embers: 0, objDone: false, enemies: [], shots: [], foes: [], pickups: [], parts: [], texts: [], rings: [], lights: [], spawnT: 2.5,
      zaps: [], rocks: [], event: null, eventT: n < LAYERS ? 22 + Math.random() * 30 : 1e9, dark: 0,
      feat: D.DEPTHS[run.di].foe || (n === 1 ? null : ['worm', 'spit', 'puff', 'bat', 'tusk', 'gloom', 'shroom'][Math.floor(Math.random() * (n === 2 ? 4 : 7))]) });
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
          const heal = Math.round(run.stats.maxHp * (0.35 + (run.stats.forgeBonus?.supplyHeal || 0)));
          p.hp = Math.min(run.stats.maxHp, p.hp + heal); run.gold += 5;
          text(p.x, p.y - 24, '+' + heal, '#7dff7a', 15); S.play('chest'); ring(q.x, q.y, 60, '#9cff8a', 0.4);
          run.pod = null; run.podT = 55;
        } else if (q.life <= 0) { run.pod = null; run.podT = 55; }
      }
    }
  }

  // gentle early on, steeper after level 14 so a run doesn't end with every weapon maxed
  function xpNeed(l) { return Math.floor(3 + (l - 1) * 3.2 + Math.pow(l - 1, 1.6) * 0.5 + Math.pow(Math.max(0, l - 14), 2) * 1.0); }

  const Evo = window.GD_EVOLUTIONS;
  const evolved = (w) => Evo.active(w, run.perkPicks);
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
    return ty === DIRT ? P.dirt : ty === HARD ? P.hard : ty === GOLD ? '#f2c230' : ty === IRON ? E.MATERIALS.iron.color : ty === CRYSTAL ? E.MATERIALS.crystal.color : ty === CHEST ? '#9a6233' : ty === EMBER ? '#ff7a2a' : P.stone;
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
    const material = ty === IRON ? 'iron' : ty === CRYSTAL ? 'crystal' : ty === EMBER ? 'ember' : null;
    if (material) {
      run.cargo = E.bag(run.cargo);
      const amount = E.plan(save, run.depth, D.FORGE).yield[material] + (Math.random() < (run.stats.forgeBonus?.oreBonus || 0) ? 1 : 0);
      run.cargo[material] += amount;
      text(x, y - 24, '+' + amount + ' ' + L(E.MATERIALS[material].name), E.MATERIALS[material].color, 11);
    }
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
  function nearest(x, y, maxR, visible = false) {
    let best = null, bd = maxR * maxR;
    for (const e of run.enemies) {
      if (e.under || e.hp <= 0) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d < bd && (!visible || lineClear(x, y, e.x, e.y))) { bd = d; best = e; }
    }
    return best;
  }
  function wallHit(x0, y0, x1, y1, radius = 0) {
    return C.trace(run.tiles, MW, MH, T, x0, y0, x1, y1, radius);
  }
  function lineClear(x0, y0, x1, y1) { return !wallHit(x0, y0, x1, y1); }
  function shotTargets(s, x0, y0, x1, y1, radius) {
    const targets = [];
    for (const e of run.enemies) {
      if (e.hp <= 0 || e.under || (s.hit && s.hit.has(e))) continue;
      const t = C.circleHit(x0, y0, x1, y1, e.x, e.y, e.r + radius);
      if (t !== null && lineClear(x0, y0, e.x, e.y)) targets.push({ e, t });
    }
    return targets.sort((a, b) => a.t - b.t);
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
    const hpMul = 1.05 * (type === 'boss' ? run.mult * 2.1 : run.mult * (1 + Math.pow(Math.min(1.2, run.t / D.RUN_TIME), 1.5) * 1.7)); // slow at first, same toughness at the end;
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
    if (run.bossSpawned && run.enemies.length >= 7 + Math.floor(run.di / 2)) return;
    if (run.swarms.length && t >= run.swarms[0]) {
      run.swarms.shift();
      showBig(tr('swarm'), 1600);
      const kinds = [['bat'], ['mite'], ['worm', 'mite'], ['gloom', 'bat'], ['tusk', 'mite']][Math.floor(Math.random() * (t > 150 ? 5 : t > 90 ? 3 : 2))];
      for (let k = 0; k < 14 + run.di * 3 + Math.floor(t / 60) * 2; k++) { const s = spawnPoint(230, 300); if (s) spawnEnemy(kinds[k % kinds.length], s.x, s.y); }
    }
    if (run.spawnT > 0 || run.enemies.length > 180) return;
    let interval = Math.max(0.17, 1.15 - 0.95 * (t / D.RUN_TIME)) / ((1 + 0.15 * run.di) * 1.06);
    if (run.bossSpawned) interval = 2.8 - .08 * run.di;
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
    const earlyBiome = run.depth <= 6 && run.layer === 1;
    const bias = earlyBiome ? 1.8 : 3;
    for (const w of weights) if (w.id === run.feat) w.weight *= bias;
    if (run.feat && !weights.some((w) => w.id === run.feat) && t > 20) weights.push({ id: run.feat, weight: bias });
    const group = run.bossSpawned ? 1 : 1 + Math.floor(t / 48);
    for (let k = 0; k < group; k++) {
      const s = spawnPoint(260, 380);
      if (!s) continue;
      let type = pickWeighted(weights).id;
      // Early mushroom healers should not sustain each other before the first evolution.
      if (earlyBiome && type === 'shroom' && run.enemies.some(e => e.type === type && e.hp > 0)) type = 'mite';
      const e = spawnEnemy(type, s.x + (Math.random() - 0.5) * 10, s.y + (Math.random() - 0.5) * 10);
      if (t > 75 && e.type !== 'bat' && e.type !== 'gloom' && Math.random() < 0.05 + run.di * 0.01) makeElite(e);
    }
  }
  function spawnBoss() {
    run.bossSpawned = true;
    // Keep nearby fights intact. Retire distant waves without kills or loot
    // so the final encounter isn't buried under the previous wave.
    const p = run.player;
    run.enemies = run.enemies.filter(e => Math.hypot(e.x - p.x, e.y - p.y) < 265);
    run.swarms = [];
    run.spawnT = 5;
    const s = spawnPoint(280, 320) || { x: run.player.x + 300, y: run.player.y };
    run.boss = spawnEnemy('boss', s.x, s.y);
    const { cycle } = GD_BOSSES.get(run.depth);
    showBig(GD_BOSSES.label(cycle[0], lang, true), 2400);
    S.play('roar');
    run.shake = 10;
    document.getElementById('bossbar').classList.remove('hidden');
    document.getElementById('bossname').textContent = GD_BOSSES.name(run.depth, lang);
  }

  function releaseBossAttack(e) {
    const cast = e.cast, p = run.player;
    const damage = 12 + 1.6 * run.di;
    let hit = false;
    for (const l of cast.lines) {
      if (l.shot) {
        const speed = 115 + 4 * run.di;
        // Limit travel to the preview even if the player dug out the wall during windup.
        run.foes.push({ bossDepth: run.depth, x: l.x, y: l.y, vx: l.dx * speed, vy: l.dy * speed,
          life: Math.hypot(l.x2 - l.x, l.y2 - l.y) / speed, dmg: damage });
      } else if (C.circleHit(l.x,l.y,l.x2,l.y2,p.x,p.y,l.r) !== null && lineClear(l.x,l.y,p.x,p.y)) {
        hit = true;
      }
    }
    for (const d of cast.disks) {
      if (cast.minion) {
        if (run.enemies.length < 180 && Math.hypot(p.x-d.x,p.y-d.y) > 36) spawnEnemy(cast.minion,d.x,d.y);
      } else if (Math.hypot(p.x-d.x,p.y-d.y) < d.r && lineClear(d.x,d.y,p.x,p.y)) hit = true;
      flash(d.x,d.y,d.r * 1.4,.2);
    }
    // The dwarf's centre must still be on a mark. Intersections only hit once.
    S.play(cast.minion ? 'roar' : cast.disks.length ? 'stomp' : 'throw', 80);
    if (hit) hurtPlayer(damage * 1.2);
  }

  function updateBoss(e, dt, dist) {
    const p = run.player;
    if (!e.rage && e.hp < e.max / 2) {
      e.rage = true; e.speed *= 1.2;
      e.turn = GD_BOSSES.get(run.depth).cycle.length;
      S.play('roar'); ring(e.x,e.y,58,'#ff764f',.5);
    }
    if (e.cast) {
      const prev = e.cast.left;
      e.cast.left -= dt;
      if (prev > 0 && e.cast.left <= 0) releaseBossAttack(e);
      if (e.cast.left < -.16) {
        e.cast = null;
        e.recovery = (e.rage ? 1.65 : 2.2) - .045 * run.di;
      }
      return 0;
    }
    // Old snapshots have no turn, recovery or cast. Resume with a full warning.
    e.recovery = (e.recovery ?? 2) - dt;
    if (e.recovery > 0 || dist > 160 || !lineClear(e.x,e.y,p.x,p.y)) return e.speed;
    e.cast = GD_BOSSES.prepare(run.depth,e,p,wallHit);
    e.turn = (e.turn || 0) + 1;
    if (!e.cast.lines.length && !e.cast.disks.length) {
      e.cast = null; e.recovery = .45; return e.speed;
    }
    return 0;
  }

  function hurtEnemy(e, dmg, kx, ky) {
    if (e.hp <= 0 || e.under) return;
    dmg *= run.stats.might * (e.type === 'boss' ? 1 + (run.stats.forgeBonus?.bossDamage || 0) : 1);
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
    ring(e.x, e.y, e.r * 2.6, 'rgba(255,240,210,.9)', 0.3);
    S.play('kill', 40);
    const col = { mite: '#7a4a96', bat: '#5a4248', spit: '#6fae3a', puff: '#d95a48', golem: '#77706a', boss: '#7a4a96', tusk: '#b8834a', worm: '#e8a090', shroom: '#4fdcaa', gloom: '#a88ae8' }[e.type];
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
    p.hp -= dmg; p.inv = 0.7 + (run.stats.forgeBonus?.inv || 0); run.shake = Math.max(run.shake, 5);
    S.play('hurt', 120);
    window.Retention.buzz('tap');
    if (p.hp <= 0) { p.hp = 0; playerDown(); }
  }

  function explode(x, y, R, dmg, src) {
    const terrain = run.tiles.slice();
    const blastTrace = (tx, ty) => C.trace(terrain, MW, MH, T, x, y, tx, ty);
    S.play('boom', 60);
    run.shake = Math.max(run.shake, src === 'enemy' ? 4 : 7);
    flash(x, y, R * 2.2, 0.35);
    for (let k = 0; k < 22; k++) {
      const a = Math.random() * 6.28, s = 60 + Math.random() * 220;
      part(x, y, Math.cos(a) * s, Math.sin(a) * s, 0.5, k % 3 ? '#ffb347' : '#ffe58a', 3 + Math.random() * 3, 0, true);
    }
    for (let k = 0; k < 8; k++) part(x, y, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80, 0.9, 'rgba(90,80,70,.6)', 9, -20);
    if (src === 'enemy') {
      const p = run.player;
      if (Math.hypot(p.x - x, p.y - y) < R + p.r && !blastTrace(p.x, p.y)) hurtPlayer(dmg * (1 + 0.25 * run.di));
    } else {
      for (const e of run.enemies.slice()) {
        const d = Math.hypot(e.x - x, e.y - y);
        if (d < R + e.r && !blastTrace(e.x, e.y)) hurtEnemy(e, dmg, ((e.x - x) / (d || 1)) * 120, ((e.y - y) / (d || 1)) * 120);
      }
    }
    const targets = [];
    const minX = Math.max(0, Math.floor((x - R) / T)), maxX = Math.min(MW - 1, Math.floor((x + R) / T));
    const minY = Math.max(0, Math.floor((y - R) / T)), maxY = Math.min(MH - 1, Math.floor((y + R) / T));
    for (let ty = minY; ty <= maxY; ty++) for (let tx = minX; tx <= maxX; tx++) {
      const i = ty * MW + tx, cx = tx * T + T / 2, cy = ty * T + T / 2;
      const d = Math.hypot(cx - x, cy - y);
      if (d >= R || terrain[i] === EMPTY) continue;
      const hit = blastTrace(cx, cy);
      if (!hit || hit.i === i) targets.push([i, d]);
    }
    for (const [i, d] of targets) damageTile(i, (src === 'enemy' ? 18 : dmg * 0.9) * (1 - d / R * 0.5), src === 'enemy' ? 'enemy' : 'player');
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
        sp = updateBoss(e, dt, dist);
        // Guardians bore through ordinary rock as they approach.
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
      if (dist < e.r + p.r - 2 && b.dmg > 0 && !e.under && !(e.stun > 0)) {
        if (e.type !== 'boss') hurtPlayer(e.dmg);
        else if (lineClear(e.x,e.y,p.x,p.y)) hurtPlayer(Math.min(e.dmg, 28 + 2 * run.di));
      }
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
  // Secondary hits originate at the impact, never on the far side of a wall.
  function branchHit(from, count, range, dmg, id) {
    const targets = run.enemies.filter(e => e !== from && e.hp > 0 && !e.under &&
      Math.hypot(e.x - from.x, e.y - from.y) < range && lineClear(from.x, from.y, e.x, e.y));
    const dist = e => (e.x - from.x) ** 2 + (e.y - from.y) ** 2;
    targets.sort((a, b) => dist(a) - dist(b));
    for (const e of targets.slice(0, count)) {
      run.zaps.push({ pts: [[from.x, from.y], [e.x, e.y]], life: 0.14, color: Evo.recipes[id].color, straight: id === 'rivet' });
      hurtEnemy(e, dmg, 0, 0);
    }
  }
  function pulse(x, y, radius, dmg, push, id) {
    const color = Evo.recipes[id].color;
    for (const e of run.enemies.slice()) {
      const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
      if (d < radius + e.r && lineClear(x, y, e.x, e.y)) hurtEnemy(e, dmg, dx / d * push, dy / d * push);
    }
    // Rays end at the first solid tile, including along diagonals in tight tunnels.
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12, ux = Math.cos(a), uy = Math.sin(a);
      const wall = wallHit(x, y, x + ux * radius, y + uy * radius);
      const d = wall ? Math.max(0, Math.hypot(wall.x - x, wall.y - y) - 3) : radius;
      part(x + ux * d, y + uy * d, -ux * 48, -uy * 48, 0.29, color, 4, 0, true);
      run.parts[run.parts.length - 1].blockedByWalls = true;
    }
  }
  function mothWeb(w, s, orbit) {
    w.links = [];
    for (let i = 0; i < orbit.length; i++) {
      const a = orbit[i], b = orbit[(i + 1) % orbit.length];
      if (!a || !b || !lineClear(...a, ...b)) continue;
      w.links.push([a, b]);
      for (const e of run.enemies) {
        if (e.under || e.hp <= 0 || e.cd.web > 0 ||
            C.circleHit(...a, ...b, e.x, e.y, e.r + 2) === null || !lineClear(...a, e.x, e.y)) continue;
        e.cd.web = 0.6;
        hurtEnemy(e, s.dmg * 0.45, 0, 0);
      }
    }
  }
  function updateWeapons(dt) {
    const p = run.player, st = run.stats;
    for (const w of run.weapons) {
      const s = wstats(w), evo = evolved(w);
      w.t -= dt;
      if (w.id === 'pick') {
        if (w.t > 0) continue;
        const tg = nearest(p.x, p.y, 240);
        const base = tg ? Math.atan2(tg.y - p.y, tg.x - p.x) : Math.atan2(p.fy, p.fx);
        for (let k = 0; k < s.count; k++) {
          const a = base + (k - (s.count - 1) / 2) * 0.55;
          run.shots.push({ kind: 'pick', evo, x: p.x, y: p.y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, life: 0.45, back: false, dmg: s.dmg, hit: new Set(), spin: 0 });
        }
        S.play('throw', 80);
        w.t = s.cd * st.cd;
      } else if (w.id === 'rivet') {
        if (w.t > 0) continue;
        const tg = nearest(p.x, p.y, 300, true);
        if (!tg) { w.t = 0.1; continue; }
        const base = Math.atan2(tg.y - p.y, tg.x - p.x);
        for (let k = 0; k < s.count; k++) {
          const a = base + (k - (s.count - 1) / 2) * 0.14;
          run.shots.push({ kind: 'rivet', evo, x: p.x, y: p.y - 4, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, life: 0.7, dmg: s.dmg, ang: a });
        }
        S.play('shoot', 60);
        w.t = s.cd * st.cd;
      } else if (w.id === 'flame') {
        const tg = nearest(p.x, p.y, s.range + 30, true);
        const want = tg ? Math.atan2(tg.y - p.y, tg.x - p.x) : Math.atan2(p.fy, p.fx);
        let da = want - w.aim; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283;
        w.aim += da * Math.min(1, dt * 10);
        w.on = !!tg || p.moving;
        if (!w.on) continue;
        for (let k = 0; k < 3; k++) {
          const a = w.aim + (Math.random() - 0.5) * s.arc * 1.6, sp2 = s.range * (2 + Math.random() * 1.5);
          part(p.x, p.y, Math.cos(a) * sp2, Math.sin(a) * sp2, 0.32, Math.random() < 0.5 ? '#ff7a2a' : '#ffd24a', 4 + Math.random() * 4, -30, true);
          run.parts[run.parts.length - 1].blockedByWalls = true;
        }
        if (w.t > 0) continue;
        w.t = s.cd * st.cd;
        for (const e of run.enemies.slice()) {
          const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
          if (d > s.range + e.r) continue;
          let da2 = Math.atan2(dy, dx) - w.aim; while (da2 > Math.PI) da2 -= 6.283; while (da2 < -Math.PI) da2 += 6.283;
          if ((Math.abs(da2) < s.arc || d < e.r + 14) && lineClear(p.x, p.y, e.x, e.y)) hurtEnemy(e, s.dmg, 0, 0);
        }
        if (evo) {
          w.bursts = ((w.bursts || 0) + 1) % 5;
          if (!w.bursts) pulse(p.x, p.y, s.range * 0.8, s.dmg, 0, 'flame');
        }
        const wall = wallHit(p.x, p.y, p.x + Math.cos(w.aim) * s.range, p.y + Math.sin(w.aim) * s.range);
        if (wall) damageTile(wall.i, s.dmg * 0.6, 'player');
      } else if (w.id === 'wisp') {
        w.ang += dt * 3.3;
        w.pos = [];
        const orbit = evo && new Array(s.count);
        for (let k = 0; k < s.count; k++) {
          const a = w.ang + (k / s.count) * 6.283;
          const x = p.x + Math.cos(a) * s.radius, y = p.y + Math.sin(a) * s.radius;
          if (!lineClear(p.x, p.y, x, y)) continue;
          w.pos.push([x, y]);
          if (evo) orbit[k] = w.pos[w.pos.length - 1];
          for (const e of run.enemies) {
            if ((e.cd.wisp || 0) > 0) continue;
            if (Math.abs(e.x - x) < e.r + 10 && Math.abs(e.y - y) < e.r + 10 && lineClear(x, y, e.x, e.y)) { e.cd.wisp = 0.45; hurtEnemy(e, s.dmg, (e.x - p.x) * 0.8, (e.y - p.y) * 0.8); }
          }
        }
        if (evo) mothWeb(w, s, orbit);
      } else if (w.id === 'dyna') {
        if (w.t > 0) continue;
        w.t = s.cd * st.cd;
        for (let k = 0; k < s.count; k++) {
          const near = run.enemies.filter((e) => e.hp > 0 && !e.under && Math.hypot(e.x - p.x, e.y - p.y) < 230 && lineClear(p.x, p.y, e.x, e.y));
          let tx, ty;
          if (near.length) { const e = near[Math.floor(Math.random() * near.length)]; tx = e.x; ty = e.y; }
          else { const a = Math.random() * 6.28; tx = p.x + Math.cos(a) * 90; ty = p.y + Math.sin(a) * 90; }
          run.shots.push({ kind: 'dyna', evo, x: p.x, y: p.y, sx: p.x, sy: p.y, tx, ty, t: 0, dur: 0.55, fuse: 0.3 + k * 0.12, dmg: s.dmg, radius: s.radius });
        }
        S.play('throw', 80);
      } else if (w.id === 'quake') {
        if (w.t > 0) continue;
        w.t = s.cd * st.cd;
        S.play('stomp');
        run.shake = Math.max(run.shake, 3);
        run.shots.push({ kind: 'ring', x: p.x, y: p.y, r: 10, max: s.radius, life: 0.35 });
        if (evo) run.shots.push({ kind: 'echo', x: p.x, y: p.y, delay: 0.48, radius: s.radius * 1.15, dmg: s.dmg * 0.4 });
        for (const e of run.enemies.slice()) {
          const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
          if (d < s.radius + e.r && lineClear(p.x, p.y, e.x, e.y)) hurtEnemy(e, s.dmg, (dx / d) * 260, (dy / d) * 260);
        }
      } else if (w.id === 'bolt') {
        if (w.t > 0) continue;
        let tg = nearest(p.x, p.y, 260, true);
        if (!tg) { w.t = 0.15; continue; }
        w.t = s.cd * st.cd;
        const first = tg;
        const hit = new Set(), pts = [[p.x, p.y]];
        for (let j = 0; j <= s.jumps && tg; j++) {
          hit.add(tg); pts.push([tg.x, tg.y]);
          hurtEnemy(tg, s.dmg * (j ? 0.85 : 1), 0, 0);
          let nb = null, bd = 140 * 140;
          for (const e of run.enemies) { if (hit.has(e) || e.under || e.hp <= 0) continue; const d = (e.x - tg.x) ** 2 + (e.y - tg.y) ** 2; if (d < bd && lineClear(tg.x, tg.y, e.x, e.y)) { bd = d; nb = e; } }
          tg = nb;
        }
        run.zaps.push({ pts, life: 0.18 });
        if (evo) branchHit(first, 2, 112, s.dmg * 0.55, 'bolt');
        flash(pts[1][0], pts[1][1], 90, 0.2);
        S.play('shoot', 60);
      } else if (w.id === 'spikes') {
        if (w.t > 0) continue;
        w.t = s.cd * st.cd;
        run.shots.push({ kind: 'spike', evo, x: p.x, y: p.y, r: s.radius, life: s.life, max: s.life, dmg: s.dmg, seed: Math.random() * 100 });
      }
    }
  }

  function returnPick(s) {
    s.back = true; s.hit.clear();
    if (!s.evo) return;
    const back = Math.atan2(-s.vy, -s.vx);
    for (const ang of [back - 0.53, back + 0.53]) {
      run.shots.push({ kind: 'rivet', shard: true, x: s.x, y: s.y, ang,
        vx: Math.cos(ang) * 280, vy: Math.sin(ang) * 280, life: 0.27, dmg: s.dmg * 0.35 });
    }
  }
  function updateShots(dt) {
    const p = run.player;
    for (let n = run.shots.length - 1; n >= 0; n--) {
      const s = run.shots[n];
      let dead = false;
      if (s.kind === 'pick' || s.kind === 'rivet') {
        const pick = s.kind === 'pick', x0 = s.x, y0 = s.y;
        const travel = s.shard ? Math.min(dt, s.life) : dt;
        let dx = s.vx * travel, dy = s.vy * travel;
        if (pick) {
          s.spin += dt * 18;
          if (!(s.hit instanceof Set)) s.hit = new Set();
          if (s.back) {
            const d = Math.hypot(p.x - x0, p.y - y0);
            if (d < 16) { run.shots.splice(n, 1); continue; }
            const step = Math.min(d, 400 * dt);
            dx = (p.x - x0) / d * step; dy = (p.y - y0) / d * step;
          }
        }
        const wall = wallHit(x0, y0, x0 + dx, y0 + dy, pick ? 8 : 3);
        const x1 = wall ? wall.x : x0 + dx, y1 = wall ? wall.y : y0 + dy;
        // Resolve enemies only along the unobstructed segment, before changing terrain.
        const targets = shotTargets(s, x0, y0, x1, y1, pick ? 10 : 3);
        s.x = x1; s.y = y1;
        for (const { e, t } of targets) {
          if (pick) s.hit.add(e);
          else if (s.evo) branchHit(e, 1, 94, s.dmg * 0.45, 'rivet');
          hurtEnemy(e, s.dmg, s.vx * (pick ? 0.15 : 0.08), s.vy * (pick ? 0.15 : 0.08));
          if (!pick) { s.x = x0 + (x1 - x0) * t; s.y = y0 + (y1 - y0) * t; dead = true; break; }
        }
        if (wall && !dead) {
          if (pick && s.back) dead = true; // returning picks cannot cut across a corner
          else {
            if (!s.shard) damageTile(wall.i, s.dmg * 0.9 * (pick ? run.stats.mine / 24 : 1), 'player');
            if (pick) returnPick(s); else dead = true;
          }
        }
        if (!pick || !s.back) {
          s.life -= dt;
          if (s.life <= 0) { if (pick) returnPick(s); else dead = true; }
        }
      } else if (s.kind === 'dyna') {
        if (s.t < s.dur) {
          s.t = Math.min(s.dur, s.t + dt);
          const k = s.t / s.dur;
          const x = s.sx + (s.tx - s.sx) * k, y = s.sy + (s.ty - s.sy) * k;
          const wall = wallHit(s.x, s.y, x, y, 4);
          s.x = wall ? wall.x : x; s.y = wall ? wall.y : y;
          if (wall) s.t = s.dur; // land on this side of the obstruction
          s.height = wall ? 0 : Math.sin(k * Math.PI) * 40;
        } else {
          s.height = 0; s.fuse -= dt;
          if (Math.random() < 0.6) part(s.x + 2, s.y - 10, (Math.random() - 0.5) * 40, -60, 0.25, '#ffe58a', 2, 0, true);
          if (s.fuse <= 0) {
            explode(s.x, s.y, s.radius, s.dmg, 'player'); dead = true;
            if (s.evo) run.shots.push({ kind: 'cloud', x: s.x, y: s.y, radius: s.radius * 0.78, dmg: s.dmg * 0.1, delay: 0.35, ticks: 3 });
          }
        }
      } else if (s.kind === 'cloud' || s.kind === 'echo') {
        s.delay -= dt;
        if (s.delay <= 0) {
          const echo = s.kind === 'echo';
          pulse(s.x, s.y, s.radius, s.dmg, echo ? 120 : 0, echo ? 'quake' : 'dyna');
          if (echo || --s.ticks <= 0) dead = true;
          else s.delay += 0.35;
        }
      } else if (s.kind === 'ring') {
        s.life -= dt; s.r += (s.max - s.r) * Math.min(1, dt * 14);
        if (s.life <= 0) dead = true;
      } else if (s.kind === 'spike') {
        s.life -= dt;
        for (const e of run.enemies) {
          if (e.under || (e.cd.spike || 0) > 0 || (!s.evo && D.ENEMIES[e.type].fly)) continue;
          const dx = e.x - s.x, dy = e.y - s.y;
          if (Math.abs(dx) < s.r + e.r * 0.5 && Math.abs(dy) < s.r * 0.7 + e.r * 0.5 && lineClear(s.x, s.y, e.x, e.y)) {
            e.cd.spike = 0.4;
            const push = s.evo ? 85 / (Math.hypot(dx, dy) || 1) : 0;
            hurtEnemy(e, s.dmg, dx * push, dy * push);
          }
        }
        if (s.life <= 0) dead = true;
      }
      if (dead) run.shots.splice(n, 1);
    }
    for (let n = run.foes.length - 1; n >= 0; n--) {
      const f = run.foes[n];
      f.life -= dt;
      const wall = wallHit(f.x, f.y, f.x + f.vx * dt, f.y + f.vy * dt, 4);
      const x = wall ? wall.x : f.x + f.vx * dt, y = wall ? wall.y : f.y + f.vy * dt;
      const hitPlayer = C.circleHit(f.x, f.y, x, y, p.x, p.y, p.r + 5) !== null && lineClear(f.x, f.y, p.x, p.y);
      let dead = f.life <= 0 || !!wall;
      if (f.life > 0 && hitPlayer) { hurtPlayer(f.dmg); dead = true; }
      f.x = x; f.y = y;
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
      if (q.blockedByWalls && wallHit(q.x, q.y, q.x + q.vx * dt, q.y + q.vy * dt, q.size / 2)) { run.parts.splice(n, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.grav * dt;
      const f = Math.pow(0.05, dt); q.vx *= f; q.vy *= f;
    }
    for (let n = run.texts.length - 1; n >= 0; n--) { const q = run.texts[n]; q.life -= dt; q.y -= 30 * dt; if (q.life <= 0) run.texts.splice(n, 1); }
    for (let n = run.lights.length - 1; n >= 0; n--) { const q = run.lights[n]; q.life -= dt; if (q.life <= 0) run.lights.splice(n, 1); }
    for (let n = run.rings.length - 1; n >= 0; n--) { const q = run.rings[n]; q.life -= dt; if (q.life <= 0) run.rings.splice(n, 1); }
    if (run.zaps) for (let n = run.zaps.length - 1; n >= 0; n--) { run.zaps[n].life -= dt; if (run.zaps[n].life <= 0) run.zaps.splice(n, 1); }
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
  // rock tile cut to the open sides: rounded outer corners, lit top edge, dark face toward the floor below
  function wallSprite(t, v, m) {
    const key = t * 128 + v * 16 + m;
    let s = sprites.walls[key];
    if (s) return s;
    const base = sprites.tiles[t === IRON ? STONE : t][v], P = sprites.P;
    const up = m & 1, rt = m & 2, dn = m & 4, lf = m & 8;
    const R = 10;
    const r1 = up && lf ? R : 0, r2 = up && rt ? R : 0, r3 = dn && rt ? R : 0, r4 = dn && lf ? R : 0;
    const x0 = lf ? 0.5 : 0, x1 = rt ? T - 0.5 : T, y0 = up ? 0.5 : 0, y1 = dn ? T - 0.5 : T;
    const path = (g) => {
      g.beginPath();
      g.moveTo(x0 + r1, y0); g.lineTo(x1 - r2, y0); if (r2) g.arcTo(x1, y0, x1, y0 + r2, r2);
      g.lineTo(x1, y1 - r3); if (r3) g.arcTo(x1, y1, x1 - r3, y1, r3);
      g.lineTo(x0 + r4, y1); if (r4) g.arcTo(x0, y1, x0, y1 - r4, r4);
      g.lineTo(x0, y0 + r1); if (r1) g.arcTo(x0, y0, x0 + r1, y0, r1);
      g.closePath();
    };
    s = A.sprite(T, T, ps, 0, 0, (g) => {
      g.save(); path(g); g.clip();
      g.drawImage(base, 0, 0, T, T);
      if (up) { // light catches the top
        const gr = g.createLinearGradient(0, 0, 0, 9); gr.addColorStop(0, 'rgba(255,236,205,.32)'); gr.addColorStop(1, 'rgba(255,236,205,0)');
        g.fillStyle = gr; g.fillRect(0, 0, T, 9);
      }
      if (lf && t !== BEDROCK) { const gr = g.createLinearGradient(0, 0, 6, 0); gr.addColorStop(0, 'rgba(255,236,205,.16)'); gr.addColorStop(1, 'rgba(255,236,205,0)'); g.fillStyle = gr; g.fillRect(0, 0, 6, T); }
      if (rt) { const gr = g.createLinearGradient(T, 0, T - 7, 0); gr.addColorStop(0, 'rgba(0,0,0,.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(T - 7, 0, 7, T); }
      if (dn) { // front face of the wall
        const top = T - 10;
        g.fillStyle = A.shade(P.stone, -0.3); g.globalAlpha = 0.85; g.fillRect(0, top, T, 10); g.globalAlpha = 1;
        const gr = g.createLinearGradient(0, top, 0, T); gr.addColorStop(0, 'rgba(255,230,200,.16)'); gr.addColorStop(0.3, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.5)');
        g.fillStyle = gr; g.fillRect(0, top, T, 10);
        g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(0, top + 4.5); g.quadraticCurveTo(T / 2, top + 3.5, T, top + 4.8); g.stroke();
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, top - 1.2, T, 1.2);
      }
      g.restore();
      if (m) { // soft dark outline only along open sides
        g.save(); path(g); g.clip();
        g.strokeStyle = 'rgba(10,6,4,.75)'; g.lineWidth = 2.4;
        g.beginPath();
        if (up) { g.moveTo(x0 - 1, y0); g.lineTo(x1 + 1, y0); }
        if (dn) { g.moveTo(x0 - 1, y1); g.lineTo(x1 + 1, y1); }
        if (lf) { g.moveTo(x0, y0 - 1); g.lineTo(x0, y1 + 1); }
        if (rt) { g.moveTo(x1, y0 - 1); g.lineTo(x1, y1 + 1); }
        g.stroke();
        g.restore();
        g.save(); path(g); g.strokeStyle = 'rgba(10,6,4,.75)'; g.lineWidth = 1.2;
        g.beginPath();
        if (r1) g.arc(x0 + r1, y0 + r1, r1, Math.PI, Math.PI * 1.5);
        if (r2) g.arc(x1 - r2, y0 + r2, r2, Math.PI * 1.5, Math.PI * 2);
        g.stroke(); g.beginPath();
        if (r3) g.arc(x1 - r3, y1 - r3, r3, 0, Math.PI * 0.5);
        g.stroke(); g.beginPath();
        if (r4) g.arc(x0 + r4, y1 - r4, r4, Math.PI * 0.5, Math.PI);
        g.stroke(); g.restore();
      }
    });
    A.pixelate(s);
    rgbMod(s, G.rock);
    sprites.walls[key] = s;
    return s;
  }

  // Snap the darkness to a few levels with an ordered dither, like old hardware palettes did.
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function ditherLight() {
    const w = light.width, h = light.height;
    const im = lctx.getImageData(0, 0, w, h), d = im.data;
    const STEP = 255 / 4;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4 + 3;
      const v = d[i] / STEP, f = Math.floor(v), e = v - f; // hard bands, a checker only right at each band edge
      d[i] = Math.min(255, (f + (e > 0.6 || (e > 0.4 && ((x ^ y) & 1)) ? 1 : 0)) * STEP);
    }
    lctx.putImageData(im, 0, 0);
  }

  // Every finished frame is snapped to a fixed 32-colour palette (Endesga 32).
  const PALETTE = ['be4a2f', 'd77643', 'ead4aa', 'e4a672', 'b86f50', '733e39', '3e2731', 'a22633', 'e43b44', 'f77622', 'feae34', 'fee761',
    '63c74d', '3e8948', '265c42', '193c3e', '124e89', '0099db', '2ce8f5', 'ffffff', 'c0cbdc', '8b9bb4', '5a6988', '3a4466', '262b44', '181425',
    'ff0044', '68386c', 'b55088', 'f6757a', 'e8b796', 'c28569', '0d0705'].map((h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
  const PAL_LUT = (() => { // 15-bit colour -> packed palette colour
    const lut = new Uint32Array(32768);
    for (let i = 0; i < 32768; i++) {
      const r = ((i >> 10) & 31) * 8.23, g = ((i >> 5) & 31) * 8.23, b = (i & 31) * 8.23;
      let best = 0, bd = 1e9;
      for (let k = 0; k < PALETTE.length; k++) { const q = PALETTE[k], dr = r - q[0], dg = g - q[1], db = b - q[2], d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11; if (d < bd) { bd = d; best = k; } }
      const q = PALETTE[best]; lut[i] = (255 << 24) | (q[2] << 16) | (q[1] << 8) | q[0];
    }
    return lut;
  })();
  function paletteSnap() {
    if (!(run || menuScene)) return;
    const w = cv.width, h = cv.height, im = ctx.getImageData(0, 0, w, h), d = im.data, out = new Uint32Array(d.buffer);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, o = i * 4, t = 0;
      const r = Math.max(0, Math.min(255, d[o] + t)), g = Math.max(0, Math.min(255, d[o + 1] + t)), b = Math.max(0, Math.min(255, d[o + 2] + t));
      out[i] = PAL_LUT[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)];
    }
    ctx.putImageData(im, 0, 0);
  }

  function render() {
    const c = ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height);
    const R = run || menuScene;
    if (!R) return;
    ensureSprites(R.di);
    const P = sprites.P, p = R.player;
    const vw = cv.width / ps, vh = cv.height / ps;
    let camX = p.x - vw / 2, camY = p.y - (R === menuScene ? menuAnchor / scale : vh / 2);
    camX = Math.max(-T, Math.min(MW * T + T - vw, camX)); camY = Math.max(-T, Math.min(MH * T + T - vh, camY));
    if (R.shake) { camX += (Math.random() - 0.5) * R.shake; camY += (Math.random() - 0.5) * R.shake; }
    camX = Math.round(camX * ps) / ps; camY = Math.round(camY * ps) / ps;
    const X = (wx) => (wx - camX) * ps, Y = (wy) => (wy - camY) * ps;
    // hard-edged shapes (no anti-aliasing) so everything sits on the pixel grid
    const pxEll = (cx, cy, rx, ry) => {
      cx = Math.round(cx); cy = Math.round(cy); ry = Math.max(1, Math.round(ry));
      for (let y = -ry; y <= ry; y++) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.5)) ** 2))); if (hw > 0) c.fillRect(cx - hw, cy + y, hw * 2, 1); }
    };
    const pxRing = (cx, cy, rx, ry, t, a0, a1) => {
      if (a0 === undefined) { a0 = 0; a1 = Math.PI * 2; }
      const n = Math.max(12, Math.ceil((a1 - a0) * Math.max(rx, ry) * 1.2)), sz = Math.max(1, Math.round(t));
      for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); c.fillRect(Math.round(cx + Math.cos(a) * rx - sz / 2), Math.round(cy + Math.sin(a) * ry - sz / 2), sz, sz); }
    };
    const ts = Math.round(T * ps);
    const tx0 = Math.max(0, Math.floor(camX / T)), tx1 = Math.min(MW - 1, Math.floor((camX + vw) / T));
    const ty0 = Math.max(0, Math.floor(camY / T)), ty1 = Math.min(MH - 1, Math.floor((camY + vh) / T));
    const tiles = R.tiles, hp = R.hp;
    const glow = [];
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const i = ty * MW + tx, t = tiles[i];
      const sx = Math.round(X(tx * T)), sy = Math.round(Y(ty * T)); // round, not floor: float error left 1px gaps
      let v = (tx * 73856093) ^ (ty * 19349663); v = Math.imul(v ^ (v >>> 16), 0x45d9f3b); v = Math.imul(v ^ (v >>> 16), 0x45d9f3b); v = ((v ^ (v >>> 16)) >>> 0) % 14;
      if (v > 7) v = v === 8 ? 1 : 4 + (v & 3); // plain floor most often, mushrooms a bit more than bones
      if (t === EMPTY || t === CHEST) {
        // Keep the old mushroom floor detail in the two fungal caves.
        const floorArt = v===1 && P.id!==3 && P.id!==9 ? 4 : v;
        c.drawImage(sprites.tiles[t][floorArt], sx, sy, ts, ts);
        if (t === EMPTY) {
          if (ty > 0 && tiles[i - MW] !== EMPTY) c.drawImage(sprites.shadowTop, sx, sy, ts, ts);
          if (tx > 0 && tiles[i - 1] !== EMPTY) c.drawImage(sprites.shadowL, sx, sy, ts, ts);
          if (tx < MW - 1 && tiles[i + 1] !== EMPTY) c.drawImage(sprites.shadowR, sx, sy, ts, ts);
        }
        if (t === CHEST) glow.push([tx * T + 16, ty * T + 16, 26]);
      } else {
        const m = (ty > 0 && tiles[i - MW] === EMPTY ? 1 : 0) | (tx < MW - 1 && tiles[i + 1] === EMPTY ? 2 : 0) |
          (ty < MH - 1 && tiles[i + MW] === EMPTY ? 4 : 0) | (tx > 0 && tiles[i - 1] === EMPTY ? 8 : 0);
        if (m) c.drawImage(sprites.tiles[EMPTY][v], sx, sy, ts, ts);
        c.drawImage(wallSprite(t, v, m), sx, sy, ts, ts);
        if (m) { // crisp edge where rock meets floor: dark line, light lip on top
          const ew = G.edgeW || 1;
          c.fillStyle = G.edge;
          if (m & 4) c.fillRect(sx, sy + ts - ew, ts, ew);
          if (m & 2) c.fillRect(sx + ts - ew, sy, ew, ts);
          if (m & 8) c.fillRect(sx, sy, ew, ts);
          if (m & 1) { c.fillRect(sx, sy, ts, ew); c.fillStyle = G.lip; c.fillRect(sx + ew, sy + ew, ts - 2 * ew, 1); }
        }
        if (t !== BEDROCK && hp[i] < TILE_HP[t]) {
          const f = hp[i] / TILE_HP[t];
          c.drawImage(sprites.cracks[f < 0.34 ? 2 : f < 0.67 ? 1 : 0], sx, sy, ts, ts);
        }
        if (t === GOLD || t === IRON || t === CRYSTAL || t === EMBER) {
          const material = t === IRON ? 'iron' : t === CRYSTAL ? 'crystal' : t === EMBER ? 'ember' : 'gold';
          drawOre(c, material, sx + ts / 2, sy + ts / 2, ts * .72);
          sprites.biome.ore(c, material, sx + ts / 2, sy + ts / 2, time);
        }
        if (t === CRYSTAL) glow.push([tx * T + 16, ty * T + 16, 38]);
        else if (t === EMBER) glow.push([tx * T + 16, ty * T + 16, 46 + Math.sin(time * 4 + tx) * 6]);
        else if (t === GOLD) glow.push([tx * T + 16, ty * T + 16, 18]);
      }
    }
    if (R === menuScene) {
      sprites.biome.entrance(c, Math.round(X(p.x)), Math.round(Y(p.y)), time);
    } else {
      sprites.biome.scenery(c, tiles, MW, tx0, ty0, tx1, ty1, X, Y, glow, time, R.layer);
    }
    const draw = (spr, x, y, flip, sc, white) => { // snapped to whole art pixels
      sc = sc || 1;
      const w = Math.round(spr.width * sc), h = Math.round(spr.height * sc);
      const top = Math.round(Y(y) - spr.oy * ps * sc);
      if (flip) {
        const left = Math.round(X(x) + spr.ox * ps * sc - w);
        c.save(); c.translate(left + w, top); c.scale(-1, 1);
        c.drawImage(spr, 0, 0, w, h);
        if (white && spr.white) { c.globalAlpha = white; c.drawImage(spr.white, 0, 0, w, h); c.globalAlpha = 1; }
        c.restore();
      } else {
        const left = Math.round(X(x) - spr.ox * ps * sc);
        c.drawImage(spr, left, top, w, h);
        if (white && spr.white) { c.globalAlpha = white; c.drawImage(spr.white, left, top, w, h); c.globalAlpha = 1; }
      }
    };
    const B = sprites.bits;
    // pickups
    if (R.pickups) for (const k of R.pickups) {
      const bob = Math.sin(time * 5 + k.x) * 1.5;
      draw(k.kind === 'gem' ? B.gem : k.kind === 'big' ? B.bigGem : k.kind === 'gold' ? B.gold : B.meat, k.x, k.y + bob);
    }
    // lift cage
    if (R.lift) {
      const q = R.lift, drop2 = Math.max(0, q.arrive) * 260;
      const lx = Math.round(X(q.x)), ly = Math.round(Y(q.y - drop2)), u = ps;
      c.fillStyle = 'rgba(0,0,0,.4)'; pxEll(X(q.x), Y(q.y + 14), 26 * u * (1 - Math.min(1, q.arrive) * 0.5), 9 * u);
      c.fillStyle = '#3a2a1c'; c.fillRect(Math.round(lx - 18 * u), -10, 1, Math.max(0, Math.round(ly - 22 * u) + 10)); c.fillRect(Math.round(lx + 18 * u), -10, 1, Math.max(0, Math.round(ly - 22 * u) + 10));
      c.fillStyle = '#5a3a20'; c.fillRect(lx - 24 * u, ly - 4 * u, 48 * u, 18 * u);
      c.fillStyle = '#8a5a30'; for (let k = 0; k < 4; k++) c.fillRect(lx - 23 * u, ly - 3 * u + k * 4.4 * u, 46 * u, 3.4 * u);
      c.fillStyle = '#4c545b'; c.fillRect(lx - 25 * u, ly - 26 * u, 4 * u, 40 * u); c.fillRect(lx + 21 * u, ly - 26 * u, 4 * u, 40 * u); c.fillRect(lx - 25 * u, ly - 28 * u, 50 * u, 4 * u);
      c.fillStyle = (time * 3 | 0) % 2 ? '#ffd35a' : '#ff8a3a'; pxEll(lx, ly - 30 * u, 3.5 * u, 3.5 * u);
      if (q.board > 0) {
        c.fillStyle = '#8fe06a'; pxRing(lx, ly + 4 * u, 34 * u, 34 * u, 3, -Math.PI / 2, -Math.PI / 2 + (q.board / 1.4) * 6.283);
      }
    }
    // supply drop
    if (R.pod) {
      const q = R.pod, h = Math.max(0, q.fall) * 320, u = ps;
      c.fillStyle = 'rgba(0,0,0,.4)'; pxEll(X(q.x), Y(q.y + 10), 15 * u * (1 - Math.min(1, q.fall) * 0.6), 5 * u);
      const bx = Math.round(X(q.x)), by = Math.round(Y(q.y - h));
      c.fillStyle = '#3c4a3a'; c.fillRect(bx - 12 * u, by - 10 * u, 24 * u, 20 * u);
      c.fillStyle = '#5c7a54'; c.fillRect(bx - 12 * u, by - 10 * u, 24 * u, 6 * u);
      c.fillStyle = '#d9b25a'; c.fillRect(bx - 12 * u, by - 1 * u, 24 * u, 2.4 * u);
      c.fillStyle = '#e8f5e0'; c.fillRect(bx - 1.6 * u, by - 7 * u, 3.2 * u, 10 * u); c.fillRect(bx - 5 * u, by - 3.6 * u, 10 * u, 3.2 * u);
      if (q.fall <= 0) { c.fillStyle = (time * 4 | 0) % 2 ? '#9cff8a' : '#3a8a30'; pxEll(bx, by - 13 * u, 2.6 * u, 2.6 * u); }
    }
    // crystal spikes on the floor
    if (R.shots) for (const s of R.shots) if (s.kind === 'spike') {
      const u = ps, fade = Math.min(1, s.life / 0.6);
      c.globalAlpha = fade;
      c.fillStyle = 'rgba(40,120,160,.35)'; pxEll(X(s.x), Y(s.y), s.r * ps, s.r * 0.55 * ps);
      for (let k = 0; k < 6; k++) {
        const ox = Math.sin(s.seed + k * 2.3) * s.r * 0.7, oy = Math.cos(s.seed * 1.7 + k * 1.9) * s.r * 0.35, h = Math.round((7 + (k % 3) * 3) * (0.5 + 0.5 * fade)) * u;
        if (s.evo && !lineClear(s.x, s.y, s.x + ox, s.y + oy)) continue;
        const bx = Math.round(X(s.x + ox)), by = Math.round(Y(s.y + oy));
        c.fillStyle = '#123a50'; c.fillRect(bx - 3 * u, by - h - u, 6 * u, h + u);
        c.fillStyle = s.evo ? '#644bb5' : '#2f8ab8'; c.fillRect(bx - 2 * u, by - h, 4 * u, h);
        c.fillStyle = s.evo ? Evo.recipes.spikes.color : '#8af0ff'; c.fillRect(bx, by - h, 2 * u, h - u);
        c.fillStyle = '#ffffff'; c.fillRect(bx, by - h, u, u * 2);
      }
      c.globalAlpha = 1;
    }
    // falling rocks: a growing shadow, then the rock
    if (R.rocks) for (const r of R.rocks) {
      const k = 1 - Math.max(0, r.t) / r.max;
      c.fillStyle = 'rgba(0,0,0,' + (0.25 + k * 0.35) + ')'; pxEll(X(r.x), Y(r.y), (10 + 14 * k) * ps, (4 + 6 * k) * ps);
      c.fillStyle = ((time * 8) | 0) % 2 ? '#ff5a4a' : '#ffb35a'; pxRing(X(r.x), Y(r.y), 24 * ps, 10 * ps, 2);
      if (r.t < 0.45) {
        const h = r.t / 0.45 * 220, bx = Math.round(X(r.x)), by = Math.round(Y(r.y - h)), u = ps;
        c.fillStyle = '#3a3430'; c.fillRect(bx - 7 * u, by - 12 * u, 14 * u, 12 * u);
        c.fillStyle = '#6a625a'; c.fillRect(bx - 6 * u, by - 11 * u, 10 * u, 6 * u);
        c.fillStyle = '#8f877e'; c.fillRect(bx - 5 * u, by - 10 * u, 4 * u, 2 * u);
      }
    }
    if (R.boss?.cast) GD_BOSSES.telegraph(c, R.boss.cast, X, Y, ps);
    // shadows
    c.fillStyle = 'rgba(0,0,0,.35)';
    const shadow = (x, y, r) => pxEll(X(x), Y(y + r * 0.8), r * ps, r * 0.38 * ps);
    if (R.enemies) for (const e of R.enemies) if (e.type !== 'bat' && e.type !== 'gloom' && !e.under) shadow(e.x, e.y, e.r);
    shadow(p.x, p.y + 2, 11);
    // enemies
    if (R.enemies) for (const e of R.enemies) {
      const f = ((time * 7 + e.seed) | 0) % 2;
      if (e.under) { // a moving mound of dirt
        const bx = Math.round(X(e.x)), by = Math.round(Y(e.y)), u = ps, wob = f ? u : 0;
        c.fillStyle = '#2a201a'; c.fillRect(bx - 8 * u, by - 3 * u, 16 * u, 6 * u);
        c.fillStyle = '#6a5a4a'; c.fillRect(bx - 6 * u - wob, by - 5 * u, 12 * u, 4 * u);
        c.fillStyle = '#9a8a76'; c.fillRect(bx - 3 * u + wob, by - 6 * u, 5 * u, 2 * u);
        continue;
      }
      if (e.tele > 0) { // charge warning line
        c.fillStyle = ((time * 16) | 0) % 2 ? '#ff4a3a' : '#ffd35a';
        for (let q = 1; q < 12; q++) { const x = Math.round(X(e.x + e.cx * q * 16)), y = Math.round(Y(e.y + e.cy * q * 16)); c.fillRect(x - ps, y - ps, ps * 2, ps * 2); }
      }
      if (e.elite && ((time * 4) | 0) % 2) { c.fillStyle = '#ff3a50'; pxRing(X(e.x), Y(e.y + e.r * 0.7), e.r * 1.1 * ps, e.r * 0.42 * ps, 1); }
      const flash = Math.max(Math.min(0.85, e.pop * 8), (e.fuse >= 0 || e.tele > 0) && ((time * 14) | 0) % 2 ? 0.7 : 0);
      if (e.type === 'boss') {
        draw(GD_BOSSES.sprite(R.depth, f), e.x, e.y, false, 1, Math.min(.48, flash));
        continue;
      }
      const spr = (e.elite ? sprites.actors.elite : sprites.actors.enemy)[e.type][f];
      if (e.small) c.globalAlpha = 0.7;
      draw(spr, e.x, e.y + (e.pop > 0 ? -1 / ps : 0), (e.tele > 0 || e.dash > 0) ? e.cx < 0 : e.vx < 0, 1, flash);
      c.globalAlpha = 1;
    }
    // player: a pulsing gold ring on the ground marks the hero
    c.fillStyle = ((time * 3) | 0) % 2 ? '#ffe36a' : '#c8a030'; pxRing(X(p.x), Y(p.y + 9), 12 * ps, 4.5 * ps, 1);
    // player
    const blink = p.inv > 0 && ((time * 20) | 0) % 2 === 0;
    if (blink) c.globalAlpha = 0.45; // stays visible while invulnerable
    draw(sprites.actors.dwarf[R.dwarf][p.moving ? ((p.walkT | 0) % 2) : 0], p.x, p.y - (p.moving ? Math.abs(Math.sin(p.walkT * 1.57)) * 1.5 : Math.sin(time * 2.5) * 0.6), p.fx < 0, 1, p.inv > 0.5 && p.inv < 0.7 ? 0.7 : 0);
    c.globalAlpha = 1;
    // shots
    const turn = (a) => ((Math.round(a / (Math.PI / 8)) % 16) + 16) % 16;
    if (R.shots) for (const s of R.shots) {
      if (s.kind === 'pick') draw(B.pick[turn(s.spin)], s.x, s.y);
      else if (s.shard) {
        c.fillStyle = Evo.recipes.pick.color; pxEll(X(s.x), Y(s.y), 4 * ps, 4 * ps);
        c.fillStyle = '#fff'; c.fillRect(X(s.x) - 1, Y(s.y) - 1, 2, 2);
      } else if (s.kind === 'rivet') draw(B.rivet[turn(s.ang)], s.x, s.y);
      else if (s.kind === 'dyna') draw(B.dyna[turn(s.t < s.dur ? s.t * 12 : 0)], s.x, s.y - (s.height || 0));
      else if (s.kind === 'ring') {
        c.fillStyle = 'rgba(255,220,140,' + (s.life / 0.35) * 0.8 + ')';
        pxRing(X(s.x), Y(s.y), s.r * ps, s.r * 0.8 * ps, 3);
      }
    }
    if (R.foes) for (const f of R.foes) {
      if (f.bossDepth) GD_BOSSES.bolt(c, f.bossDepth, X(f.x), Y(f.y));
      else draw(B.acid, f.x, f.y);
    }
    // chain lightning: jagged pixel lines
    if (R.zaps) for (const z of R.zaps) {
      for (let q = 0; q < z.pts.length - 1; q++) {
        const [x0, y0] = z.pts[q], [x1, y1] = z.pts[q + 1];
        const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 14));
        let px0 = X(x0), py0 = Y(y0);
        for (let j = 1; j <= n; j++) {
          const jit = j < n && !z.straight ? (Math.random() - 0.5) * 14 * ps : 0;
          const px1 = X(x0 + (x1 - x0) * j / n) + jit, py1 = Y(y0 + (y1 - y0) * j / n) + jit;
          const m = Math.max(Math.abs(px1 - px0), Math.abs(py1 - py0)) | 0;
          for (let i = 0; i <= m; i++) {
            const x = Math.round(px0 + (px1 - px0) * i / (m || 1)), y = Math.round(py0 + (py1 - py0) * i / (m || 1));
            c.fillStyle = z.color || '#7fd0ff'; c.fillRect(x - 1, y - 1, 3, 3);
            c.fillStyle = '#ffffff'; c.fillRect(x, y, 1, 1);
          }
          px0 = px1; py0 = py1;
        }
      }
    }
    if (R.weapons) for (const w of R.weapons) if (w.id === 'wisp' && w.pos) {
      c.fillStyle = Evo.recipes.wisp.color;
      for (const [a, b] of w.links || []) {
        const steps = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) * ps);
        for (let j = 0; j < steps; j++) {
          if ((j + Math.floor(time * 14)) % 7 > 4) continue;
          c.fillRect(X(a[0] + (b[0] - a[0]) * j / steps), Y(a[1] + (b[1] - a[1]) * j / steps), 1, 1);
        }
      }
      for (const [x, y] of w.pos) draw(B.moth, x, y + Math.sin(time * 9 + x) * 2);
    }
    // rings (kills, level ups, chests)
    if (R.rings) for (const q of R.rings) {
      const k = 1 - q.life / q.max;
      c.globalAlpha = (1 - k) * 0.9; c.fillStyle = q.color;
      pxRing(X(q.x), Y(q.y), q.r * k * ps, q.r * k * 0.8 * ps, (1 - k) * 3 * ps);
    }
    c.globalAlpha = 1;
    // particles
    if (R.parts) {
      for (const q of R.parts) {
        if (q.add) continue;
        c.globalAlpha = Math.min(1, q.life / q.max * 1.5); c.fillStyle = q.color;
        const s = Math.max(1, Math.round(q.size * ps)); c.fillRect(Math.round(X(q.x) - s / 2), Math.round(Y(q.y) - s / 2), s, s);
      }
      c.globalAlpha = 1;
    }
    // ---- darkness ----
    const lw = light.width / cv.width;
    const fog = G.fogC || P.fog;
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = 'rgba(' + fog[0] + ',' + fog[1] + ',' + fog[2] + ',' + (mode === 'menu' ? 0.6 : 0.64) * G.fog + ')';
    lctx.fillRect(0, 0, light.width, light.height);
    lctx.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => {
      const sx = X(x) * lw, sy = Y(y) * lw, sr = r * ps * lw;
      if (sx < -sr || sy < -sr || sx > light.width + sr || sy > light.height + sr) return;
      const g = lctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(0.55, 'rgba(0,0,0,' + a * 0.8 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g; lctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    };
    const lampR = (250 * G.lamp - 140 * (R.dark || 0)) + Math.sin(time * 13) * 3 + Math.sin(time * 7.3) * 4 + (R.dark ? Math.sin(time * 31) * 10 * R.dark : 0);
    hole(p.x + p.fx * 20, p.y + p.fy * 20 - 6, lampR, 1);
    hole(p.x, p.y, 90, 1);
    for (const [x, y, r] of glow) hole(x, y, r, 0.55);
    if (R.lights) for (const q of R.lights) hole(q.x, q.y, q.r, q.life / q.max);
    if (R.weapons) for (const w of R.weapons) {
      if (w.id === 'wisp' && w.pos) for (const [x, y] of w.pos) hole(x, y, 55, 0.9);
      if (w.id === 'flame' && w.on) hole(p.x + Math.cos(w.aim) * 50, p.y + Math.sin(w.aim) * 50, 85, 0.9);
    }
    if (R.shots) for (const s of R.shots) if (s.kind === 'dyna') hole(s.x, s.y, 40, 0.6);
    if (R.boss) hole(R.boss.x, R.boss.y, 94, 1);
    if (R.foes) for (const f of R.foes) hole(f.x, f.y, 22, 0.6);
    if (R.lift) hole(R.lift.x, R.lift.y - Math.max(0, R.lift.arrive) * 260, 110, 0.95);
    if (R.pod) hole(R.pod.x, R.pod.y - Math.max(0, R.pod.fall) * 320, 60, 0.85);
    ditherLight();
    c.drawImage(light, 0, 0, cv.width, cv.height);
    // ---- glowing things on top of the dark ----
    c.globalCompositeOperation = 'lighter';
    {
      const lx = X(p.x + p.fx * 20), ly = Y(p.y + p.fy * 20 - 6), lr = lampR * ps;
      const g = c.createRadialGradient(lx, ly, 0, lx, ly, lr);
      const lc = G.lampC ? G.lampC.join(',') : '255,160,70'; g.addColorStop(0, 'rgba(' + lc + ',' + 0.16 * G.glow + ')'); g.addColorStop(0.6, 'rgba(' + lc + ',' + 0.05 * G.glow + ')'); g.addColorStop(1, 'rgba(' + lc + ',0)');
      c.fillStyle = g; c.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
      // dust motes drifting in the lamp light
      c.fillStyle = 'rgba(255,230,180,.55)';
      for (let k = 0; k < 26; k++) {
        const a = k * 2.399 + time * 0.07 * (1 + (k % 3)), rr = (0.15 + ((k * 0.618) % 1) * 0.8) * lampR;
        const mx = p.x + Math.cos(a) * rr + Math.sin(time * 0.6 + k) * 8, my = p.y + Math.sin(a) * rr * 0.8 + Math.cos(time * 0.4 + k * 2) * 8;
        c.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(time * 1.3 + k));
        c.fillRect(Math.round(X(mx)), Math.round(Y(my)), 1, 1);
      }
      c.globalAlpha = 1;
    }
    if (R.pickups) for (const k of R.pickups) {
      if (k.kind === 'meat') continue;
      const gx = X(k.x), gy = Y(k.y);
      if (gx < -20 || gy < -20 || gx > cv.width + 20 || gy > cv.height + 20) continue;
      c.fillStyle = k.kind === 'gold' ? 'rgba(255,200,60,.22)' : k.kind === 'big' ? 'rgba(230,160,255,.28)' : 'rgba(80,170,255,.22)';
      pxEll(gx, gy, (k.kind === 'big' ? 11 : 7) * ps, (k.kind === 'big' ? 11 : 7) * ps);
    }
    if (R.parts) for (const q of R.parts) {
      if (!q.add) continue;
      c.globalAlpha = Math.min(1, q.life / q.max * 1.4); c.fillStyle = q.color;
      { const r = Math.max(1, Math.round(q.size * ps * 0.6)); c.fillRect(Math.round(X(q.x)) - r, Math.round(Y(q.y)) - r, r * 2, r * 2); }
    }
    c.globalAlpha = 1;
    // eyes in the dark: the sprite's own eye pixels glow
    if (R.enemies) for (const e of R.enemies) {
      if (e.type === 'boss') continue;
      const blinkE = ((time * 0.7 + e.seed) % 3) < 0.08;
      if (blinkE) continue;
      const art = A.ENEMY_ART[e.type], flip = e.vx < 0;
      const spr = sprites.actors.enemy[e.type][((time * 7 + e.seed) | 0) % 2];
      let pts;
      if (spr.eyes) {
        const w = spr.width, left = flip ? Math.round(X(e.x) + spr.ox * ps - w) : Math.round(X(e.x) - spr.ox * ps), top = Math.round(Y(e.y + (e.pop > 0 ? -1 / ps : 0)) - spr.oy * ps);
        pts = spr.eyes.map(([x, y]) => [left + (flip ? w - 1 - x : x), top + y]);
      } else pts = art.eyes.map(([ex, ey]) => [Math.round(X(e.x + (flip ? -ex : ex))), Math.round(Y(e.y + ey))]);
      c.fillStyle = art.eye;
      for (const [x, y] of pts) {
        c.globalAlpha = 0.3; c.fillRect(x - 1, y - 1, 3, 3); c.fillRect(x - 2, y, 5, 1); c.fillRect(x, y - 2, 1, 5);
        c.globalAlpha = 1; c.fillRect(x, y, 1, 1);
      }
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    if (G.vig) { c.globalAlpha = G.vig; c.drawImage(sprites.vignette, 0, 0, cv.width, cv.height); c.globalAlpha = 1; }
    // arrows to the lift and supply drop when they are away from the dwarf
    const arrow = (wx, wy, color, label) => {
      const dx = wx - p.x, dy = wy - p.y, d = Math.hypot(dx, dy);
      if (d < 110) return;
      const a = Math.atan2(dy, dx), R0 = Math.min(cv.width, cv.height) * 0.36;
      const ax = cv.width / 2 + Math.cos(a) * R0, ay = cv.height / 2 + Math.sin(a) * R0 * 1.25;
      c.fillStyle = 'rgba(0,0,0,.55)'; pxEll(ax, ay, 16 * dpr, 16 * dpr);
      { // arrowhead plotted pixel by pixel
        c.fillStyle = color; const k = 1 / dpr, cx = Math.round(ax), cy = Math.round(ay), ca = Math.cos(a), sa = Math.sin(a), R = Math.ceil(14 * dpr);
        for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
          const u = (x * ca + y * sa) * k, v = Math.abs(-x * sa + y * ca) * k;
          if (u <= 13 && v <= (13 - u) * 9 / 19 && u >= -2 - v * 4 / 9) c.fillRect(cx + x, cy + y, 1, 1);
        }
      }
      if (label) {
        c.font = '8px Pixel, monospace'; c.textAlign = 'center';
        pxText(label, Math.round(ax), Math.round(ay + 14), color);
      }
    };
    if (run && R.lift) arrow(R.lift.x, R.lift.y, '#ffd35a', Math.round(Math.hypot(R.lift.x - p.x, R.lift.y - p.y) / T) + ' m');
    if (run && R.pod && R.pod.fall <= 0) arrow(R.pod.x, R.pod.y, '#9cff8a', '');
    // floating numbers, with a hard 1px outline
    function pxText(str, x, y, col) {
      c.fillStyle = '#0d0705';
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) c.fillText(str, x + dx, y + dy);
      c.fillStyle = col; c.fillText(str, x, y);
    }
    if (R.texts) {
      c.textAlign = 'center'; c.lineJoin = 'round';
      for (const q of R.texts) {
        c.globalAlpha = Math.min(1, q.life * 3);
        c.font = (q.size >= 18 ? 16 : 8) + 'px Pixel, monospace';
        pxText(q.s, Math.round(X(q.x)), Math.round(Y(q.y)), q.color);
      }
      c.globalAlpha = 1;
    }
    // hurt vignette
    if (run && run.player.inv > 0.3 && run.player.inv <= 0.7) {
      const g = c.createRadialGradient(cv.width / 2, cv.height / 2, cv.height * 0.3, cv.width / 2, cv.height / 2, cv.height * 0.75);
      g.addColorStop(0, 'rgba(200,0,0,0)'); g.addColorStop(1, 'rgba(200,0,0,' + (run.player.inv - 0.3) + ')');
      c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
    }
  }

  // ---------- HUD ----------
  const $ = (id) => document.getElementById(id);
  $('cargo-hud').innerHTML = Object.keys(E.MATERIALS).map(id => '<span aria-label="' + L(E.MATERIALS[id].name) + '">' + resourceIcon(id) + '<b id="cargo-' + id + '">0</b></span>').join('');
  const hudCache = {};
  function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
  function setWidth(id, f) { const v = Math.round(Math.max(0, Math.min(1, f)) * 1000) / 10 + '%'; if (hudCache[id] !== v) { hudCache[id] = v; $(id).style.width = v; } }
  function compactCount(n) { return n < 10000 ? String(n) : new Intl.NumberFormat(lang, {notation:'compact',maximumFractionDigits:1}).format(n); }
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
    setText('goldnow', compactCount(Math.floor(run.gold)));
    for (const id in E.MATERIALS) setText('cargo-' + id, compactCount((run.cargo || {})[id] || 0));
    if (run.boss) {
      const move = run.boss.cast?.move;
      setText('bossname', GD_BOSSES.name(run.depth, lang) + (move ? ' · ' + GD_BOSSES.label(move, lang) : ''));
      setWidth('bossfill', run.boss.hp / run.boss.max);
    }
    const lk = run.weapons.map((w) => w.id + w.lvl + (w.oc ? '*' : '')).join() + '|' + Object.keys(run.perkPicks).map((k) => k + run.perkPicks[k]).join();
    if (hudCache.load !== lk) {
      hudCache.load = lk;
      let h = '';
      for (const w of run.weapons) h += weaponIcon(w, 'slot w' + (w.oc ? ' oc' : ''));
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
    if (!modal.classList.contains('hidden')) { let note = card.querySelector('.modal-note'); if (!note) { note = document.createElement('div'); note.className = 'modal-note'; card.prepend(note); } note.textContent = s; el.classList.remove('show'); }
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  // ---------- modal ----------
  const modal = $('modal'), card = $('modalcard');
  function openModal(html) { document.body.classList.add('modal-open'); $('toast').classList.remove('show'); card.innerHTML = html; modal.classList.remove('hidden'); card.style.animation = 'none'; void card.offsetWidth; card.style.animation = ''; }
  function closeModal() { document.body.classList.remove('modal-open'); modal.classList.add('hidden'); card.innerHTML = ''; }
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
    if (owned.length < MAX_PERKS) for (const id in D.PERKS) if (!run.perkPicks[id]) {
      const match = run.weapons.find(w => Evo.recipes[w.id].perk === id);
      pool.push({ kind: 'p', id, lvl: 1, weight: match ? (match.lvl >= Evo.level ? 3 : 2) : 1.4 });
    }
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
  const evoText = (ru, en) => lang === 'ru' ? ru : en;
  function weaponIcon(w, classes = '') {
    const on = evolved(w), item = D.WEAPONS[w.id], recipe = Evo.recipes[w.id];
    return '<span class="' + classes + (on ? ' evolved' : '') + '" style="--evo:' + recipe.color + '">' +
      '<img src="' + A.icon(item.icon) + '" alt="' + esc(L(on ? recipe.name : item.name)) + '"><b>' + (w.oc ? '★' : w.lvl) + '</b></span>';
  }
  // Preview only the missing half of a recipe. Already-owned perks never re-trigger it.
  function evoHint(o) {
    const weapon = o.kind === 'w';
    const w = weapon ? o : o.kind === 'p' && o.lvl === 1 && run.weapons.find(w => Evo.recipes[w.id].perk === o.id);
    if (!w) return '';
    const rec = Evo.recipes[w.id], perk = D.PERKS[rec.perk], item = D.WEAPONS[w.id];
    const has = run.perkPicks[rec.perk] > 0;
    if (weapon && ((has && w.lvl > Evo.level) || (!has && Object.keys(run.perkPicks).length >= MAX_PERKS))) return '';
    const ready = w.lvl >= Evo.level && (!weapon || has);
    const need = [];
    if (!weapon) need.push(L(item.name));
    if (w.lvl < Evo.level) need.push(evoText('ур. ', 'Lv. ') + Evo.level);
    if (weapon && !has) need.push(L(perk.name));
    const msg = ready ? evoText('Эволюция', 'Evolve') : need.join(weapon ? ' + ' : ' ');
    return '<span class="evo-hint' + (ready ? ' ready' : '') + '"><img src="' + A.icon((weapon ? perk : item).icon) + '" alt="">' +
      '<span>' + esc(msg) + ' → <b>' + esc(L(rec.name)) + '</b>' + (ready ? '<br>' + esc(L(rec.effect)) : '') + '</span></span>';
  }
  function evoGuide() {
    let html = '<div class="evo-guide"><div>' + evoText('Эволюции', 'Evolutions') + '</div>';
    for (const w of run.weapons) {
      const rec = Evo.recipes[w.id], perk = D.PERKS[rec.perk], on = evolved(w);
      const full = !run.perkPicks[rec.perk] && Object.keys(run.perkPicks).length >= MAX_PERKS;
      const status = on ? evoText('Активно', 'Active') : full ? evoText('Нет мест', 'No slots') : '';
      html += '<div class="evo-row' + (on ? ' ready' : '') + '"><img src="' + A.icon(D.WEAPONS[w.id].icon) + '" alt="">' +
        '<div><b>' + esc(L(rec.name)) + '</b>' + (status ? ' · <strong>' + status + '</strong>' : '') + '<br>' +
        esc(L(D.WEAPONS[w.id].name)) + ' <em class="' + (w.lvl >= Evo.level ? 'met' : '') + '">' + Math.min(w.lvl, Evo.level) + '/' + Evo.level + '</em> + ' +
        '<em class="' + (run.perkPicks[rec.perk] ? 'met' : '') + '">' + esc(L(perk.name)) + '</em><br>' +
        esc(L(rec.effect)) + '</div></div>';
    }
    return html + '</div>';
  }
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
      (pips ? '<span class="upips">' + pips + '</span>' : '') + evoHint(o) + '</button>';
  }
  function loadoutHtml() {
    let h = '<div class="loadout">';
    for (const w of run.weapons) h += weaponIcon(w);
    for (const id in run.perkPicks) h += '<span><img src="' + A.icon(D.PERKS[id].icon) + '" alt=""><b>' + run.perkPicks[id] + '</b></span>';
    return h + '</div>';
  }
  function openLevelUp(kind, keep, restoring) {
    const choices = restoring && run.choice ? run.choice.options : buildChoices(3, kind === 'chest' ? 2 : 0);
    if (choices.every(o => o.kind === 'heal')) {
      // Once the loadout is complete there is no choice to make: keep the fight running.
      run.player.hp = Math.min(run.stats.maxHp, run.player.hp + 40); run.gold += 15;
      delete run.choice; closeModal(); paused = false; checkpointRun();
      return;
    }
    paused = true;
    if (!keep) { if (kind === 'level') S.play('level'); else S.play('chest'); window.Retention.buzz('good'); }
    run.choice = { kind, options: choices };
    checkpointRun();
    let h = '<div class="burst"></div><h3>' + tr(kind === 'chest' ? 'chest' : 'levelUp') + '</h3><div class="sub">' + tr('chooseOne') + '</div><div class="ucards">';
    choices.forEach((o, k) => { h += choiceHtml(o, k); });
    h += '</div>';
    if (choices[0].kind !== 'heal' && run.rerolls > 0) {
      h += '<div class="rerolls">';
      h += '<button class="btn dark" id="rerollbtn"><img src="' + A.icon('reroll') + '" alt="">' + tr('reroll') + ' (' + run.rerolls + ')</button>';
      h += '</div>';
    }
    h += loadoutHtml();
    openModal(h);
    card.querySelectorAll('.ucard').forEach((b) => b.addEventListener('click', () => {
      const o = choices[+b.dataset.k];
      const before = run.weapons.filter(evolved);
      S.play('click');
      if (o.kind === 'w') addWeapon(o.id);
      else if (o.kind === 'oc') { const w = run.weapons.find((x) => x.id === o.id); if (w) w.oc = true; flash(run.player.x, run.player.y, 260, 0.7); ring(run.player.x, run.player.y, 140, '#ffb02e', 0.6); }
      else if (o.kind === 'p') addPerk(o.id, D.RARITY[o.r].mul);
      else { run.player.hp = Math.min(run.stats.maxHp, run.player.hp + 40); run.gold += 15; }
      delete run.choice;
      closeModal(); paused = false; checkpointRun();
      const changed = run.weapons.find(w => !before.includes(w) && evolved(w));
      if (changed) {
        const recipe = Evo.recipes[changed.id];
        ring(run.player.x, run.player.y, 84, recipe.color, 0.5);
        toast(evoText('Эволюция · ', 'Evolution · ') + L(recipe.name));
      }
    }));
    const rb = $('rerollbtn');
    if (rb) rb.addEventListener('click', () => { run.rerolls--; S.play('click'); openLevelUp(kind, true); });
  }
  function openChest(x, y) {
    run.player.hp = Math.min(run.stats.maxHp, run.player.hp + (run.stats.forgeBonus?.chestHeal || 0));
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
    checkpointRun();
    openModal('<h3>' + tr('paused') + '</h3><div class="sub">' + esc(L(D.DEPTHS[run.di].name)) + ' · ' + fmtTime(run.t) + '</div>' + loadoutHtml() + resourceRow(run.cargo || E.bag(), true) +
      evoGuide() +
      '<div class="btns"><button class="btn gold" id="resumebtn">' + tr('resume') + '</button><button class="btn dark" id="quitbtn">' + tr('quit') + '</button></div>');
    $('resumebtn').onclick = () => { closeModal(); paused = false; };
    $('quitbtn').onclick = () => { closeModal(); endRun(false); };
  }

  function rewardLabel() {
    return Ads.noAds ? '' : '<span class="ad">' + tr('watch') + '</span>';
  }

  function playerDown() {
    if (run.over) return;
    clearCheckpoint();
    if (!run.revived) {
      paused = true;
      S.play('lose');
      openModal('<h3>' + tr('revive') + '</h3><div class="sub">' + esc(L(D.DEPTHS[run.di].name)) + '</div>' +
        '<div class="btns"><button class="btn green big" id="revbtn">' + tr('reviveBtn') + rewardLabel() + '</button><button class="btn dark" id="giveup">' + tr('giveUp') + '</button></div>');
      $('revbtn').onclick = async () => {
        const revive = $('revbtn');
        revive.disabled = true;
        const ok = await Ads.showRewarded(() => revive.isConnected);
        if (!revive.isConnected || !run || run.ended || run.revived) return;
        if (!ok) { toast(tr('noVideo')); revive.disabled = false; return; }
        run.revived = true;
        const p = run.player;
        p.hp = Math.ceil(run.stats.maxHp * 0.6); p.inv = 2.5;
        for (const e of run.enemies) { if (e.type !== 'boss' && Math.hypot(e.x - p.x, e.y - p.y) < 200) e.hp = 0; }
        flash(p.x, p.y, 300, 0.8);
        closeModal(); paused = false; checkpointRun();
      };
      $('giveup').onclick = () => { closeModal(); endRun(false); };
    } else {
      S.play('lose');
      endRun(false);
    }
  }

  function victoryBlast(boss) {
    run.boss = null;
    run.foes = run.foes.filter(f => !f.bossDepth);
    flash(boss.x, boss.y, 400, 1.2);
    for (let k = 0; k < 60; k++) { const a = Math.random() * 6.28, s = 80 + Math.random() * 300; part(boss.x, boss.y, Math.cos(a) * s, Math.sin(a) * s, 0.9, k % 2 ? '#e59bff' : '#ffe58a', 4, 0, true); }
    for (const e of run.enemies) e.hp = 0;
    for (let k = 0; k < 12; k++) drop(boss.x, boss.y, 'gold', 2 + run.di);
    S.play('win');
    run.over = true;
    setTimeout(() => endRun(true), 1800);
  }

  function forgeGoalHtml() {
    // Follow the same mining goal that sets ore spawns for the next run.
    const target = E.plan(save, save.depth, D.FORGE).target;
    const skill = D.FORGE.find(f => f.id === target);
    if (!skill) return '';
    const level = save.forge[target] || 0, cost = E.recipe(skill, level);
    const progress = Object.keys(cost).filter(id => cost[id]).map(id => {
      const gold = id === 'gold';
      const icon = gold ? '<img src="' + A.icon('gold') + '" alt="">' : resourceIcon(id);
      const name = gold ? (lang === 'ru' ? 'Золото' : 'Gold') : L(E.MATERIALS[id].name);
      const have = Math.min(cost[id], gold ? save.gold : save.resources[id]);
      return '<span aria-label="' + esc(name) + ' ' + have + '/' + cost[id] + '" style="--progress:' +
        Math.floor(have / cost[id] * 100) + '%">' + icon + have + '/' + cost[id] + '</span>';
    }).join('');
    return '<div class="forge-goal"><div><img src="' + A.icon(skill.icon) + '" alt="">' +
      tr('forge') + ' · ' + esc(L(skill.name)) + '&nbsp;' + (level + 1) + '</div>' +
      '<div class="sub">' + esc(L(skill.desc)) + '</div>' +
      (E.canBuy(save, skill) ? '<div class="goal-ready">' + (lang === 'ru' ? 'Можно улучшить в Кузне' : 'Ready to upgrade at the Forge') + '</div>'
        : '<div class="goal-cost">' + progress + '</div>') + '</div>';
  }

  function endRun(won) {
    if (!run || run.ended) return;
    run.ended = true; run.over = true; paused = true;
    delete save.activeRun;
    $('bossbar').classList.add('hidden');
    const bonus = won ? 40 * run.depth : 0;
    const gold = Math.floor(run.gold) + bonus;
    save.gold += gold; save.runs++;
    run.cargo = E.bag(run.cargo);
    for (const id in E.MATERIALS) save.resources[id] += run.cargo[id];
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
      loadoutHtml() + '<div class="cargo-result"><div class="sub">' + (lang === 'ru' ? 'Ресурсы в хранилище' : 'Resources banked') + '</div>' + resourceRow(run.cargo, true) + '</div>' +
      '<div class="goldline"><img src="' + A.icon('gold') + '" alt=""><b>+' + (doubled ? gold * 2 : gold) + '</b></div>' +
      (bonus ? '<div class="sub">' + tr('bonus') + ': +' + bonus + '</div>' : '') +
      (unlocked ? '<div class="sub" style="color:#8fe06a">' + tr('unlockDepth') + '</div>' : '') +
      forgeGoalHtml() +
      '<div class="btns">' + (!doubled && gold > 0 ? '<button class="btn green" id="dblbtn">' + tr('double') + rewardLabel() + '</button>' : '') +
      '<button class="btn gold" id="contbtn">' + tr('cont') + '</button></div>';
    const wire = () => {
      const db = $('dblbtn');
      if (db) db.onclick = async () => {
        db.disabled = true;
        const ok = await Ads.showRewarded(() => db.isConnected);
        if (!db.isConnected || !run || doubled) return;
        if (!ok) { toast(tr('noVideo')); db.disabled = false; return; }
        doubled = true; save.gold += gold; store();
        S.play('gold');
        openModal(html()); wire();
      };
      $('contbtn').onclick = () => {
        closeModal();
        goMenu();
      };
    };
    setTimeout(() => { openModal(html()); wire(); if (!won) S.play('lose', 1500); }, won ? 0 : 400);
  }

  // ---------- screens ----------
  function showScreen(id) {
    for (const s of ['menu', 'forge', 'dwarves']) $(s).classList.toggle('hidden', s !== id);
  }
  const stage = document.querySelector('#menu .spacer');
  let menuAnchor = cssH / 2;
  function placeGate() {
    const bounds = stage.getBoundingClientRect();
    if (bounds.height) menuAnchor = bounds.top + bounds.height / 2 + 16 * px;
  }
  new ResizeObserver(placeGate).observe(stage);
  $('menu').addEventListener('scroll', placeGate, { passive: true });
  function buildMenuScene() {
    const di = Math.min(save.depth, save.unlocked) - 1;
    const m = genMap(di + 1, 1234 + di * 77);
    // open a small cave around the dwarf for the title scene
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (Math.hypot(x - MW / 2, (y - MH / 2) * 1.3) < 4.4) { m.tiles[y * MW + x] = EMPTY; m.hp[y * MW + x] = 0; }
    menuScene = { di, tiles: m.tiles, hp: m.hp, dwarf: save.dwarf, player: { x: (MW / 2) * T, y: (MH / 2) * T + 8, fx: 1, fy: 0, moving: false, inv: 0, walkT: 0 }, enemies: [], pickups: [], shake: 0 };
  }
  function refreshMenu() {
    const d = Math.min(save.depth, save.unlocked);
    save.depth = d;
    const P = D.DEPTHS[d - 1];
    $('dnum').textContent = d;
    $('max-depth').textContent = ' / ' + D.DEPTHS.length;
    $('dname').style.color = P.accent;
    $('dname').textContent = L(P.name);
    const portrait = $('guardian-icon').getContext('2d');
    portrait.clearRect(0,0,48,48);
    portrait.drawImage(window.GD_BOSSES.sprite(d),0,0,48,48);
    $('guardian-name').textContent = window.GD_BOSSES.name(d,lang);
    $('guardian-name').parentNode.title = lang === 'ru' ? 'Страж глубины' : 'Depth guardian';
    const b = save.best[d];
    $('dbest').textContent = b ? (b.won ? '✓ ' : '') + tr('best') + ': ' + fmtTime(b.t) : '';
    $('dprev').disabled = d <= 1;
    $('dnext').disabled = d >= save.unlocked;
    const won = D.DEPTHS.filter(p => save.best[p.id]?.won).length;
    $('guardians').textContent = (lang === 'ru' ? 'Стражи ' : 'Guardians ') + won + '/' + D.DEPTHS.length;
    $('goldtotal').textContent = compactCount(save.gold);
    if ($('questbtn')) refreshExtras();
    document.querySelectorAll('.goldtotal2').forEach((el) => { el.textContent = save.gold; });
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = tr(el.dataset.t); });
    if (save.activeRun) $('playbtn').textContent = lang === 'ru' ? 'Продолжить забег' : 'Continue run';
    $('dwarficon').src = A.dwarfPortrait(dwarfById(save.dwarf), 56, heroN);
    placeGate();
  }
  // A field guide, independent of depth selection. Previewing a locked guardian
  // must never change the next run or the checkpoint being resumed.
  $('guardians').onclick = () => {
    const bosses = window.GD_BOSSES, ru = lang === 'ru';
    openModal('<h3>' + $('guardians').textContent + '</h3><div class="guardian-grid"></div>' +
      '<div id="guardian-facts" aria-live="polite"></div>' +
      '<button class="btn gold" id="closeset">' + tr('close') + '</button>');
    const grid = card.querySelector('.guardian-grid');
    const select = d => {
      for (const b of grid.children) b.setAttribute('aria-pressed', String(+b.value === d));
      const guard = bosses.get(d), profile = D.DEPTHS[d-1];
      const status = save.best[d]?.won ? (ru ? 'Победа' : 'Defeated') :
        d > save.unlocked ? (ru ? 'Пройдите глубину ' : 'Clear depth ') + (d - 1) :
        (ru ? 'Открыто' : 'Unlocked');
      const attack = move => '<div><b>' + bosses.label(move, lang) + '</b> · ' +
        bosses.label(move, lang, true) + '</div>';
      $('guardian-facts').innerHTML = '<strong>' + esc(bosses.name(d,lang)) + '</strong>' +
        '<p>' + tr('depth') + ' ' + d + ' · ' + esc(L(profile.name)) + '<br>' + status + '</p>' +
        guard.cycle.map(attack).join('') + '<div class="rage">' +
        (ru ? 'Ярость · ' : 'Rage · ') + bosses.label(guard.rage,lang,true) + '</div>';
    };
    for (const {id} of D.DEPTHS) {
      const b = document.createElement('button'), art = document.createElement('canvas');
      b.value = id;
      b.setAttribute('aria-label', id + ' · ' + bosses.name(id,lang));
      b.classList.toggle('cleared', !!save.best[id]?.won);
      art.width = art.height = 48;
      art.getContext('2d').drawImage(bosses.sprite(id),0,0);
      b.append(art);
      b.onclick = () => select(id);
      grid.append(b);
    }
    select(save.depth);
    $('closeset').onclick = closeModal;
  };
  function goMenu() {
    mode = 'menu'; run = null; paused = false;
    $('hud').classList.add('hidden'); $('joy').classList.add('hidden');
    showScreen('menu');
    buildMenuScene(); refreshMenu();
    setTimeout(() => { if (mode === 'menu' && modal.classList.contains('hidden')) window.Retention.daily(); }, 600);
  }
  function startRun() {
    S.unlock();
    mode = 'game';
    const resumed = restoreRun();
    if (!resumed) newRun(Math.min(save.depth, save.unlocked));
    showScreen(null);
    $('hud').classList.remove('hidden');
    $('bossbar').classList.toggle('hidden', !(resumed && run.boss && run.boss.hp > 0));
    for (const k in hudCache) delete hudCache[k];
    paused = false;
    if (resumed) {
      if (run.choice) openLevelUp(run.choice.kind, true, true);
      else openPause();
    } else if (!save.tut) {
      paused = true;
      openModal('<h3>Grimdelve</h3><div class="sub" style="font-size:1.05rem;color:var(--text)">' + tr('howto') + '</div><div class="btns"><button class="btn gold" id="tutok">' + tr('tutorialOk') + '</button></div>');
      $('tutok').onclick = () => { save.tut = true; store(); closeModal(); paused = false; };
    }
  }

  function resourceIcon(id) {
    const m = E.MATERIALS[id];
    return '<svg class="resource-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="' + m.shape + '" fill="' + m.color + '" stroke="#0d0705" stroke-width="2"/></svg>';
  }
  function resourceRow(stock, names) {
    return '<div class="resources">' + Object.keys(E.MATERIALS).map(id => '<span class="resource-chip">' + resourceIcon(id) + (names ? '<span>' + esc(L(E.MATERIALS[id].name)) + '</span>' : '') + '<b>' + (stock[id] || 0) + '</b></span>').join('') + '</div>';
  }
  function drawOre(c, id, x, y, size) {
    c.save(); c.translate(x - size / 2, y - size / 2); c.scale(size / 24, size / 24);
    c.fillStyle = id === 'gold' ? '#fee761' : E.MATERIALS[id].color;
    c.strokeStyle = '#0d0705'; c.lineWidth = 3;
    const path = new Path2D(id === 'gold' ? 'M5 3h14l4 9-4 9H5l-4-9z' : E.MATERIALS[id].shape);
    c.fill(path); c.stroke(path); c.restore();
  }
  function renderForge() {
    const list = $('forgelist'); list.innerHTML = '';
    $('forge-resources').innerHTML = resourceRow(save.resources, true);
    $('forge-help').textContent = lang === 'ru' ? 'Железо — слитки, кристалл — ромб, жар-камень — звезда. Выберите цель: в шахте станет больше недостающей руды. Глубже — богаче жилы. Добыча сохраняется при завершении забега, даже при поражении.' : 'Iron: bars. Crystal: diamond. Ember: star. Set a goal to find more of its missing ore. Deeper mines give richer ore. Mined resources are kept when a run ends, even on defeat.';
    const target = E.plan(save, save.depth, D.FORGE).target;
    for (const f of D.FORGE) {
      const lvl = save.forge[f.id] || 0, cost = E.recipe(f, lvl), maxed = lvl >= f.max;
      const row = document.createElement('div'); row.className = 'row forge-row' + (target === f.id ? ' targeted' : ''); row.dataset.skill = f.id;
      let pips = ''; for (let k = 0; k < f.max; k++) pips += '<i class="' + (k < lvl ? 'on' : '') + '"></i>';
      const costs = '<span class="resource-chip' + (save.gold < cost.gold ? ' missing' : '') + '"><img src="' + A.icon('gold') + '" alt="">' + (lang === 'ru' ? 'Золото ' : 'Gold ') + save.gold + '/' + cost.gold + '</span>' + Object.keys(E.MATERIALS).filter(id=>cost[id]).map(id=>'<span class="resource-chip' + (save.resources[id] < cost[id] ? ' missing' : '') + '">' + resourceIcon(id) + '<span>' + esc(L(E.MATERIALS[id].name)) + '</span>' + save.resources[id] + '/' + cost[id] + '</span>').join('');
      row.innerHTML = '<img class="ic" src="' + A.icon(f.icon) + '" alt=""><div class="info"><div class="name">' + esc(L(f.name)) + ' ' + lvl + '/' + f.max + '</div><div class="sub">' + esc(L(f.desc)) + '</div><div class="pips">' + pips + '</div></div>' +
        '<div class="forge-perk">' + esc(L(E.PERKS[f.id])) + '</div>' + (!maxed ? '<div class="resources forge-cost">' + costs + '</div>' : '') +
        '<div class="forge-actions"><button class="btn gold upgrade"' + (!E.canBuy(save,f) ? ' disabled' : '') + '>' + (maxed ? tr('max') : lang === 'ru' ? 'Улучшить' : 'Upgrade') + '</button>' + (!maxed ? '<button class="btn dark target">' + (target === f.id ? (lang === 'ru' ? 'Цель выбрана' : 'Goal selected') : (lang === 'ru' ? 'Цель добычи' : 'Mining goal')) + '</button>' : '') + '</div>';
      row.querySelector('.upgrade').onclick = () => { if (!E.buy(save,f)) return; store(); S.play('gold'); renderForge(); refreshMenu(); };
      const aim = row.querySelector('.target'); if (aim) aim.onclick = () => { save.forgeTarget = f.id; store(); renderForge(); };
      list.appendChild(row);
    }
  }
  function renderDwarves() {
    const list = $('dwarflist'); list.innerHTML = '';
    for (const d of D.DWARVES) {
      const own = !!save.owned[d.id], sel = save.dwarf === d.id;
      const row = document.createElement('div'); row.className = 'row' + (sel ? ' sel' : '');
      const W = D.WEAPONS[d.weapon];
      row.innerHTML = '<img class="portrait" src="' + A.dwarfPortrait(d, 144, heroN) + '" alt=""><div class="info"><div class="name">' + esc(L(d.name)) + '</div><div class="sub">' + esc(L(d.role)) + '</div><div class="sub">' + esc(L(d.desc)) + '</div></div>' +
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
      : Ads.canBuy() && Ads.price
        ? '<div class="sub">' + tr('purchaseBenefits') + '</div><button class="btn gold" id="buyads">' + tr('removeAds') + ' · ' + esc(Ads.price) + '</button>'
        : '';
    openModal('<h3>' + tr('settings') + '</h3>' +
      '<div class="setrow"><span>' + tr('sound') + '</span><button class="btn dark" id="sndbtn">' + tr(save.sound ? 'on' : 'off') + '</button></div>' +
      '<div class="setrow"><span>' + (lang === 'ru' ? 'Музыка' : 'Music') + '</span><button class="btn dark" id="musbtn">' + tr(window.Retention.music ? 'on' : 'off') + '</button></div>' +
      '<div class="setrow"><span>' + (lang === 'ru' ? 'Вибрация' : 'Vibration') + '</span><button class="btn dark" id="vibbtn">' + tr(window.Retention.vibro ? 'on' : 'off') + '</button></div>' +
      '<div class="setrow"><span>' + (lang === 'ru' ? '32 цвета' : '32 colours') + '</span><button class="btn dark" id="palbtn">' + tr(save.palette ? 'on' : 'off') + '</button></div>' +
      '<div class="setrow"><span>' + (lang === 'ru' ? 'Кинескоп' : 'CRT lines') + '</span><button class="btn dark" id="crtbtn">' + tr(save.crt === true ? 'on' : 'off') + '</button></div>' +
      '<div class="setrow"><span>' + tr('language') + '</span><button class="btn dark" id="langbtn">' + (lang === 'ru' ? 'Русский' : 'English') + '</button></div>' +
      '<div class="btns">' + adsLine +
      (Ads.canBuy() ? '<button class="btn dark" id="restorebtn">' + tr('restore') + '</button>' : '') +
      (Ads.hasPrivacySettings() ? '<button class="btn dark" id="adprivbtn">' + tr('adsPrivacy') + '</button>' : '') +
      '<button class="linkbtn" id="privbtn">' + tr('privacy') + '</button>' +
      '<button class="btn gold" id="closeset">' + tr('close') + '</button></div>');
    $('sndbtn').onclick = () => { save.sound = !save.sound; S.enabled = save.sound; store(); openSettings(); };
    $('musbtn').onclick = () => { window.Retention.setMusic(!window.Retention.music); openSettings(); };
    $('vibbtn').onclick = () => { window.Retention.setVibro(!window.Retention.vibro); openSettings(); };
    $('palbtn').onclick = () => { save.palette = !save.palette; store(); openSettings(); };
    $('crtbtn').onclick = () => { save.crt = !save.crt; store(); document.body.classList.toggle('crt', save.crt === true); openSettings(); };
    $('langbtn').onclick = () => { lang = lang === 'ru' ? 'en' : 'ru'; save.lang = lang; store(); refreshMenu(); openSettings(); };
    const ba = $('buyads');
    if (ba) ba.onclick = async () => {
      if (ba.disabled || Ads.noAds || !Ads.canBuy() || !Ads.price) return;
      ba.disabled = true;
      try {
        if (await Ads.buyRemoveAds() !== 'ok') toast(tr('purchaseFailed'));
      } catch (e) { toast(tr('purchaseFailed')); }
      finally { ba.disabled = false; }
    };
    const rs = $('restorebtn'); if (rs) rs.onclick = () => Ads.restore();
    const ap = $('adprivbtn'); if (ap) ap.onclick = () => Ads.privacySettings();
    $('privbtn').onclick = () => window.open(PRIVACY_URL, '_blank');
    $('closeset').onclick = closeModal;
  }
  Ads.onChange(() => {
    if (modal.classList.contains('hidden')) return;
    if (mode === 'menu' && $('langbtn')) openSettings();
    if (Ads.noAds) card.querySelectorAll('#revbtn .ad, #dblbtn .ad').forEach(el => el.remove());
  });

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
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'game') { checkpointRun(); openPause(); }
  });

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
    if (mode === 'game' && run && !paused && !window.__freeze) { // __freeze: store screenshots only
      const steps = dt > 1 / 45 ? 2 : 1;
      for (let k = 0; k < steps; k++) update(dt / steps);
    }
    if (mode === 'game' && run) updateHud();
    render();
    if (G.post) gfxPost(G.post); else if (save.palette) paletteSnap(); // 32-colour mode, off by default: it made the mine dark and muddy
    requestAnimationFrame(frame);
  }

  // ---------- daily quests and the free chest ----------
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
    if (left <= 0) { cb.disabled = false; cb.innerHTML = '<img src="' + A.icon('gold') + '" alt=""><span>' + qt('chestFree') + '</span>'; }
    else {
      const m = Math.ceil(left / 60000);
      cb.disabled = true; cb.innerHTML = '<span>' + qt('chestIn', { t: m >= 60 ? Math.floor(m / 60) + (lang === 'ru' ? ' ч ' : 'h ') + (m % 60) + (lang === 'ru' ? ' мин' : 'm') : m + (lang === 'ru' ? ' мин' : 'm') }) + '</span>';
    }
  }
  $('questbtn').onclick = () => { S.play('click'); openQuests(); };
  $('chestbtn').onclick = () => {
    if (chestLeft() > 0) return;
    S.play('click');
    const g = 40 + 25 * save.unlocked;
    save.gold += g; save.vchest = Date.now(); store();
    S.play('chest'); window.Retention.buzz('big'); toast(qt('chestGot', { n: g }));
    refreshMenu();
  };
  setInterval(() => { if (mode === 'menu') refreshExtras(); }, 30000);
  // ---------- daily reward, Android Back, Play rating ----------
  window.Retention.init({
    music: { bpm: 72, root: 45, scale: 'minor', chords: [0, 0, 5, 6], pad: 'triangle', lead: 'sine', leadVol: 0.05, density: 0.35, bass: 0.11, bright: 1500 },
    // Deliver outstanding consumables from the old shop without offering new packs.
    store: Ads.onCoins && { canBuy: () => false, onCoins: Ads.onCoins },
    key: 'grim', lang, rewards: [30, 40, 50, 70, 90, 120, 250], reviewAt: 6,
    coinHtml: '<img class="rt-coin" src="' + A.icon('gold') + '" alt="">',
    theme: { card: '#2a1d14', text: '#f3e6cf', sub: '#bda88a', accent: '#ffcf4a', accentText: '#4a2a00', good: '#4f9e3a', tile: 'rgba(255,220,160,.08)', back: 'rgba(0,0,0,.7)' },
    ready: () => save.runs > 0,
    grant: (n) => { save.gold += n; store(); refreshMenu(); S.play('gold'); },
    toast,
    onBack: () => {
      if (document.querySelector('.ad-stub')) { document.querySelector('.ad-stub-close').click(); return true; }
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
  window.GD = { get run() { return run; }, get save() { return save; }, get mode() { return mode; }, get paused() { return paused; }, startRun, goMenu, update, input, store, xpNeed, enterLayer: (n) => enterLayer(n), spawn: (t, x, y) => spawnEnemy(t, x, y), event: (id) => startEvent(id), addWeapon: (id) => addWeapon(id), setGfx, GFX, setHero };
})();
