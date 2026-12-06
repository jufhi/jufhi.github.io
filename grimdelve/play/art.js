/* Grimdelve: all art is drawn in code. Sprites are drawn once into small canvases and reused. */
(function (root) {
  'use strict';

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }

  // Retro look: hard alpha edges, colours snapped to a coarse ramp, optional 1px outline around the silhouette.
  function pixelate(c, outline, pad) {
    const w = c.width, h = c.height;
    if (!w || !h) return c;
    const g = c.getContext('2d');
    const im = g.getImageData(0, 0, w, h), d = im.data;
    const q = (x) => Math.min(255, Math.round(x / 17) * 17);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 120) { d[i + 3] = 0; continue; }
      d[i] = q(d[i]); d[i + 1] = q(d[i + 1]); d[i + 2] = q(d[i + 2]); d[i + 3] = 255;
    }
    if (outline) {
      const n = parseInt(outline.slice(1), 16), or = (n >> 16) & 255, og = (n >> 8) & 255, ob = n & 255;
      const src = new Uint8ClampedArray(d);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (src[i + 3]) continue;
        if ((x > 0 && src[i - 1]) || (x < w - 1 && src[i + 7]) || (y > 0 && src[i - w * 4 + 3]) || (y < h - 1 && src[i + w * 4 + 3])) {
          d[i] = or; d[i + 1] = og; d[i + 2] = ob; d[i + 3] = 255;
        }
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // Makes a canvas of w x h world units at the given pixel scale, origin at (ox, oy).
  function sprite(w, h, scale, ox, oy, draw) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * scale));
    c.height = Math.max(1, Math.ceil(h * scale));
    const g = c.getContext('2d');
    g.scale(scale, scale);
    g.translate(ox, oy);
    g.lineJoin = 'round'; g.lineCap = 'round';
    draw(g);
    c.ox = ox; c.oy = oy; c.w = w; c.h = h;
    return c;
  }

  function blob(g, x, y, r, rnd, n) {
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * (0.75 + rnd() * 0.4);
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
  }

  // ---------- tiles (32 x 32 world units) ----------
  function rockBase(g, col, rnd, T) {
    g.fillStyle = col; g.fillRect(0, 0, T, T);
    for (let i = 0; i < 7; i++) {
      g.fillStyle = shade(col, rnd() < 0.5 ? -0.14 : 0.08);
      const r = 3 + rnd() * 5; // kept inside the tile so neighbours join without seams
      blob(g, r * 1.2 + rnd() * (T - r * 2.4), r * 1.2 + rnd() * (T - r * 2.4), r, rnd, 7); g.fill();
    }
    for (let i = 0; i < 4; i++) { // embedded stones with a lit upper edge
      const r = 2 + rnd() * 3, x = r + 1.5 + rnd() * (T - r * 2 - 3), y = r + 1.5 + rnd() * (T - r * 2 - 3);
      g.fillStyle = shade(col, -0.3); blob(g, x + 0.6, y + 0.9, r, rnd, 7); g.fill();
      g.fillStyle = shade(col, 0.08); blob(g, x, y, r, rnd, 7); g.fill();
      g.fillStyle = shade(col, 0.3); g.beginPath(); g.ellipse(x - r * 0.2, y - r * 0.45, r * 0.55, r * 0.22, 0, 0, 7); g.fill();
    }
    for (let i = 0; i < 10; i++) {
      g.fillStyle = shade(col, rnd() < 0.5 ? -0.3 : 0.22);
      g.fillRect(rnd() * T, rnd() * T, 1.5, 1.5);
    }
  }

  function drawTile(g, type, P, v, T) {
    const rnd = rng(type * 977 + v * 131 + 7);
    if (type === 0 || type === 7) {
      g.fillStyle = P.floor; g.fillRect(0, 0, T, T);
      // soft mottling
      for (let i = 0; i < 4; i++) {
        g.fillStyle = shade(P.floor, rnd() < 0.5 ? -0.05 : 0.03);
        blob(g, 9 + rnd() * 14, 9 + rnd() * 14, 4 + rnd() * 4, rnd, 8); g.fill();
      }
      // pebbles with a lit top
      for (let i = 0; i < 5; i++) {
        const x = rnd() * T, y = rnd() * T, r = 0.8 + rnd() * 1.8;
        g.fillStyle = shade(P.floor, -0.35); g.beginPath(); g.ellipse(x + 0.4, y + 0.6, r, r * 0.75, 0, 0, 7); g.fill();
        g.fillStyle = shade(P.floor, 0.22); g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0, 0, 7); g.fill();
      }
      if (type === 0 && v === 1) { // glowing cave mushrooms
        for (const [x, y, r] of [[9, 22, 3], [13, 24, 2.2], [6, 25, 1.8]]) {
          g.fillStyle = '#e9dcc3'; g.fillRect(x - 0.6, y, 1.2, 3);
          g.fillStyle = P.accent; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.fill();
          g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x - r * 0.4, y - r * 0.6, 1, 1);
        }
      } else if (type === 0 && v === 2) { // old bones
        g.strokeStyle = '#d8ccb4'; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(18, 9); g.lineTo(26, 14); g.stroke();
        g.fillStyle = '#d8ccb4'; for (const [x, y] of [[17.4, 8], [18.6, 10], [26.4, 13], [25.4, 15]]) { g.beginPath(); g.arc(x, y, 1.2, 0, 7); g.fill(); }
      } else if (type === 0 && v === 3) { // cracks in the floor
        g.strokeStyle = shade(P.floor, -0.45); g.lineWidth = 0.9;
        g.beginPath(); g.moveTo(4, 6); g.lineTo(10, 10); g.lineTo(9, 15); g.moveTo(10, 10); g.lineTo(16, 9); g.stroke();
      }
      if (type === 7) { // old chest sitting in a pocket
        g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(16, 26, 12, 4, 0, 0, 7); g.fill();
        g.fillStyle = '#7a4a24'; g.fillRect(5, 12, 22, 14);
        g.fillStyle = '#9a6233'; g.beginPath(); g.moveTo(5, 13); g.quadraticCurveTo(16, 2, 27, 13); g.closePath(); g.fill();
        g.fillStyle = '#d8a83c'; g.fillRect(5, 13, 22, 2.5); g.fillRect(14, 11, 4, 8);
        g.fillStyle = '#3a2210'; g.fillRect(15.2, 15, 1.6, 2.5);
      }
      return;
    }
    if (type === 6) { // bedrock
      g.fillStyle = '#0e0c0d'; g.fillRect(0, 0, T, T);
      g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 2;
      for (let i = -T; i < T; i += 8) { g.beginPath(); g.moveTo(i, T); g.lineTo(i + T, 0); g.stroke(); }
      return;
    }
    const col = type === 1 ? P.dirt : type === 3 ? P.hard : P.stone;
    rockBase(g, col, rnd, T);
    if (type === 3) { // hard rock: cracks pattern
      g.strokeStyle = shade(col, -0.45); g.lineWidth = 1.4;
      for (let i = 0; i < 3; i++) {
        g.beginPath(); let x = rnd() * T, y = rnd() * T; g.moveTo(x, y);
        for (let k = 0; k < 3; k++) { x += (rnd() - 0.5) * 16; y += (rnd() - 0.5) * 16; g.lineTo(x, y); }
        g.stroke();
      }
    }
    if (type === 4) { // gold vein
      for (let i = 0; i < 4; i++) {
        const x = 5 + rnd() * 22, y = 5 + rnd() * 22, r = 2.5 + rnd() * 2.5;
        g.fillStyle = '#7a5410'; blob(g, x + 0.8, y + 1, r, rnd, 6); g.fill();
        g.fillStyle = '#f2c230'; blob(g, x, y, r, rnd, 6); g.fill();
        g.fillStyle = '#fff3b0'; g.fillRect(x - r * 0.4, y - r * 0.5, 1.6, 1.6);
      }
    }
    if (type === 8) { // ember crystal: the layer objective
      g.fillStyle = 'rgba(255,90,30,.25)'; g.beginPath(); g.arc(16, 18, 13, 0, 7); g.fill();
      for (const [x, y, h, a] of [[11, 24, 13, -0.35], [17, 25, 17, 0.05], [23, 24, 11, 0.45]]) {
        g.save(); g.translate(x, y); g.rotate(a);
        g.fillStyle = '#9a2a10';
        g.beginPath(); g.moveTo(-4, 2); g.lineTo(-3.4, -h * 0.7); g.lineTo(0, -h); g.lineTo(3.4, -h * 0.7); g.lineTo(4, 2); g.closePath(); g.fill();
        g.fillStyle = '#ff7a2a';
        g.beginPath(); g.moveTo(-0.5, 2); g.lineTo(0, -h); g.lineTo(3.4, -h * 0.7); g.lineTo(4, 2); g.closePath(); g.fill();
        g.fillStyle = '#ffe08a'; g.fillRect(0.6, -h * 0.8, 1.1, h * 0.55);
        g.restore();
      }
    }
    if (type === 5) { // crystal vein
      for (let i = 0; i < 3; i++) {
        const x = 7 + rnd() * 18, y = 10 + rnd() * 16, h = 8 + rnd() * 8, a = (rnd() - 0.5) * 0.9;
        g.save(); g.translate(x, y); g.rotate(a);
        g.fillStyle = shade(P.accent, -0.35);
        g.beginPath(); g.moveTo(-3.5, 2); g.lineTo(-3, -h * 0.7); g.lineTo(0, -h); g.lineTo(3, -h * 0.7); g.lineTo(3.5, 2); g.closePath(); g.fill();
        g.fillStyle = P.accent;
        g.beginPath(); g.moveTo(-0.5, 2); g.lineTo(0, -h); g.lineTo(3, -h * 0.7); g.lineTo(3.5, 2); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(0.6, -h * 0.75, 1, h * 0.5);
        g.restore();
      }
    }
  }

  // Tiles are drawn pixel by pixel on a small grid (20x20 at the default art scale).
  function rgbOf(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function tint(c, f) { return f < 0 ? c.map((x) => x * (1 + f)) : c.map((x) => x + (255 - x) * f); }
  function pixelTile(type, P, v, N) {
    const c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
    const rnd = rng(type * 977 + v * 131 + 7);
    const k = N / 20; // design grid is 20px
    const put = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= N || y >= N) return; const i = (y * N + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; };
    const get = (x, y) => { const i = (y * N + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    const fill = (col) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) put(x, y, col); };
    const blob = (cx, cy, r, base, hi, lo) => { // a lumpy stone: lit top-left rim, dark bottom-right rim
      for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        const dd = Math.hypot(x - cx, (y - cy) * 1.15);
        if (dd > r || x < 0 || y < 0 || x >= N || y >= N) continue;
        const edge = dd > r - 1.2, nx = (x - cx) / r, ny = (y - cy) / r;
        put(x, y, edge ? (nx + ny < -0.2 ? hi : nx + ny > 0.3 ? lo : base) : (nx + ny < -0.7 ? hi : base));
      }
    };
    if (type === 0 || type === 7) {
      const F = rgbOf(P.floor);
      fill(F);
      for (let i = 0; i < N * N * 0.14; i++) put(rnd() * N, rnd() * N, tint(F, rnd() < 0.5 ? -0.12 : 0.06));
      for (let i = 0; i < 3; i++) { // pebbles
        const x = 1 + rnd() * (N - 3), y = 1 + rnd() * (N - 3);
        put(x, y, tint(F, 0.28)); put(x + 1, y, tint(F, 0.18)); put(x, y + 1, tint(F, -0.35)); put(x + 1, y + 1, tint(F, -0.35));
      }
      if (type === 0 && v === 1) { // glowing cave mushrooms
        const A = rgbOf(P.accent), stem = [233, 220, 195];
        for (const [x, y, w] of [[5, 13, 2], [9, 15, 1]]) {
          const X = x * k, Y = y * k;
          for (let s = 1; s <= 2; s++) put(X, Y + s, stem);
          for (let dx = -w; dx <= w; dx++) put(X + dx, Y, A);
          for (let dx = -w + 1; dx <= w - 1; dx++) put(X + dx, Y - 1, tint(A, 0.3));
          if (w === 1) put(X, Y - 1, tint(A, 0.3));
        }
      } else if (type === 0 && v === 2) { // old bone
        const B = [216, 204, 180];
        for (let s = 0; s < 6; s++) put((11 + s) * k, (5 + s * 0.6) * k, B);
        put(10 * k, 4 * k, B); put(10 * k, 6 * k, B); put(17 * k, 8 * k, B); put(17 * k, 10 * k, B);
      } else if (type === 0 && v === 3) { // crack
        const C = tint(F, -0.45); let x = 3 * k, y = 4 * k;
        for (let s = 0; s < 8; s++) { put(x, y, C); x += 1; y += rnd() < 0.5 ? 1 : 0; }
      }
      if (type === 7) { // chest in a pocket
        const o = (x, y, w, h, col) => { for (let yy = 0; yy < h * k; yy++) for (let xx = 0; xx < w * k; xx++) put(x * k + xx, y * k + yy, col); };
        o(3, 16, 14, 2, tint(F, -0.4));
        o(3, 8, 14, 9, [122, 74, 36]); o(4, 6, 12, 3, [154, 98, 51]); o(3, 9, 14, 1, [216, 168, 60]); o(9, 8, 2, 4, [216, 168, 60]);
        o(4, 6, 12, 1, [190, 128, 70]); o(9.5, 10, 1, 1, [58, 34, 16]);
        o(3, 8, 1, 9, [70, 40, 20]); o(16, 8, 1, 9, [70, 40, 20]);
      }
    } else if (type === 6) { // bedrock
      fill([16, 14, 15]);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ((x + y) % 6 === 0) put(x, y, [30, 27, 29]);
    } else {
      const col = rgbOf(type === 1 ? P.dirt : type === 3 ? P.hard : P.stone);
      const dark = tint(col, -0.22);
      fill(dark);
      const n = type === 1 ? 5 : 4;
      for (let i = 0; i < n; i++) { // stones packed in, kept inside so tiles join without seams
        const r = (type === 1 ? 2.6 : 3.4 + rnd() * 1.6) * k;
        const cx = r + 0.5 + rnd() * (N - 2 * r - 1), cy = r + 0.5 + rnd() * (N - 2 * r - 1);
        const b = tint(col, (rnd() - 0.5) * 0.12);
        blob(cx, cy, r, b, tint(b, 0.22), tint(b, -0.35));
      }
      for (let i = 0; i < N * 1.2; i++) { const x = Math.floor(rnd() * N), y = Math.floor(rnd() * N); put(x, y, tint(get(x, y), rnd() < 0.5 ? -0.15 : 0.12)); }
      if (type === 3) { // hard rock cracks
        const C = tint(col, -0.55);
        for (let j = 0; j < 2; j++) { let x = rnd() * N, y = rnd() * N; for (let s = 0; s < 9; s++) { put(x, y, C); x += rnd() < 0.5 ? 1 : 0; y += rnd() < 0.6 ? 1 : -1; } }
      }
      if (type === 4) { // gold nuggets
        for (let i = 0; i < 4; i++) {
          const x = 2 + rnd() * (N - 5), y = 2 + rnd() * (N - 5);
          put(x, y, [242, 194, 48]); put(x + 1, y, [242, 194, 48]); put(x, y + 1, [200, 140, 20]); put(x + 1, y + 1, [150, 100, 16]); put(x - 1, y + 1, [200, 140, 20]);
          put(x, y - 1, [255, 243, 176]);
        }
      }
      if (type === 5 || type === 8) { // crystals (accent) or ember crystals (orange)
        const lit = type === 8 ? [255, 122, 42] : rgbOf(P.accent), dk = tint(lit, -0.45), hi = type === 8 ? [255, 224, 138] : tint(lit, 0.6);
        const spots = type === 8 ? [[6, 16, 7], [10, 17, 10], [14, 16, 6]] : [[5 + rnd() * 3, 15, 5 + rnd() * 3], [11 + rnd() * 3, 16, 6 + rnd() * 4]];
        if (type === 8) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dd = Math.hypot(x - 10 * k, y - 12 * k); if (dd < 8 * k && (x + y) % 2 === 0) put(x, y, tint(get(x, y), 0.18)); }
        for (const [sx, sy, h] of spots) {
          const X = Math.round(sx * k), Y = Math.round(sy * k), H = Math.round(h * k);
          for (let y = 0; y < H; y++) {
            const w = y > H - 2 ? 0 : 1;
            for (let dx = -w - (y < H * 0.6 ? 1 : 0); dx <= w; dx++) put(X + dx, Y - y, dx < 0 ? dk : lit);
          }
          put(X, Y - H, hi); put(X, Y - H + 2, hi); put(X + 1, Y - H + 3, hi);
        }
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  function makeTiles(P, scale, T) {
    const out = {}, N = Math.round(T * scale);
    for (let type = 0; type <= 8; type++) {
      out[type] = [];
      for (let v = 0; v < 8; v++) out[type].push(pixelTile(type, P, v, N));
    }
    return out;
  }

  // A spinning thing: 16 pre-drawn turns, each pixelated on its own, so it never smears when rotated.
  function rotSet(w, h, scale, draw) {
    const S = Math.ceil(Math.hypot(w, h)) + 2, out = [];
    for (let i = 0; i < 16; i++) {
      out.push(pixelate(sprite(S, S, scale, S / 2, S / 2, (g) => { g.rotate((i / 16) * Math.PI * 2); draw(g); }), '#140a05'));
    }
    return out;
  }

  // ---------- hand-placed pixel enemies, all facing right ----------
  const ENEMY_PX = {
    mite: { pal: { o: '#140818', S: '#5a3a78', s: '#9a72c0', H: '#3a2450', h: '#c8a0e8', E: '#ff4a4a', M: '#e8d8b0', L: '#7a5a98' },
      f: [[
        '...L...L..L...L.....',
        '....L..L..L..L......',
        '.....oooooooo.......',
        'L..ooSShSSSSSoo.....',
        '.LoSSsssSSSSSSSoooo.',
        '..oSSSsSSSSSSSoHHHHo',
        '..oSSSSSSSSSSSoHEHEoM',
        '.LoSSSSSSSSSSSoHHHHo',
        'L..oSSSSSSSSSoo.oooo',
        '....ooooooooo.......',
        '....L..L..L..L......',
        '...L...L..L...L.....',
      ], [
        '....L..L...L..L.....',
        '....L..L..L..L......',
        '.....oooooooo.......',
        '.L.ooSShSSSSSoo.....',
        'L.oSSsssSSSSSSSoooo.',
        '..oSSSsSSSSSSSoHHHHo',
        '..oSSSSSSSSSSSoHEHEo.M',
        'L.oSSSSSSSSSSSoHHHHo',
        '.L.oSSSSSSSSSoo.oooo',
        '....ooooooooo.......',
        '....L..L..L..L......',
        '....L..L...L..L.....',
      ]] },
    bat: { pal: { o: '#100608', B: '#6a4a52', b: '#9a7a80', W: '#3e2a32', w: '#5e4450', E: '#ffd24a', T: '#f0e6d8' },
      f: [[
        '.......o.....o.......',
        '......oBo...oBo......',
        '.oo...oBBoooBBo...oo.',
        'oWWoo.oBEBBBEBo.ooWWo',
        'oWWWWooBBTBTBBooWWWWo',
        'oWwWWWWoBBBBBoWWWWwWo',
        '.oWwoWWWobbboWWWowWo.',
        '..oo.oWo.ooo.oWo.oo..',
        '......o.......o......',
      ], [
        'o..o...o.....o...o..o',
        'oWoWo.oBo...oBo.oWoWo',
        'oWWWWooBBoooBBooWWWWo',
        '.oWwWWoBEBBBEBoWWwWo.',
        '..oWwWoBBTBTBBoWwWo..',
        '...oWWWoBBBBBoWWWo...',
        '....oooobbbbboooo....',
        '........ooooo........',
      ]] },
    spit: { pal: { o: '#0c1a08', G: '#4f8a3a', g: '#8bc34a', D: '#2f5a2a', Y: '#d8ff6a', K: '#1a2e14' },
      f: [[
        '...........oo.oo...',
        '..........oYYoYYo..',
        '..........oYYoYYo..',
        '...........oGooGo..',
        '....ooooooooGooGoo.',
        '...oGGgGGGGGGGGGGGo',
        '..oGgGGGGgGGGGGGGKo',
        '..oGGGGGGGGGGGGGGGo',
        '.oDGGgGGGGGgGGGGGo.',
        '.oDDDDDDDDDDDDDDDo.',
        '..ooooooooooooooo..',
      ], [
        '...........oo.oo...',
        '..........oYYoYYo..',
        '..........oYYoYYo..',
        '...........oGooGo..',
        '...ooooooooGooGoo..',
        '..oGGgGGGGGGGGGGGo.',
        '.oGgGGGGgGGGGGGGKKo',
        '.oGGGGGGGGGGGGGGKKo',
        '.oDGGgGGGGGgGGGGGGo',
        '.oDDDDDDDDDDDDDDDo.',
        '..ooooooooooooooo..',
      ]] },
    puff: { pal: { o: '#1e0806', R: '#b8402e', r: '#ec7a5a', Q: '#ffd24a', E: '#fff4a0', d: '#3a0e08' },
      f: [[
        '......o..o......',
        '...o.oRooRo.o...',
        '..oRoRRRRRRoRo..',
        '...oRRrrRRRRRo..',
        '.ooRRrrRRRQRRRoo',
        'oRRRRRRRRRRRRRRo',
        '.oRRREERRRREERo.',
        '.oRRRREoRRoERRo.',
        'oRRRRRRddRRRRRRo',
        '.oRRRRddddRRRRo.',
        '..oRQRRRRRRQRo..',
        '...oRRRRRRRRo...',
        '..o.oooooooo.o..',
      ], [
        '.....o....o.....',
        '..o..oRooRo..o..',
        '.oRooRRRRRRooRo.',
        '..oRRRrrRRRRRo..',
        '.ooRRrrRRRQRRRoo',
        'oRRRRRRRRRRRRRRo',
        'oRRRREERRRREERRo',
        '.oRRRREoRRoERRo.',
        'oRRRRRRRRRRRRRRo',
        '.oRRRRRddRRRRRo.',
        '.ooRQRRRRRRQRoo.',
        'o..oRRRRRRRRo..o',
        '....oooooooo....',
      ]] },
    golem: { pal: { o: '#100e0c', R: '#6a6560', r: '#9a948c', M: '#5d7a3a', D: '#45423e', F: '#ff8a3d', E: '#ffd25a', K: '#2e2c2a' },
      f: [[
        '.......oooooooo.......',
        '.....ooRrrRRRRRoo.....',
        '....oRrrRRRRRMMRRo....',
        '....oRRRRRRRRRMRRo....',
        '....oRRDEEDRDEEDRo....',
        '....oRRRRRRRRRRRRo....',
        '..oooRRRRFFFFRRRRooo..',
        '.oRrRoRRRRRRRRRRoRrRo.',
        'oRrRRRoRRRFRRRRoRRRRRo',
        'oRRRRRRoRRFFRRRoRRRDRo',
        'oRRRDRRoRRRFRRRoRRDDRo',
        'oRRDDRo.oRRRRRo.oRRRRo',
        '.oRRRo..oRRRRRo..oRRo.',
        '.oKKKo..oRRDRRo..oKKo.',
        '..ooo..oRRRoRRRo..oo..',
        '.......oRRo.oRRo......',
        '......oKKKo.oKKKo.....',
        '......ooooo.ooooo.....',
      ], [
        '.......oooooooo.......',
        '.....ooRrrRRRRRoo.....',
        '....oRrrRRRRRMMRRo....',
        '....oRRRRRRRRRMRRo....',
        '....oRRDEEDRDEEDRo....',
        '..oooRRRRRRRRRRRRooo..',
        '.oRrRoRRRFFFFRRRoRrRo.',
        'oRrRRRoRRRRRRRRoRRRRRo',
        'oRRRRRRoRRFRRRRoRRRDRo',
        'oRRRDRRoRRFFRRRoRRDDRo',
        'oRRDDRo.oRRFRRo.oRRRRo',
        '.oRRRo..oRRRRRo..oRRo.',
        '.oKKKo..oRRDRRo..oKKo.',
        '..ooo..oRRRoRRRo..oo..',
        '......oRRo...oRRo.....',
        '.....oKKKo...oKKKo....',
        '.....ooooo...ooooo....',
      ]] },
    tusk: { pal: { o: '#140c06', A: '#7a4a26', a: '#b8824a', D: '#4a2e16', H: '#f4ead0', E: '#ff4a3a', L: '#2e1c10' },
      f: [[
        '......o.o.o.o.......',
        '....ooAoAoAoAoo.....',
        '..ooAaaaaaAAAAAoo...',
        '.oAaaAAAAAAAAAAAAo..',
        'oAAAAAAAAAAAAAAAEAo.',
        'oDAAAAAAAAAAAAAAAAAo',
        'oDDAAAAAAAAAAAAALLLo',
        'oDDDAAAAAAAAAAAoLHLHo',
        '.oDDDDDDDDDDDDDDoHHo.',
        '..oLLo.oLLo.oLLoLo...',
        '..ooo..ooo..ooo.o....',
      ], [
        '......o.o.o.o.......',
        '....ooAoAoAoAoo.....',
        '..ooAaaaaaAAAAAoo...',
        '.oAaaAAAAAAAAAAAAo..',
        'oAAAAAAAAAAAAAAAEAo.',
        'oDAAAAAAAAAAAAAAAAAo',
        'oDDAAAAAAAAAAAAALLLo',
        'oDDDAAAAAAAAAAAoLHLHo',
        '.oDDDDDDDDDDDDDDoHHo.',
        '...oLLooLLo..oLLoLo..',
        '...ooo.ooo...ooo.o...',
      ]] },
    worm: { pal: { o: '#1a0c0c', P: '#d98a8a', p: '#f6c0b0', D: '#9a5050', M: '#4a0a14', T: '#fff0e0' },
      f: [[
        '...........oooo....',
        '...ooo....oPPPPoo..',
        '..oPpPoooPpPPPPPTo.',
        '.oPpPPPPPPPPPPPMMo.',
        'oPPPPDPPPPDPPPPMTo.',
        'oDPPPDPPPPDPPPPTo..',
        '.oDDDooDDDDDDDDo...',
        '..ooo..oooooooo....',
      ], [
        '...........oooo....',
        '..........oPPPPoo..',
        '..oooo...oPpPPPPPTo',
        '.oPpPPoooPPPPPPPMMo',
        'oPPPPDPPPPDPPPPPMTo',
        'oDPPPDPPPPDPPPPPTo.',
        '.oDDDDDDDDDDDDDDo..',
        '..oooooooooooooo...',
      ]] },
    shroom: { pal: { o: '#100814', C: '#6a3a7a', c: '#7affe0', D: '#3a1a48', S: '#e0d4b8', s: '#a89878', E: '#ffe86a', K: '#3a1a14' },
      f: [[
        '.....oooooo.....',
        '...ooCCCCCCoo...',
        '..oCCcCCCCcCCo..',
        '.oCCCCCCCCCCCCo.',
        'oCcCCCCcCCCCcCCo',
        'oDDDDDDDDDDDDDDo',
        '.oooSSSSSSSSooo.',
        '...oSEsSSsESo...',
        '..ooSSSSSSSSoo..',
        '.oSSoSSKKSSoSSo.',
        '.oSo.oSSSSo.oSo.',
        '.oo..oSSSSo..oo.',
        '.....osSSso.....',
        '....oSo..oSo....',
        '....oo....oo....',
      ], [
        '.....oooooo.....',
        '...ooCCCCCCoo...',
        '..oCCcCCCCcCCo..',
        '.oCCCCCCCCCCCCo.',
        'oCcCCCCcCCCCcCCo',
        'oDDDDDDDDDDDDDDo',
        '.oooSSSSSSSSooo.',
        '...oSEsSSsESo...',
        '.oooSSSSSSSSooo.',
        'oSSSoSSKKSSoSSSo',
        'oo...oSSSSo...oo',
        '.....oSSSSo.....',
        '.....osSSso.....',
        '...oSo....oSo...',
        '...oo......oo...',
      ]] },
    gloom: { pal: { o: '#06101a', G: '#5a90b8', g: '#a8dcf0', k: '#0a1a24', E: '#ff4a7a' },
      f: [[
        '....oooooo....',
        '...oGGGGGGo...',
        '..oGGgggGGGo..',
        '.oGGgkkkkkGGo.',
        '.oGgkEkkkEkGo.',
        '.oGgkkkkkkkGo.',
        'oGGgkkkkkkGGGo',
        'oGGGGkkkkGGGGo',
        'oGgGGGGGGGGgGo',
        'oGgGGGGGGGGGGo',
        '.oGGGGGGGGGGo.',
        '.oGGoGGGGoGGo.',
        '..oo.oGGo.oo..',
        '......oo......',
      ], [
        '....oooooo....',
        '...oGGGGGGo...',
        '..oGGgggGGGo..',
        '.oGGgkkkkkGGo.',
        '.oGgkEkkkEkGo.',
        '.oGgkkkkkkkGo.',
        'oGGgkkkkkkGGGo',
        'oGGGGkkkkGGGGo',
        'oGgGGGGGGGGgGo',
        'oGgGGGGGGGGGGo',
        '.oGGGGGGGGGGo.',
        'oGGoGGGGoGGGo.',
        'oo..oGGo..oo..',
        '.....oo.......',
      ]] },
  };
  function eyesOf(rows) { const out = []; rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === 'E' || r[x] === 'Y') out.push([x, y]); }); return out; }
  function padRows(rows) { const w = Math.max(...rows.map((r) => r.length)); return rows.map((r) => r.padEnd(w, '.')); }

  // ---------- hand-placed pixel dwarf (16x20), faces right ----------
  const DWARF_PX = [
    '.....oooooo.....',
    '...ooHHHHHHoo...',
    '..oHHHWHHHHHHo..',
    '.oHHHWHHHHHHLLo.',
    '.ohhhhhhhhhhLLo.',
    'oohhhhhhhhhhhhoo',
    '.oSSSSSSSSSSSSo.',
    '.oSSSSESSSSESSo.',
    '.osSSSSSSSSsSSo.',
    'oBBBBBBSSBBBBBBo',
    'oBbBBBBBBBBBBbBo',
    'oSBBBBBBBBBBBBTo',
    'oSTBBBBbBBBBBTTo',
    'osTTBBBBBBBBTTSo',
    '.oTTTBBbBBBTTTso',
    '.oRRRRRBBRRRRRo.',
    '.oTTTTTTTTTTTto.',
  ];
  const DWARF_LEGS = [
    ['.oPPPPPoPPPPPPo.', '.oKKKKo..oKKKKo.', '..oooo....oooo..'],
    ['..oPPPPPoPPPPo..', '..oKKKKo.oKKKo..', '...oooo...ooo...'],
  ];
  function pixelMap(rows, pal) {
    const h = rows.length, w = rows[0].length;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = rows[y][x];
      if (k === '.' || !pal[k]) continue;
      g.fillStyle = pal[k]; g.fillRect(x, y, 1, 1);
    }
    return c;
  }
  function withWhite(c, ox, oy) {
    c.ox = ox; c.oy = oy;
    const white = document.createElement('canvas'); white.width = c.width; white.height = c.height;
    const wg = white.getContext('2d'); wg.drawImage(c, 0, 0); wg.globalCompositeOperation = 'source-in'; wg.fillStyle = '#fff'; wg.fillRect(0, 0, white.width, white.height);
    c.white = white; white.ox = ox; white.oy = oy;
    return c;
  }
  function dwarfPal(d) {
    return { o: '#140a05', H: '#c9ced6', W: '#f4f6f8', h: '#7d8590', L: '#ffe98a', S: '#f0b48a', s: '#c4845e', E: '#1a0f08',
      B: d.beard, b: shade(d.beard, -0.3), T: d.tunic, t: shade(d.tunic, -0.35), R: d.trim, P: '#4a3428', K: '#2b1d14' };
  }
  function pixelDwarf(d, f) {
    return pixelMap(DWARF_PX.concat(DWARF_LEGS[f]), dwarfPal(d));
  }

  // ---------- hero design concepts: same palette keys, different bodies ----------
  // extra keys: M/m armour metal, N horn, C/c cloak (tunic), k face shadow, G glow/glass, Y/y brass, D drill
  const HERO_ART = [
    { id: 'classic', ru: 'Шахтёр в каске (сейчас)', body: DWARF_PX, legs: DWARF_LEGS },
    { id: 'chibi', ru: 'Чиби: большая голова', body: [
      '.....oooooooo.....',
      '...ooHHHHHHHHoo...',
      '..oHHWWHHHHHHHHo..',
      '.oHHWHHHHHHHHHLLo.',
      '.oHHHHHHHHHHHHLLo.',
      '.ohhhhhhhhhhhhhho.',
      'oohhhhhhhhhhhhhhoo',
      '.oSSSSSSSSSSSSSSo.',
      '.oSSSSWESSSSWESSo.',
      '.oSSSSEESSSSEESSo.',
      '.osSSSSSSssSSSSso.',
      'oBBBBBBSSSSSBBBBBo',
      'oBbBBBBBBBBBBBBbBo',
      'oBBBBBBBBBBBBBBBBo',
      '.oTBBBBbBBbBBBBTo.',
      '.oTTBBBBBBBBBBTTo.',
      '..oRRRRBBBBRRRRo..',
    ], legs: [
      ['...oKKKo..oKKKo...', '...ooooo..ooooo...'],
      ['....oKKKooKKKo....', '....oooooooooo....'],
    ] },
    { id: 'warrior', ru: 'Воин: рогатый шлем и латы', body: [
      '.o............o.',
      'oNo...oooo...oNo',
      'oNNooMMMMMMooNNo',
      '.oNNMMWWMMMMNNo.',
      '..oMMWMMMMMMMo..',
      '..ommmmmmmmmmo..',
      '..oSSESmSSESso..',
      '..oSSSSmSSSSso..',
      '.oBBBBSSSSBBBBo.',
      'oCBBBBBBBBBBBBMo',
      'oCMMBBBBBBBBMMMo',
      'oCMmmBBBBBBmmMMo',
      'oCcMMMBBBBMMMmMo',
      'oCcMMMMMMMMMMMSo',
      'oCcRRRRRRRRRRRso',
      'oCcmmmmmmmmmmmo.',
      '.oCcMMmMMmMMMo..',
    ], legs: [
      ['..oPPPPooPPPPo..', '..oMMMMo.oMMMMo.', '..ooooo..ooooo..'],
      ['...oPPPoPPPPo...', '...oMMMoMMMMo...', '...ooooooooo....'],
    ] },
    { id: 'hood', ru: 'Капюшон и фонарь', body: [
      '......oooooo......',
      '....ooCCCCCCoo....',
      '...oCCCCCCCCCCo...',
      '..oCCcCCCCCCCCCo..',
      '..oCcCkkkkkkkCCo..',
      '.oCCckkkkGkkGkCo..',
      '.oCCckkkkkkkkkCo..',
      '.oCCckBBBBBBBkCo..',
      '.oCcCBBBBBBBBBCo..',
      'oCCcBBBBbBBBBBBo..',
      'oCcCCBBBBBBBBCSo..',
      'oCcCCCBBbBBBCCSoo.',
      'oCcCCCCBBBBCCComMo',
      'oCccCRRRRRRRCCoLLo',
      'oCccCCCCCCCCCCoLLo',
      '.oCccCCCCCCCCo.oo.',
    ], legs: [
      ['..oPPPPoPPPPo.....', '..oKKKo.oKKKo.....', '..oooo..oooo......'],
      ['...oPPPoPPPo......', '...oKKKoKKKo......', '...oooooooo.......'],
    ] },
    { id: 'diver', ru: 'Латунный скафандр', body: [
      '.....oooooooo.....',
      '...ooYYYYYYYYoo...',
      '..oYYWYYYYYYYYYo..',
      '.oYYWYoooooooYYYo.',
      '.oYYYoGSSSSSGoYYo.',
      '.oYYYoSSESSESoYYo.',
      '.oYYYoSBBBBBSoYYo.',
      '.oYyYoGBBBBBGoYyo.',
      '.oYyyYoooooooYyyo.',
      '..oyyyyyyyyyyyyo..',
      '.oMMTTTTTTTTTTMMo.',
      'oMMmTTTRRRRTTTmMMo',
      'oMmmTTTTYYTTTTmMMoooo',
      'oMmoTTTTTTTTTTomMDDDDo',
      '.oo.TTTtTTtTTTomMooooo',
      '...oTTTtTTtTTTo.oo',
    ], legs: [
      ['...oMMMMooMMMMo...', '...oYYYYo.oYYYYo..', '...ooooo..ooooo...'],
      ['....oMMMMoMMMMo...', '....oYYYoYYYYo....', '....oooooooooo....'],
    ] },
    { id: 'punk', ru: 'Бунтарь: ирокез и очки', body: [
      '.......oo.......',
      '......oRRo......',
      '.....oRRRRo.....',
      '....ooRRRRoo....',
      '...oSSSSSSSSo...',
      '..oSSSSSSSSSSo..',
      '..oMGGMMMGGMso..',
      '..oSSSESSSESso..',
      '..osSSSSSSSSso..',
      '.oBBBBSSSSBBBBo.',
      'oSBBBBBBBBBBBBSo',
      'oSsBBBBbBBBBBsSo',
      'oSsTBBBBBBBBTsSo',
      '.osTTBBbBBBTTso.',
      '..oTTRTTTTRTTo..',
      '..oRRRRRRRRRRo..',
      '..oTTTTTTTTTTo..',
    ], legs: DWARF_LEGS },
  ];
  function heroPal(d) {
    return Object.assign(dwarfPal(d), { M: '#a8b4c2', m: '#5e6a7a', N: '#efe2c0', C: d.tunic, c: shade(d.tunic, -0.4), k: '#140c0a', G: '#ffe86a',
      Y: '#d9a53a', y: '#8a6420', D: '#cfd6dd' });
  }
  function heroSprite(d, f, v) {
    const H = HERO_ART[v] || HERO_ART[0];
    const pal = heroPal(d);
    if (H.id === 'diver' || H.id === 'punk') pal.G = '#9fe6ff';
    const rows = padRows(H.body.concat(H.legs[f]));
    return pixelMap(rows, pal);
  }

  // ---------- dwarves ----------
  function drawDwarf(g, d, frame) {
    const step = frame % 2 === 0 ? 1 : -1;
    const bob = frame % 2 === 0 ? 0 : -1;
    const rad = (x0, y0, r, c1, c2) => { const gr = g.createRadialGradient(x0 - r * 0.35, y0 - r * 0.4, r * 0.1, x0, y0, r); gr.addColorStop(0, c1); gr.addColorStop(1, c2); return gr; };
    // pick on the back
    g.strokeStyle = '#5a3820'; g.lineWidth = 2.8;
    g.beginPath(); g.moveTo(-10, 7 + bob); g.lineTo(-3, -15 + bob); g.stroke();
    g.strokeStyle = '#8a5a32'; g.lineWidth = 1; g.beginPath(); g.moveTo(-9.5, 5 + bob); g.lineTo(-3.5, -13 + bob); g.stroke();
    g.fillStyle = '#9aa3ab';
    g.beginPath(); g.moveTo(-10, -15 + bob); g.quadraticCurveTo(-3, -20 + bob, 6, -14 + bob); g.lineTo(5, -12.5 + bob); g.quadraticCurveTo(-3, -16.5 + bob, -9, -13 + bob); g.closePath(); g.fill();
    g.fillStyle = '#dfe5ea'; g.fillRect(-5, -17.4 + bob, 6, 1.2);
    // boots
    for (const [bx, s2] of [[-4.5 + step * 2, 0], [5 - step * 2, 1]]) {
      g.fillStyle = '#24170f'; g.beginPath(); g.ellipse(bx + 0.8, 13.6, 5.2, 3.4, 0, 0, 7); g.fill();
      g.fillStyle = s2 ? '#4a3020' : '#3e281a'; g.beginPath(); g.ellipse(bx, 12.6, 4.8, 3.1, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,220,180,.25)'; g.beginPath(); g.ellipse(bx + 1, 11.6, 2.2, 1, 0, 0, 7); g.fill();
    }
    // far shoulder pad
    g.fillStyle = '#6d757c'; g.beginPath(); g.ellipse(7, -0.5 + bob, 5, 4, -0.3, 0, 7); g.fill();
    // body
    g.fillStyle = shade(d.tunic, -0.35);
    g.beginPath(); g.ellipse(0, 4.5 + bob, 11.5, 10, 0, 0, 7); g.fill();
    g.fillStyle = rad(-1, 2 + bob, 11, shade(d.tunic, 0.25), d.tunic);
    g.beginPath(); g.ellipse(-1, 3.4 + bob, 10.3, 9, 0, 0, 7); g.fill();
    // belt and buckle
    g.fillStyle = '#2e1c10'; g.fillRect(-10.5, 6 + bob, 21, 3.8);
    g.fillStyle = '#4a2e1a'; g.fillRect(-10.5, 6 + bob, 21, 1.2);
    g.fillStyle = shade(d.trim, -0.3); g.fillRect(-2.6, 5.2 + bob, 6, 5.4);
    g.fillStyle = d.trim; g.fillRect(-2, 5.8 + bob, 4.8, 4.2);
    g.fillStyle = '#2e1c10'; g.fillRect(-0.6, 7.1 + bob, 2, 1.6);
    // near shoulder pad and arm
    g.fillStyle = rad(-7, -1 + bob, 6, '#c3ccd3', '#6d757c');
    g.beginPath(); g.ellipse(-7, -0.5 + bob, 5.4, 4.4, 0.3, 0, 7); g.fill();
    g.fillStyle = '#4c545b'; g.beginPath(); g.arc(-8.5, -1 + bob, 0.9, 0, 7); g.arc(-5.6, -2.4 + bob, 0.9, 0, 7); g.fill();
    g.fillStyle = shade(d.tunic, -0.1);
    g.beginPath(); g.ellipse(-8.5, 4.5 + bob, 3.6, 5, 0.25, 0, 7); g.fill();
    g.fillStyle = '#3a2416'; g.fillRect(-11.5, 7 + bob, 6, 2.4);
    g.fillStyle = '#eab48c'; g.beginPath(); g.arc(-9.3, 10.4 + bob, 2.9, 0, 7); g.fill();
    // braids
    if (d.braids) {
      for (const bx of [-6.5, 10]) for (let k = 0; k < 4; k++) {
        g.fillStyle = shade(d.beard, k % 2 ? -0.15 : 0.05);
        g.beginPath(); g.arc(bx, -4 + k * 3.6 + bob, 2.7 - k * 0.25, 0, 7); g.fill();
      }
      g.fillStyle = '#d9b25a'; g.fillRect(-8.3, 9 + bob, 3.6, 1.6); g.fillRect(8.2, 9 + bob, 3.6, 1.6);
    }
    // head
    g.fillStyle = rad(2, -8 + bob, 8, '#f6cba6', '#d99a70');
    g.beginPath(); g.arc(2, -8 + bob, 7.6, 0, 7); g.fill();
    // beard
    g.fillStyle = shade(d.beard, -0.35);
    g.beginPath(); g.moveTo(-4.5, -7 + bob); g.quadraticCurveTo(-6, 7 + bob, 3.5, 11 + bob); g.quadraticCurveTo(14, 5 + bob, 11, -7 + bob); g.closePath(); g.fill();
    g.fillStyle = d.beard;
    g.beginPath(); g.moveTo(-3, -7 + bob); g.quadraticCurveTo(-4, 5 + bob, 4, 9 + bob); g.quadraticCurveTo(12, 3.5 + bob, 10.2, -7 + bob); g.closePath(); g.fill();
    g.strokeStyle = shade(d.beard, 0.3); g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(0.5, -3 + bob); g.quadraticCurveTo(0, 2 + bob, 2, 6 + bob); g.moveTo(4.5, -2 + bob); g.quadraticCurveTo(4.5, 3 + bob, 5, 7 + bob); g.moveTo(8, -3 + bob); g.quadraticCurveTo(8.5, 1 + bob, 7.4, 4.5 + bob); g.stroke();
    g.strokeStyle = shade(d.beard, -0.45); g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(2.4, -2 + bob); g.quadraticCurveTo(2.4, 3 + bob, 3.6, 7 + bob); g.moveTo(6.5, -2 + bob); g.lineTo(6.4, 5 + bob); g.stroke();
    // beard ring
    g.fillStyle = '#e8c15a'; g.fillRect(2.4, 7.4 + bob, 3.8, 2);
    g.fillStyle = '#fff1a8'; g.fillRect(2.8, 7.6 + bob, 1.2, 0.8);
    // moustache
    g.fillStyle = shade(d.beard, 0.12);
    g.beginPath(); g.ellipse(4.5, -4 + bob, 3.6, 1.8, -0.2, 0, 7); g.ellipse(9, -4.2 + bob, 3, 1.7, 0.3, 0, 7); g.fill();
    // nose, cheek, eye, brow
    g.fillStyle = 'rgba(230,110,90,.35)'; g.beginPath(); g.arc(3.5, -6.6 + bob, 2, 0, 7); g.fill();
    g.fillStyle = rad(8.4, -7.4 + bob, 3.2, '#f2a688', '#c97858'); g.beginPath(); g.arc(8.4, -7.2 + bob, 3, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(7.6, -8.2 + bob, 0.9, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(5.4, -10.2 + bob, 1.7, 1.9, 0, 0, 7); g.fill();
    g.fillStyle = '#1b120c'; g.beginPath(); g.arc(6, -10 + bob, 1.2, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.fillRect(6.1, -10.8 + bob, 0.7, 0.7);
    g.strokeStyle = shade(d.beard, -0.2); g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(3.4, -12.4 + bob); g.lineTo(7.6, -12.8 + bob); g.stroke();
    // helmet
    g.fillStyle = rad(1, -14 + bob, 10, '#c7d0d7', '#5f676e');
    g.beginPath(); g.arc(2, -11.5 + bob, 9, Math.PI, 0); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(-1.5, -16 + bob, 3, 1.6, -0.5, 0, 7); g.fill();
    g.fillStyle = '#4c545b'; g.fillRect(-8, -12.4 + bob, 20.5, 3);
    g.fillStyle = '#8c959c'; g.fillRect(-8, -12.4 + bob, 20.5, 1);
    g.fillStyle = '#d9b25a'; for (const rx of [-5, 0, 5]) { g.beginPath(); g.arc(rx, -11 + bob, 0.8, 0, 7); g.fill(); }
    // lamp
    g.fillStyle = '#2e3134'; g.beginPath(); g.roundRect ? g.roundRect(7.4, -18.4 + bob, 5.6, 6, 1.5) : g.rect(7.4, -18.4 + bob, 5.6, 6); g.fill();
    g.fillStyle = 'rgba(255,230,140,.35)'; g.beginPath(); g.arc(12, -15.4 + bob, 4.4, 0, 7); g.fill();
    g.fillStyle = '#fff1b0'; g.beginPath(); g.arc(11.6, -15.4 + bob, 2.5, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(11, -16.2 + bob, 0.9, 0, 7); g.fill();
  }

  // Wraps a sprite with a dark outline, a soft top-light shading pass, and a white copy for hit flashes.
  function finish(src, scale, color) {
    const pad = 1;
    const out = document.createElement('canvas');
    out.width = src.width + pad * 2; out.height = src.height + pad * 2;
    const g = out.getContext('2d');
    g.drawImage(src, pad, pad);
    g.globalCompositeOperation = 'source-atop'; // light from above, shadow below
    const gr = g.createLinearGradient(0, 0, 0, out.height);
    gr.addColorStop(0, 'rgba(255,245,220,.14)'); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.28)');
    g.fillStyle = gr; g.fillRect(0, 0, out.width, out.height);
    g.globalCompositeOperation = 'source-over';
    pixelate(out, color);
    out.ox = src.ox + pad / scale; out.oy = src.oy + pad / scale; out.w = src.w; out.h = src.h;
    const white = document.createElement('canvas'); white.width = out.width; white.height = out.height;
    const wg = white.getContext('2d'); wg.drawImage(out, 0, 0); wg.globalCompositeOperation = 'source-in'; wg.fillStyle = '#fff'; wg.fillRect(0, 0, white.width, white.height);
    out.white = white; white.ox = out.ox; white.oy = out.oy;
    return out;
  }

  // ---------- enemies ----------
  function drawMite(g, f) {
    const l = f ? 2 : -2;
    g.strokeStyle = '#2a1830'; g.lineWidth = 1.8;
    for (let i = -1; i <= 1; i++) {
      g.beginPath(); g.moveTo(i * 4, 2); g.lineTo(i * 4 + (i % 2 ? l : -l), 10); g.stroke();
      g.beginPath(); g.moveTo(i * 4, -2); g.lineTo(i * 4 - (i % 2 ? l : -l), -10); g.stroke();
    }
    g.fillStyle = '#4a2f5a'; g.beginPath(); g.ellipse(-2, 0, 11, 8.5, 0, 0, 7); g.fill();
    g.fillStyle = '#6e4a86'; g.beginPath(); g.ellipse(-3, -1.5, 9, 6, 0, 0, 7); g.fill();
    g.strokeStyle = '#3a2148'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-11, 0); g.lineTo(5, 0); g.stroke();
    g.fillStyle = '#35203f'; g.beginPath(); g.arc(8, 0, 5.2, 0, 7); g.fill();
    g.strokeStyle = '#c9b48a'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(11, -3); g.quadraticCurveTo(16, -3, 15, 0); g.moveTo(11, 3); g.quadraticCurveTo(16, 3, 15, 0); g.stroke();
  }
  function drawBat(g, f) {
    g.fillStyle = '#3a2a2e';
    const up = f ? -9 : 5;
    g.beginPath(); g.moveTo(-2, 0); g.quadraticCurveTo(-10, up - 3, -15, up); g.lineTo(-11, up + 3); g.lineTo(-8, up + 1); g.lineTo(-5, 3); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(2, 0); g.quadraticCurveTo(10, up - 3, 15, up); g.lineTo(11, up + 3); g.lineTo(8, up + 1); g.lineTo(5, 3); g.closePath(); g.fill();
    g.fillStyle = '#4e3a3f'; g.beginPath(); g.ellipse(0, 1, 5.5, 6.5, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(-4, -3); g.lineTo(-3.5, -9); g.lineTo(-1, -4); g.moveTo(4, -3); g.lineTo(3.5, -9); g.lineTo(1, -4); g.fill();
    g.fillStyle = '#f0e6d8'; g.beginPath(); g.moveTo(-1.6, 3.5); g.lineTo(-1, 5.6); g.lineTo(-0.3, 3.5); g.moveTo(1.6, 3.5); g.lineTo(1, 5.6); g.lineTo(0.3, 3.5); g.fill();
  }
  function drawSpit(g, f) {
    const s = f ? 1.05 : 0.97;
    g.fillStyle = '#2f5a2a'; g.beginPath(); g.ellipse(-2, 3, 12 * s, 9 / s, 0, 0, 7); g.fill();
    g.fillStyle = '#4f8a3a'; g.beginPath(); g.ellipse(-3, 1, 10 * s, 7 / s, 0, 0, 7); g.fill();
    g.fillStyle = '#8bc34a';
    for (const [x, y] of [[-7, -2], [-1, -4], [-5, 4]]) { g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); }
    g.strokeStyle = '#2f5a2a'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(4, -3); g.lineTo(6, -12); g.moveTo(1, -4); g.lineTo(1, -13); g.stroke();
    g.fillStyle = '#c8f06a'; g.beginPath(); g.arc(6, -12, 2.4, 0, 7); g.arc(1, -13, 2.4, 0, 7); g.fill();
    g.fillStyle = '#1a2e14'; g.beginPath(); g.ellipse(9, 3, 3.4, f ? 4 : 2.6, 0, 0, 7); g.fill();
  }
  function drawPuff(g, f) {
    g.fillStyle = '#e9dcc3'; g.beginPath(); g.moveTo(-5, 10); g.quadraticCurveTo(-6, 0, -3.5, -2); g.lineTo(3.5, -2); g.quadraticCurveTo(6, 0, 5, 10); g.closePath(); g.fill();
    g.fillStyle = '#c94a3c'; g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(-12, -14, 0, -14); g.quadraticCurveTo(12, -14, 13, 0); g.quadraticCurveTo(0, 3, -13, 0); g.fill();
    g.fillStyle = '#e56a55'; g.beginPath(); g.moveTo(-10, -3); g.quadraticCurveTo(-9, -12, 0, -12); g.quadraticCurveTo(4, -12, 6, -10); g.quadraticCurveTo(-4, -8, -10, -3); g.fill();
    g.fillStyle = '#fff4dc';
    for (const [x, y, r] of [[-6, -6, 2.4], [3, -9, 2], [7, -3, 1.8], [-1, -3, 1.5]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = '#3a1a14'; g.beginPath(); g.arc(-2, 4, 1.1, 0, 7); g.arc(2.4, 4, 1.1, 0, 7); g.fill();
    if (f) { g.strokeStyle = '#3a1a14'; g.lineWidth = 1; g.beginPath(); g.arc(0.2, 6.5, 1.6, 0, Math.PI); g.stroke(); }
  }
  function drawGolem(g, f) {
    const rnd = rng(42);
    g.fillStyle = '#4a4744';
    g.beginPath(); g.moveTo(-15, 8); g.lineTo(-17, -4); g.lineTo(-9, -15); g.lineTo(5, -16); g.lineTo(16, -6); g.lineTo(15, 8); g.lineTo(6, 14); g.lineTo(-8, 14); g.closePath(); g.fill();
    g.fillStyle = '#6a6560';
    g.beginPath(); g.moveTo(-13, 4); g.lineTo(-14, -4); g.lineTo(-8, -12); g.lineTo(4, -13); g.lineTo(12, -6); g.lineTo(4, -2); g.closePath(); g.fill();
    g.fillStyle = '#5d7a3a'; blob(g, -6, -12, 4, rnd, 7); g.fill();
    g.strokeStyle = '#ff8a3d'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-6, 2); g.lineTo(0, 6); g.lineTo(6, 3); g.moveTo(0, 6); g.lineTo(1, 11); g.stroke();
    g.fillStyle = '#3a3734';
    g.beginPath(); g.ellipse(f ? -10 : -12, 13, 5, 3.4, 0, 0, 7); g.ellipse(f ? 12 : 10, 13, 5, 3.4, 0, 0, 7); g.fill();
  }
  function drawBoss(g, f) {
    // segmented broodmother, facing right
    for (let i = 3; i >= 0; i--) {
      const x = -36 + i * 13, r = 15 + i * 3.5, y = (i % 2 ? 2 : -2) * (f ? 1 : -1);
      g.fillStyle = '#3c2a46'; g.beginPath(); g.ellipse(x, y, r, r * 0.9, 0, 0, 7); g.fill();
      g.fillStyle = '#5c4270'; g.beginPath(); g.ellipse(x - 2, y - 3, r * 0.8, r * 0.6, 0, 0, 7); g.fill();
      g.fillStyle = '#a07ab8'; g.beginPath(); g.arc(x - 3, y - r * 0.55, 2.4, 0, 7); g.fill();
    }
    g.fillStyle = '#2a1c32'; g.beginPath(); g.arc(16, 0, 24, 0, 7); g.fill();
    g.fillStyle = '#4a3458'; g.beginPath(); g.arc(13, -4, 19, 0, 7); g.fill();
    // maw
    g.fillStyle = '#5a1020'; g.beginPath(); g.arc(27, 2, f ? 12 : 9, 0, 7); g.fill();
    g.fillStyle = '#f2e6cf';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, R = f ? 12 : 9;
      g.beginPath(); g.moveTo(27 + Math.cos(a) * R, 2 + Math.sin(a) * R);
      g.lineTo(27 + Math.cos(a + 0.2) * (R - 5), 2 + Math.sin(a + 0.2) * (R - 5));
      g.lineTo(27 + Math.cos(a + 0.4) * R, 2 + Math.sin(a + 0.4) * R); g.fill();
    }
    // horns
    g.fillStyle = '#c9b48a';
    g.beginPath(); g.moveTo(8, -20); g.quadraticCurveTo(10, -36, 22, -38); g.quadraticCurveTo(14, -30, 16, -20); g.fill();
    g.beginPath(); g.moveTo(8, 20); g.quadraticCurveTo(10, 36, 22, 38); g.quadraticCurveTo(14, 30, 16, 20); g.fill();
  }

  const ENEMY_ART = {
    mite: { w: 34, h: 26, ox: 17, oy: 13, draw: drawMite, eyes: [[9.5, -2], [9.5, 2]], eye: '#ff5a5a' },
    bat: { w: 34, h: 30, ox: 17, oy: 15, draw: drawBat, eyes: [[-2, -1], [2, -1]], eye: '#ffd24a' },
    spit: { w: 34, h: 32, ox: 17, oy: 17, draw: drawSpit, eyes: [[6, -12], [1, -13]], eye: '#d8ff6a' },
    puff: { w: 30, h: 28, ox: 15, oy: 15, draw: drawPuff, eyes: [], eye: '#fff' },
    golem: { w: 38, h: 36, ox: 19, oy: 18, draw: drawGolem, eyes: [[7, -8], [12, -6]], eye: '#ff9a3d' },
    tusk: { eyes: [], eye: '#ff4a3a' }, worm: { eyes: [], eye: '#fff' }, shroom: { eyes: [], eye: '#ffe86a' }, gloom: { eyes: [], eye: '#ff4a7a' },
    boss: { w: 104, h: 84, ox: 56, oy: 42, draw: drawBoss, eyes: [[18, -12], [24, -8], [18, 12]], eye: '#ff4a6a' },
  };

  function bands(c) {
    const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, Math.round(d[i + j] / 36) * 36); d[i + 3] = d[i + 3] > 100 ? 255 : 0; }
    g.putImageData(im, 0, 0);
    if (c.white) { const wg = c.white.getContext('2d'); wg.clearRect(0, 0, c.width, c.height); wg.drawImage(c, 0, 0); wg.globalCompositeOperation = 'source-in'; wg.fillStyle = '#fff'; wg.fillRect(0, 0, c.width, c.height); wg.globalCompositeOperation = 'source-over'; }
  }
  function makeActors(dwarves, scale, hv) {
    const out = { dwarf: {}, enemy: {}, elite: {} };
    for (const d of dwarves) {
      out.dwarf[d.id] = [0, 1].map((f) => { const c = heroSprite(d, f, hv | 0); return withWhite(c, (hv ? c.width / 2 : 8) / scale, (c.height - 8) / scale); });
    }
    for (const k in ENEMY_ART) {
      const a = ENEMY_ART[k], px = ENEMY_PX[k];
      if (px) { // hand-placed pixels; elites get a red outline
        const mk = (rows, pal) => { rows = padRows(rows); const c = withWhite(pixelMap(rows, pal), (rows[0].length / 2) / scale, (rows.length / 2) / scale); c.eyes = eyesOf(rows); return c; };
        out.enemy[k] = px.f.map((rows) => mk(rows, px.pal));
        out.elite[k] = px.f.map((rows) => mk(rows, Object.assign({}, px.pal, { o: '#ff3a50' })));
      } else {
        out.enemy[k] = [0, 1].map((f) => finish(sprite(a.w, a.h, scale, a.ox, a.oy, (g) => a.draw(g, f)), scale, '#0c0608'));
        if (k === 'boss') out.enemy[k].forEach(bands); // cel-shaded bands so the big boss matches the hand-placed pixel sprites
        out.elite[k] = out.enemy[k];
      }
    }
    return out;
  }

  // ---------- small things: projectiles and pickups ----------
  function makeBits(scale, P) {
    const bits = {
      pick: rotSet(24, 24, scale, (g) => {
        g.strokeStyle = '#7a4c28'; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, 8); g.lineTo(5, -5); g.stroke();
        g.strokeStyle = '#c4ccd4'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(-3, -10); g.quadraticCurveTo(5, -8, 9, 1); g.stroke();
        g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(-1, -9); g.quadraticCurveTo(4, -7, 7, -2); g.stroke();
      }),
      rivet: rotSet(14, 8, scale, (g) => {
        g.fillStyle = '#ffd35a'; g.beginPath(); g.ellipse(0, 0, 6, 2.4, 0, 0, 7); g.fill();
        g.fillStyle = '#fff6c8'; g.beginPath(); g.ellipse(2, -0.5, 3, 1, 0, 0, 7); g.fill();
      }),
      dyna: rotSet(16, 22, scale, (g) => {
        g.fillStyle = '#c8322a'; g.fillRect(-4, -6, 8, 14);
        g.fillStyle = '#e8574a'; g.fillRect(-4, -6, 3, 14);
        g.fillStyle = '#3a2a20'; g.fillRect(-4, -2, 8, 2);
        g.strokeStyle = '#d9c9a0'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -6); g.quadraticCurveTo(3, -9, 2, -11); g.stroke();
      }),
      acid: sprite(14, 14, scale, 7, 7, (g) => {
        g.fillStyle = '#7fd13b'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill();
        g.fillStyle = '#d6ff8a'; g.beginPath(); g.arc(-1.5, -1.5, 2, 0, 7); g.fill();
      }),
      gem: sprite(14, 16, scale, 7, 8, (g) => {
        g.fillStyle = '#2f8fd6'; g.beginPath(); g.moveTo(0, -6); g.lineTo(5, 0); g.lineTo(0, 6); g.lineTo(-5, 0); g.closePath(); g.fill();
        g.fillStyle = '#8fd6ff'; g.beginPath(); g.moveTo(0, -6); g.lineTo(5, 0); g.lineTo(0, 0); g.closePath(); g.fill();
      }),
      bigGem: sprite(20, 22, scale, 10, 11, (g) => {
        g.fillStyle = shade(P.accent, -0.35); g.beginPath(); g.moveTo(0, -9); g.lineTo(7, -1); g.lineTo(0, 9); g.lineTo(-7, -1); g.closePath(); g.fill();
        g.fillStyle = P.accent; g.beginPath(); g.moveTo(0, -9); g.lineTo(7, -1); g.lineTo(0, 0); g.lineTo(-3, -2); g.closePath(); g.fill();
        g.fillStyle = '#fff'; g.fillRect(-1, -6, 1.6, 3);
      }),
      gold: sprite(14, 14, scale, 7, 7, (g) => {
        g.fillStyle = '#8a5e12'; g.beginPath(); g.arc(0.6, 0.8, 4.8, 0, 7); g.fill();
        g.fillStyle = '#f5c531'; g.beginPath(); g.arc(0, 0, 4.6, 0, 7); g.fill();
        g.fillStyle = '#fff2a8'; g.beginPath(); g.arc(-1.5, -1.6, 1.4, 0, 7); g.fill();
      }),
      meat: sprite(20, 16, scale, 10, 8, (g) => {
        g.fillStyle = '#efe6d6'; g.fillRect(2, -1.5, 8, 3); g.beginPath(); g.arc(10, -2, 2, 0, 7); g.arc(10, 2, 2, 0, 7); g.fill();
        g.fillStyle = '#a8442e'; g.beginPath(); g.ellipse(-2, 0, 7, 5.5, 0, 0, 7); g.fill();
        g.fillStyle = '#d4664a'; g.beginPath(); g.ellipse(-3, -1.5, 4.5, 3, 0, 0, 7); g.fill();
      }),
      moth: sprite(18, 16, scale, 9, 8, (g) => {
        g.fillStyle = 'rgba(255,240,170,.9)';
        g.beginPath(); g.ellipse(-4, -2, 5, 3.4, -0.5, 0, 7); g.ellipse(4, -2, 5, 3.4, 0.5, 0, 7); g.fill();
        g.fillStyle = '#fffbe0'; g.beginPath(); g.ellipse(0, 0, 1.8, 4.5, 0, 0, 7); g.fill();
      }),
    };
    for (const k in bits) if (!Array.isArray(bits[k])) pixelate(bits[k], k === 'acid' ? null : '#140a05');
    return bits;
  }

  // ---------- icons for upgrade cards (drawn at 64 x 64) ----------
  const ICONS = {
    pick: (g) => { g.strokeStyle = '#8a5a2e'; g.lineWidth = 7; g.beginPath(); g.moveTo(16, 50); g.lineTo(42, 22); g.stroke(); g.strokeStyle = '#cfd6dd'; g.lineWidth = 8; g.beginPath(); g.moveTo(20, 12); g.quadraticCurveTo(44, 12, 54, 34); g.stroke(); },
    rivet: (g) => { g.fillStyle = '#6b737a'; g.fillRect(10, 26, 30, 14); g.fillStyle = '#9aa3ab'; g.fillRect(10, 26, 30, 5); g.fillStyle = '#5a3a22'; g.fillRect(14, 38, 9, 16); g.fillStyle = '#ffd35a'; g.beginPath(); g.ellipse(50, 33, 9, 4, 0, 0, 7); g.fill(); },
    flame: (g) => { g.fillStyle = '#ff6a2a'; g.beginPath(); g.moveTo(32, 56); g.quadraticCurveTo(8, 44, 22, 22); g.quadraticCurveTo(24, 32, 30, 32); g.quadraticCurveTo(26, 14, 38, 6); g.quadraticCurveTo(36, 22, 46, 28); g.quadraticCurveTo(56, 46, 32, 56); g.fill(); g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(32, 54); g.quadraticCurveTo(20, 46, 28, 34); g.quadraticCurveTo(32, 42, 36, 36); g.quadraticCurveTo(44, 46, 32, 54); g.fill(); },
    wisp: (g) => { g.fillStyle = 'rgba(255,230,140,.35)'; g.beginPath(); g.arc(32, 32, 24, 0, 7); g.fill(); g.fillStyle = '#fff1b0'; g.beginPath(); g.ellipse(22, 28, 12, 8, -0.5, 0, 7); g.ellipse(42, 28, 12, 8, 0.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(32, 32, 4, 11, 0, 0, 7); g.fill(); },
    dyna: (g) => { g.fillStyle = '#c8322a'; g.fillRect(14, 20, 11, 34); g.fillRect(27, 20, 11, 34); g.fillStyle = '#e8574a'; g.fillRect(14, 20, 4, 34); g.fillRect(27, 20, 4, 34); g.fillStyle = '#3a2a20'; g.fillRect(12, 32, 28, 5); g.strokeStyle = '#d9c9a0'; g.lineWidth = 3; g.beginPath(); g.moveTo(26, 20); g.quadraticCurveTo(36, 8, 46, 12); g.stroke(); g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(48, 11, 5, 0, 7); g.fill(); },
    quake: (g) => { g.strokeStyle = '#ffd35a'; g.lineWidth = 4; g.beginPath(); g.ellipse(32, 48, 26, 9, 0, 0, 7); g.stroke(); g.fillStyle = '#5a3a22'; g.beginPath(); g.moveTo(20, 46); g.lineTo(22, 12); g.lineTo(38, 12); g.lineTo(38, 36); g.lineTo(50, 40); g.lineTo(50, 48); g.closePath(); g.fill(); g.fillStyle = '#7a5232'; g.fillRect(22, 12, 16, 6); },
    bolt: (g) => { g.fillStyle = 'rgba(127,208,255,.3)'; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill(); g.fillStyle = '#7fd0ff'; g.beginPath(); g.moveTo(38, 4); g.lineTo(16, 36); g.lineTo(30, 36); g.lineTo(24, 60); g.lineTo(48, 26); g.lineTo(34, 26); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(36, 10); g.lineTo(22, 32); g.lineTo(28, 32); g.closePath(); g.fill(); },
    spikes: (g) => { for (const [x, h] of [[16, 30], [30, 44], [44, 34], [54, 22]]) { g.fillStyle = '#2a6a8a'; g.beginPath(); g.moveTo(x - 8, 58); g.lineTo(x, 58 - h); g.lineTo(x + 8, 58); g.closePath(); g.fill(); g.fillStyle = '#7fe6ff'; g.beginPath(); g.moveTo(x - 2, 58); g.lineTo(x, 58 - h); g.lineTo(x + 6, 58); g.closePath(); g.fill(); } },
    crit: (g) => { g.fillStyle = '#efe3c4'; g.beginPath(); g.ellipse(32, 32, 26, 16, 0, 0, 7); g.fill(); g.fillStyle = '#d6453a'; g.beginPath(); g.arc(32, 32, 12, 0, 7); g.fill(); g.fillStyle = '#1a0c0c'; g.beginPath(); g.arc(32, 32, 5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(34, 26, 4, 4); },
    armor: (g) => { g.fillStyle = '#7d858c'; g.beginPath(); g.moveTo(14, 12); g.lineTo(50, 12); g.lineTo(54, 30); g.lineTo(48, 58); g.lineTo(16, 58); g.lineTo(10, 30); g.closePath(); g.fill(); g.fillStyle = '#c4ccd4'; for (let y = 18; y < 56; y += 8) for (let x = 16 + (y % 16 ? 4 : 0); x < 48; x += 8) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } g.fillStyle = '#5a3a22'; g.fillRect(24, 8, 16, 8); },
    beard: (g) => { g.fillStyle = '#e9b48c'; g.beginPath(); g.arc(32, 22, 13, 0, 7); g.fill(); g.fillStyle = '#9aa3ab'; g.beginPath(); g.moveTo(14, 24); g.quadraticCurveTo(14, 54, 32, 58); g.quadraticCurveTo(50, 54, 50, 24); g.quadraticCurveTo(32, 34, 14, 24); g.fill(); g.fillStyle = '#d98a6c'; g.beginPath(); g.arc(32, 26, 4.5, 0, 7); g.fill(); },
    boots: (g) => { g.fillStyle = '#6b4424'; g.beginPath(); g.moveTo(18, 10); g.lineTo(36, 10); g.lineTo(36, 38); g.lineTo(54, 44); g.lineTo(54, 54); g.lineTo(16, 54); g.closePath(); g.fill(); g.fillStyle = '#ffd35a'; g.fillRect(6, 22, 8, 3); g.fillRect(2, 32, 10, 3); g.fillRect(6, 42, 8, 3); },
    hone: (g) => { g.fillStyle = '#7d858c'; g.save(); g.translate(32, 36); g.rotate(-0.3); g.fillRect(-22, -8, 44, 16); g.fillStyle = '#a7b0b8'; g.fillRect(-22, -8, 44, 5); g.restore(); g.fillStyle = '#ffe58a'; for (const [x, y] of [[46, 14], [52, 22], [40, 10]]) { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); } },
    magnet: (g) => { g.strokeStyle = '#d6453a'; g.lineWidth = 11; g.beginPath(); g.arc(32, 30, 15, Math.PI, 0); g.stroke(); g.fillStyle = '#d6453a'; g.fillRect(12.5, 29, 11, 14); g.fillRect(40.5, 29, 11, 14); g.fillStyle = '#d8dde2'; g.fillRect(12.5, 43, 11, 9); g.fillRect(40.5, 43, 11, 9); },
    might: (g) => { g.fillStyle = '#a7b0b8'; g.beginPath(); g.moveTo(32, 6); g.lineTo(38, 40); g.lineTo(26, 40); g.closePath(); g.fill(); g.fillStyle = '#d9b25a'; g.fillRect(18, 40, 28, 5); g.fillStyle = '#6b4424'; g.fillRect(29, 45, 6, 13); },
    gear: (g) => { g.fillStyle = '#d9a83c'; g.save(); g.translate(32, 32); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillRect(-4, -26, 8, 10); } g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.fillStyle = '#5a3a1a'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.restore(); },
    regen: (g) => { g.fillStyle = '#7a5232'; g.beginPath(); g.moveTo(10, 30); g.lineTo(54, 30); g.quadraticCurveTo(52, 56, 32, 56); g.quadraticCurveTo(12, 56, 10, 30); g.fill(); g.fillStyle = '#c94a3c'; g.beginPath(); g.arc(24, 28, 7, Math.PI, 0); g.fill(); g.fillStyle = '#e9dcc3'; g.beginPath(); g.arc(40, 28, 6, Math.PI, 0); g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(26, 18); g.quadraticCurveTo(22, 12, 28, 6); g.moveTo(38, 18); g.quadraticCurveTo(34, 12, 40, 6); g.stroke(); },
    greed: (g) => { for (const [x, y] of [[22, 40], [42, 40], [32, 24]]) { g.fillStyle = '#8a5e12'; g.beginPath(); g.arc(x + 1.5, y + 2, 12, 0, 7); g.fill(); g.fillStyle = '#f5c531'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.fillStyle = '#fff2a8'; g.beginPath(); g.arc(x - 4, y - 4, 3, 0, 7); g.fill(); } },
    reroll: (g) => { g.fillStyle = '#5c4a7a'; g.beginPath(); g.moveTo(32, 6); g.lineTo(54, 20); g.lineTo(54, 44); g.lineTo(32, 58); g.lineTo(10, 44); g.lineTo(10, 20); g.closePath(); g.fill(); g.strokeStyle = '#d7b8ff'; g.lineWidth = 4; g.beginPath(); g.moveTo(24, 20); g.lineTo(40, 20); g.lineTo(28, 32); g.lineTo(40, 44); g.stroke(); },
    heal: (g) => { g.fillStyle = '#efe6d6'; g.fillRect(34, 26, 18, 8); g.beginPath(); g.arc(52, 26, 5, 0, 7); g.arc(52, 34, 5, 0, 7); g.fill(); g.fillStyle = '#a8442e'; g.beginPath(); g.ellipse(24, 30, 18, 14, 0, 0, 7); g.fill(); g.fillStyle = '#d4664a'; g.beginPath(); g.ellipse(21, 26, 11, 7, 0, 0, 7); g.fill(); },
    ember: (g) => { g.fillStyle = 'rgba(255,90,30,.3)'; g.beginPath(); g.arc(32, 36, 26, 0, 7); g.fill(); for (const [x, h, a] of [[20, 30, -0.35], [32, 40, 0], [44, 26, 0.4]]) { g.save(); g.translate(x, 54); g.rotate(a); g.fillStyle = '#b8341a'; g.beginPath(); g.moveTo(-7, 0); g.lineTo(-6, -h * 0.7); g.lineTo(0, -h); g.lineTo(6, -h * 0.7); g.lineTo(7, 0); g.closePath(); g.fill(); g.fillStyle = '#ff8a3a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -h); g.lineTo(6, -h * 0.7); g.lineTo(7, 0); g.closePath(); g.fill(); g.restore(); } },
    lift: (g) => { g.fillStyle = '#6b4424'; g.fillRect(12, 8, 6, 50); g.fillRect(46, 8, 6, 50); g.fillStyle = '#9a6233'; g.fillRect(10, 40, 44, 12); g.fillStyle = '#ffd35a'; g.beginPath(); g.moveTo(32, 6); g.lineTo(44, 22); g.lineTo(20, 22); g.closePath(); g.fill(); },
    gold: (g) => { g.fillStyle = '#8a5e12'; g.beginPath(); g.arc(34, 34, 22, 0, 7); g.fill(); g.fillStyle = '#f5c531'; g.beginPath(); g.arc(32, 32, 22, 0, 7); g.fill(); g.fillStyle = '#fff2a8'; g.beginPath(); g.arc(24, 24, 6, 0, 7); g.fill(); },
  };
  const iconCache = {};
  function icon(name) {
    if (iconCache[name]) return iconCache[name];
    const c = document.createElement('canvas'); c.width = c.height = 26; // tiny on purpose: shown pixelated
    const g = c.getContext('2d'); g.translate(1, 1); g.scale(0.375, 0.375); g.lineCap = 'round'; g.lineJoin = 'round';
    (ICONS[name] || ICONS.gold)(g);
    pixelate(c, '#140a05');
    iconCache[name] = c.toDataURL();
    return iconCache[name];
  }
  function dwarfPortrait(d, size, v) {
    return heroSprite(d, 0, v === undefined ? 2 : v).toDataURL();
  }

  root.GD_ART = { rng, shade, sprite, pixelate, pixelDwarf, finish, makeTiles, makeActors, makeBits, HERO_ART, heroSprite, icon, dwarfPortrait, ENEMY_ART, drawDwarf };
})(this);
