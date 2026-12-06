/* Hollowstrike art: realistic top-down military sci-fi, all drawn in code.
   Sprites are drawn once at screen resolution into canvases and reused. */
(function (root) {
  'use strict';

  const INK = '#0b0d10';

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

  // A canvas of w x h world units at the given pixel scale, origin at (ox, oy).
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

  // Thick cartoon outline: the silhouette is stamped in ink around the sprite, then the sprite goes on top.
  // Also makes a white copy for hit flashes.
  function outline(src, scale, width, color) {
    const pad = Math.ceil(width * scale) + 1;
    const out = document.createElement('canvas');
    out.width = src.width + pad * 2; out.height = src.height + pad * 2;
    const g = out.getContext('2d');
    const sil = document.createElement('canvas'); sil.width = src.width; sil.height = src.height;
    const sg = sil.getContext('2d'); sg.drawImage(src, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = color || INK; sg.fillRect(0, 0, sil.width, sil.height);
    const r = width * scale, n = 16;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; g.drawImage(sil, pad + Math.cos(a) * r, pad + Math.sin(a) * r); }
    g.drawImage(sil, pad, pad + r * 0.5); g.drawImage(sil, pad, pad);
    g.drawImage(src, pad, pad);
    out.ox = (src.ox || 0) + pad / scale; out.oy = (src.oy || 0) + pad / scale; out.w = src.w; out.h = src.h;
    const white = document.createElement('canvas'); white.width = out.width; white.height = out.height;
    const wg = white.getContext('2d'); wg.drawImage(out, 0, 0); wg.globalCompositeOperation = 'source-in'; wg.fillStyle = '#fff'; wg.fillRect(0, 0, white.width, white.height);
    out.white = white;
    return out;
  }

  // ---------- drawing helpers: soft 3D cartoon shading ----------
  function ell(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, Math.PI * 2); }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))) : g.rect(x, y, w, h); }
  function lg(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) gr.addColorStop(o, c); return gr; }
  function rg(g, x, y, r, stops) { const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(0.01, r)); for (const [o, c] of stops) gr.addColorStop(o, c); return gr; }
  const SEMI = 'rgba(0,0,0,.55)';
  // fill the current path as a lit volume: light from the top left, core shadow bottom right
  function vol(g, cx, cy, rx, ry, col, k) {
    k = k === undefined ? 1 : k;
    g.fillStyle = rg(g, cx - rx * 0.38, cy - ry * 0.5, Math.max(rx, ry) * 1.6, [[0, shade(col, 0.42 * k)], [0.38, col], [0.8, shade(col, -0.3 * k)], [1, shade(col, -0.45 * k)]]);
    g.fill();
  }
  // a glossy sphere/egg with rim bounce light and a specular spot
  function sphere(g, x, y, rx, ry, col, o) {
    o = o || {};
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot);
    ell(g, 0, 0, rx, ry); vol(g, 0, 0, rx, ry, col, o.k);
    g.save(); ell(g, 0, 0, rx, ry); g.clip();
    g.strokeStyle = 'rgba(255,255,255,' + (o.rim === undefined ? 0.22 : o.rim) + ')'; g.lineWidth = Math.max(rx, ry) * 0.14;
    g.beginPath(); g.ellipse(0, 0, rx * 0.93, ry * 0.93, 0, Math.PI * 0.2, Math.PI * 0.75); g.stroke();
    g.restore();
    if (o.spec !== false) {
      g.fillStyle = 'rgba(255,255,255,.6)'; ell(g, -rx * 0.38, -ry * 0.48, rx * 0.3, ry * 0.17, -0.55); g.fill();
      g.fillStyle = 'rgba(255,255,255,.9)'; ell(g, -rx * 0.52, -ry * 0.3, rx * 0.07, ry * 0.07); g.fill();
    }
    if (o.line !== false) { g.strokeStyle = SEMI; g.lineWidth = o.lw || 0.9; ell(g, 0, 0, rx, ry); g.stroke(); }
    g.restore();
  }
  // a limb or tube from (x0,y0) to (x1,y1), shaded across its width
  function capsule(g, x0, y0, x1, y1, r, col) {
    const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    g.save(); g.translate(x0, y0); g.rotate(a);
    rrect(g, -r, -r, L + r * 2, r * 2, r);
    const up = Math.cos(a) >= 0 ? 1 : -1; // keep the lit side on top whichever way the limb points
    g.fillStyle = lg(g, 0, -r * up, 0, r * up, [[0, shade(col, 0.35)], [0.35, col], [1, shade(col, -0.4)]]); g.fill();
    g.strokeStyle = SEMI; g.lineWidth = 0.8; g.stroke();
    g.restore();
  }
  // a rounded box with a top-lit gradient and bevel
  function box(g, x, y, w, h, r, col, k) {
    k = k === undefined ? 1 : k;
    rrect(g, x, y, w, h, r);
    g.fillStyle = lg(g, x, y, x + w * 0.35, y + h, [[0, shade(col, 0.32 * k)], [0.45, col], [1, shade(col, -0.38 * k)]]); g.fill();
    g.save(); rrect(g, x, y, w, h, r); g.clip();
    g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1.2; rrect(g, x + 0.9, y + 0.9, w - 1.8, h - 1.8, Math.max(0, r - 1)); g.stroke();
    g.restore();
    g.strokeStyle = SEMI; g.lineWidth = 0.9; rrect(g, x, y, w, h, r); g.stroke();
  }
  function metal(g, x0, y0, x1, y1) { return lg(g, x0, y0, x1, y1, [[0, '#ffffff'], [0.25, '#dfe7f2'], [0.55, '#9aa6bf'], [0.8, '#c9d3e6'], [1, '#6c7894']]); }
  function ball(g, x, y, rx, ry, col) { sphere(g, x, y, rx, ry, col); }
  function blob(g, x, y, r, rnd, n) {
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, rr = r * (0.8 + rnd() * 0.3);
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
  }
  // big glossy cartoon eye; look = pupil shift, lid = 0..1 how far the upper lid comes down, mood: brow tilt (+ angry, - sad)
  function eye(g, x, y, rx, ry, o) {
    o = o || {};
    const iris = o.iris || '#3a2a10';
    g.save();
    ell(g, x, y, rx, ry); g.fillStyle = lg(g, x, y - ry, x, y + ry, [[0, '#ffffff'], [0.7, '#f1f0fb'], [1, '#c9c4e6']]); g.fill();
    g.save(); ell(g, x, y, rx, ry); g.clip();
    const lx = x + (o.look === undefined ? rx * 0.25 : o.look * rx), ly = y + ry * 0.08;
    ell(g, lx, ly, rx * 0.66, ry * 0.7); g.fillStyle = rg(g, lx - rx * 0.2, ly - ry * 0.3, rx * 0.9, [[0, shade(iris, 0.5)], [0.55, iris], [1, shade(iris, -0.5)]]); g.fill();
    ell(g, lx + rx * 0.05, ly + ry * 0.05, rx * 0.36, ry * 0.4); g.fillStyle = '#120b22'; g.fill();
    g.fillStyle = '#fff'; ell(g, lx - rx * 0.22, ly - ry * 0.28, rx * 0.2, ry * 0.18); g.fill(); ell(g, lx + rx * 0.22, ly + ry * 0.24, rx * 0.08, ry * 0.08); g.fill();
    if (o.lid) { g.fillStyle = o.lidCol || '#000'; g.fillRect(x - rx * 1.2, y - ry * 1.2, rx * 2.4, ry * 2.2 * o.lid); }
    g.restore();
    g.strokeStyle = INK; g.lineWidth = Math.max(0.9, rx * 0.28); ell(g, x, y, rx, ry); g.stroke();
    if (o.brow !== undefined) {
      g.strokeStyle = o.browCol || INK; g.lineWidth = Math.max(1.2, rx * 0.55);
      const t = o.brow, side = o.side || 1; // side -1 mirrors the tilt for the other eye
      g.beginPath(); g.moveTo(x - rx * 1.05, y - ry * (1.25 + t * 0.35 * side)); g.quadraticCurveTo(x, y - ry * (1.55 + 0.05), x + rx * 1.05, y - ry * (1.25 - t * 0.35 * side)); g.stroke();
    }
    g.restore();
  }
  function mouth(g, x, y, w, h, o) {
    o = o || {};
    g.save();
    g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y + h * 0.15, x + w, y); g.quadraticCurveTo(x + w * 0.6, y + h * 1.4, x, y + h * 1.4); g.quadraticCurveTo(x - w * 0.6, y + h * 1.4, x - w, y); g.closePath();
    g.fillStyle = '#5a0f2a'; g.fill();
    g.save(); g.clip();
    g.fillStyle = '#ff6f8f'; ell(g, x + w * 0.1, y + h * 1.35, w * 0.6, h * 0.55); g.fill();
    if (o.teeth !== false) { g.fillStyle = '#fff'; g.fillRect(x - w, y - 1, w * 2, h * 0.45 + 1); }
    if (o.fangs) { g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * w * 0.55 - 1, y); g.lineTo(x + s * w * 0.55, y + h * 0.9); g.lineTo(x + s * w * 0.55 + 1.2, y); g.fill(); } }
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 1; g.stroke();
    g.restore();
  }
  function crystal(g, x, y, h, wdt, a, col) {
    g.save(); g.translate(x, y); g.rotate(a);
    const path = () => { g.beginPath(); g.moveTo(-wdt, 0); g.lineTo(-wdt, -h * 0.7); g.lineTo(0, -h); g.lineTo(wdt, -h * 0.7); g.lineTo(wdt, 0); g.closePath(); };
    path(); g.fillStyle = lg(g, -wdt, 0, wdt, 0, [[0, shade(col, -0.35)], [0.5, shade(col, -0.1)], [0.5, shade(col, 0.25)], [1, col]]); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(0, -h); g.lineTo(wdt, -h * 0.7); g.lineTo(0, -h * 0.6); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(wdt * 0.3, -h * 0.6, wdt * 0.25, h * 0.4);
    path(); g.strokeStyle = INK; g.lineWidth = 1.3; g.stroke();
    g.restore();
  }
  function noise(g, w, h, col, rnd, n, a) {
    for (let i = 0; i < n; i++) { g.fillStyle = shade(col, rnd() < 0.5 ? -a : a); const r = 0.5 + rnd() * 1.6; ell(g, rnd() * w, rnd() * h, r, r * (0.6 + rnd() * 0.4)); g.fill(); }
  }


  // ---------- procedural material textures (seamless over a 4 x 4 tile block) ----------
  function rgbOf(c) {
    if (c[0] === '#') { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    const m = c.match(/\d+/g); return [+m[0], +m[1], +m[2]];
  }
  function grid(seed, p) { const r = rng(seed), a = new Float32Array(p * p); for (let i = 0; i < a.length; i++) a[i] = r(); return a; }
  function vnoise(gd, p, x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), tx = x - xi, ty = y - yi;
    const x0 = ((xi % p) + p) % p, y0 = ((yi % p) + p) % p, x1 = (x0 + 1) % p, y1 = (y0 + 1) % p;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = gd[y0 * p + x0], b = gd[y0 * p + x1], c = gd[y1 * p + x0], d = gd[y1 * p + x1];
    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  }
  // o: base colour, cells (noise cells across the texture), oct, rough, ridge (0..1 mix), emboss, grain, lo/hi (colour range), stretch (x:y)
  function texture(N, seed, o) {
    const cells = o.cells || 16, oct = o.oct || 5, rough = o.rough || 0.5, st = o.stretch || 1;
    const grids = []; for (let k = 0; k < oct; k++) grids.push(grid(seed + k * 7919, cells << k));
    const h = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let s = 0, a = 1, t = 0;
      for (let k = 0; k < oct; k++) {
        const p = cells << k; let v = vnoise(grids[k], p, (x / N) * p, (y / N) * p * st);
        if (o.ridge) v = v * (1 - o.ridge) + (1 - Math.abs(v * 2 - 1)) * o.ridge;
        s += v * a; t += a; a *= rough;
      }
      h[y * N + x] = s / t;
    }
    const base = rgbOf(o.base), lo = rgbOf(shade(o.base, -(o.lo || 0.32))), hi = rgbOf(shade(o.base, o.hi || 0.22));
    const c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data, r = rng(seed * 3 + 1);
    const em = o.emboss || 4, gr = o.grain || 0.06, ctr = o.contrast || 1.8;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      let v = (h[i] - 0.5) * ctr + 0.5; v = v < 0 ? 0 : v > 1 ? 1 : v;
      const xm = (x + N - 1) % N, ym = (y + N - 1) % N, xp = (x + 1) % N, yp = (y + 1) % N;
      const sl = (h[ym * N + xm] - h[yp * N + xp]) * em * N / 64; // light from the top left
      const f = 1 + sl + (r() - 0.5) * gr;
      const col = v < 0.5 ? [0, 1, 2].map((k) => lo[k] + (base[k] - lo[k]) * v * 2) : [0, 1, 2].map((k) => base[k] + (hi[k] - base[k]) * (v - 0.5) * 2);
      d[i * 4] = Math.max(0, Math.min(255, col[0] * f)); d[i * 4 + 1] = Math.max(0, Math.min(255, col[1] * f)); d[i * 4 + 2] = Math.max(0, Math.min(255, col[2] * f)); d[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  const texCache = {};
  function makeTextures(P, scale, T) {
    const k = Math.min(scale, 2.6), N = Math.round(4 * T * k), key = P.id + ':' + N;
    if (texCache[key]) return texCache[key];
    const sd = P.id * 1000;
    const t = {
      k, N,
      floor: texture(N, sd + 1, { base: P.floor, cells: 6, oct: 6, rough: 0.55, emboss: 1.1, grain: 0.05, lo: 0.12, hi: 0.08, contrast: 1.25 }),
      dirt: texture(N, sd + 2, { base: P.dirt, cells: 8, oct: 5, rough: 0.55, emboss: 2.4, grain: 0.06, lo: 0.25, hi: 0.15, contrast: 1.3 }),
      stone: texture(N, sd + 3, { base: P.stone, cells: 4, oct: 6, rough: 0.52, ridge: 0.25, emboss: 3.6, grain: 0.04, lo: 0.25, hi: 0.15, contrast: 1.35 }),
      hard: texture(N, sd + 4, { base: P.hard, cells: 5, oct: 6, rough: 0.55, ridge: 0.6, emboss: 4.5, grain: 0.04, lo: 0.3, hi: 0.18, contrast: 1.4 }),
      cap: P.cap ? texture(N, sd + 5, { base: P.cap, cells: 16, oct: 4, rough: 0.6, emboss: 1.6, grain: 0.12, lo: 0.22, hi: 0.14, contrast: 1.3 }) : null,
      ember: texture(N, sd + 6, { base: '#3a3226', cells: 6, oct: 5, ridge: 0.5, emboss: 3.5, grain: 0.04, contrast: 1.3 }),
      strata: texture(N, sd + 7, { base: P.stone, cells: 3, oct: 5, rough: 0.55, emboss: 2, grain: 0.05, stretch: 5, contrast: 1.5 }),
    };
    texCache[key] = t;
    return t;
  }
  function texFor(type, tex) { return type === 1 ? tex.dirt : type === 3 ? tex.hard : type === 8 ? tex.ember : tex.stone; }
  // copy one tile's worth of a texture: v = (tx & 3) + (ty & 3) * 4
  function texTile(g, src, tex, v, x, y, w, h, T, srcH) {
    const k = tex.k, sx = (v & 3) * T * k, sy = (v >> 2) * T * k;
    g.drawImage(src, sx, sy, T * k, (srcH || T) * k, x, y, w, h);
  }

  // ---------- rock blocks: 3/4 view, top face lifted by H, front face below ----------
  const BLOCK_H = 15;
  function blockColor(type, P) {
    return type === 1 ? P.dirt : type === 3 ? P.hard : type === 6 ? P.bed : type === 8 ? '#3a3226' : P.stone;
  }
  function topTexture(g, type, P, v, T) {
    const rnd = rng(type * 977 + v * 131 + 7);
    const col = blockColor(type, P);
    if (type === 6) { // perimeter wall: reinforced concrete with a steel cap plate
      g.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 40; i++) { ell(g, rnd() * T, rnd() * T, 0.4 + rnd() * 0.6, 0.4 + rnd() * 0.5); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 0.6; g.strokeRect(3, 3, T - 6, T - 6);
      for (const [x, y] of [[5.5, 5.5], [T - 5.5, 5.5], [5.5, T - 5.5], [T - 5.5, T - 5.5]]) sphere(g, x, y, 1.1, 1.1, '#8a9098', { line: false });
      return;
    }
    if (type === 4) { // gold nuggets
      for (let i = 0; i < 4; i++) {
        const x = 6 + rnd() * 20, y = 6 + rnd() * 18, r = 2.4 + rnd() * 2;
        g.fillStyle = 'rgba(29,20,54,.3)'; ell(g, x + 0.6, y + 1, r, r * 0.8); g.fill();
        blob(g, x, y, r, rnd, 7); vol(g, x, y, r, r, '#d8a628', 1.1); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 0.5; g.stroke();
        g.fillStyle = 'rgba(255,250,220,.8)'; ell(g, x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.18, -0.5); g.fill();
      }
    }
  }
  function drawCap(g, P, T, y0, m, rnd, tex, v) { // grass/snow cap over the top face, hanging over the open front edge
    const cap = P.cap; if (!cap) return;
    const up = m & 1, dn = m & 4;
    g.save();
    g.beginPath(); g.rect(0, y0, T, T); g.clip();
    if (tex && tex.cap) texTile(g, tex.cap, tex, v, 0, y0, T, T, T);
    else { g.fillStyle = cap; g.fillRect(0, y0, T, T); }
    g.fillStyle = lg(g, 0, y0, T, y0 + T, [[0, 'rgba(255,250,210,.18)'], [1, 'rgba(20,40,10,.12)']]); g.fillRect(0, y0, T, T);
    for (let i = 0; i < 18; i++) { // short blades
      const x = rnd() * T, y = y0 + 3 + rnd() * (T - 4), h = 2 + rnd() * 2.5;
      g.strokeStyle = rnd() < 0.5 ? shade(cap, 0.32) : shade(cap, -0.22); g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 1.5, y - h); g.stroke();
    }
    g.restore();
    if (dn) { // drooping lip over the front face
      g.beginPath(); g.moveTo(0, y0 + T - 0.5);
      const n = 6;
      for (let i = 0; i < n; i++) { const x0 = (i / n) * T, x1 = ((i + 1) / n) * T, d = 2.2 + rnd() * 2.6; g.quadraticCurveTo((x0 + x1) / 2, y0 + T + d * 1.6, x1, y0 + T - 0.5); }
      g.lineTo(T, y0 + T - 3); g.lineTo(0, y0 + T - 3); g.closePath();
      g.fillStyle = shade(cap, -0.12); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.1; g.stroke();
    }
  }
  function drawBlock(g, type, P, v, m, T, tex) {
    const H = BLOCK_H, col = blockColor(type, P);
    const up = m & 1, rt = m & 2, dn = m & 4, lf = m & 8;
    const R = 7;
    const y0 = -H, y1 = dn ? T : T - H;
    const r1 = up && lf ? R : 0, r2 = up && rt ? R : 0, r3 = dn && rt ? R * 0.6 : 0, r4 = dn && lf ? R * 0.6 : 0;
    const path = () => {
      g.beginPath();
      g.moveTo(r1, y0); g.lineTo(T - r2, y0); if (r2) g.arcTo(T, y0, T, y0 + r2, r2);
      g.lineTo(T, y1 - r3); if (r3) g.arcTo(T, y1, T - r3, y1, r3);
      g.lineTo(r4, y1); if (r4) g.arcTo(0, y1, 0, y1 - r4, r4);
      g.lineTo(0, y0 + r1); if (r1) g.arcTo(0, y0, r1, y0, r1);
      g.closePath();
    };
    const rnd = rng(type * 31 + v * 7 + m);
    g.save(); path(); g.clip();
    // top face
    if (type === 6 || !tex) { g.fillStyle = lg(g, 0, y0, T * 0.4, y0 + T, [[0, shade(col, 0.18)], [1, shade(col, -0.06)]]); g.fillRect(0, y0, T, T); }
    else texTile(g, texFor(type, tex), tex, v, 0, y0, T, T, T);
    g.fillStyle = lg(g, 0, y0, T, y0 + T, [[0, 'rgba(255,245,220,.16)'], [1, 'rgba(20,10,40,.1)']]); g.fillRect(0, y0, T, T);
    g.save(); g.translate(0, y0); topTexture(g, type, P, v, T); g.restore();
        // bevel light on open edges of the top face
    if (up) { g.fillStyle = lg(g, 0, y0, 0, y0 + 5, [[0, 'rgba(255,255,255,.22)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, y0, T, 5); }
    if (lf) { g.fillStyle = lg(g, 0, 0, 4, 0, [[0, 'rgba(255,255,255,.14)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, y0, 4, T); }
    if (rt) { g.fillStyle = lg(g, T, 0, T - 5, 0, [[0, 'rgba(29,20,54,.3)'], [1, 'rgba(29,20,54,0)']]); g.fillRect(T - 5, y0, 5, T); }
    if (dn) { // front face: darker, strata, ambient occlusion at the foot
      const fy = T - H;
      if (tex && type !== 6) {
        texTile(g, type === 1 ? tex.dirt : type === 3 ? tex.hard : tex.strata, tex, v, 0, fy, T, H, T, H * 1.6);
        g.fillStyle = lg(g, 0, fy, 0, T, [[0, 'rgba(20,10,40,.22)'], [0.6, 'rgba(20,10,40,.42)'], [1, 'rgba(20,10,40,.62)']]); g.fillRect(0, fy, T, H);
      } else { g.fillStyle = lg(g, 0, fy, 0, T, [[0, shade(col, -0.18)], [0.6, shade(col, -0.36)], [1, shade(col, -0.55)]]); g.fillRect(0, fy, T, H); }
      if (type === 6) { // worn hazard band on the concrete
        g.save(); g.beginPath(); g.rect(0, fy + 4, T, 4); g.clip();
        g.fillStyle = 'rgba(200,160,40,.75)'; g.fillRect(0, fy + 4, T, 4);
        g.fillStyle = 'rgba(15,15,15,.85)'; for (let x = -T; x < T * 2; x += 8) { g.beginPath(); g.moveTo(x, fy + 8); g.lineTo(x + 4, fy + 8); g.lineTo(x + 8, fy + 4); g.lineTo(x + 4, fy + 4); g.closePath(); g.fill(); }
        g.restore();
        g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 3; i++) g.fillRect(rnd() * T, fy + 8, 0.8, 3 + rnd() * 4); // rust streaks
      } else {
        if (type === 4) for (let i = 0; i < 2; i++) { const x = 5 + rnd() * 22, y = fy + 4 + rnd() * 6; sphere(g, x, y, 1.6, 1.3, '#d8a628', { line: false }); }
        if (type === 5) for (let i = 0; i < 2; i++) { const x = 5 + rnd() * 22, y = fy + 5 + rnd() * 5; crystal(g, x, y + 3, 6, 1.6, (rnd() - 0.5) * 0.6, P.accent); }
      }
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, fy + 0.6, T, 0.8); // lit lip
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, fy - 0.5, T, 1);
    }
    g.restore();
    // ink outline along open sides only, so neighbouring blocks merge into one mass
    g.save(); path(); g.clip();
    g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 1.4; g.beginPath();
    if (up) { g.moveTo(r1 || -3, y0); g.lineTo(T - (r2 || -3), y0); }
    if (rt) { g.moveTo(T, y0 + (r2 || -3)); g.lineTo(T, y1 - (r3 || -3)); }
    if (dn) { g.moveTo(T - (r3 || -3), y1); g.lineTo(r4 || -3, y1); }
    if (lf) { g.moveTo(0, y1 - (r4 || -3)); g.lineTo(0, y0 + (r1 || -3)); }
    g.stroke();
    for (const [r, cx, cy, a0] of [[r1, r1, y0 + r1, Math.PI], [r2, T - r2, y0 + r2, Math.PI * 1.5], [r3, T - r3, y1 - r3, 0], [r4, r4, y1 - r4, Math.PI * 0.5]]) {
      if (!r) continue; g.beginPath(); g.arc(cx, cy, r, a0, a0 + Math.PI / 2); g.stroke();
    }
    g.restore();
    // things that stick out of the top face
    if (type === 5) {
      for (let i = 0; i < 3; i++) crystal(g, 7 + i * 8 + rnd() * 3, y0 + 17 + rnd() * 8, 10 + rnd() * 8, 2.8, (rnd() - 0.5) * 0.7, P.accent);
    } else if (type === 8) { // hive egg cluster in resin: the layer objective
      g.fillStyle = rg(g, 16, y0 + 18, 18, [[0, 'rgba(150,255,110,.55)'], [1, 'rgba(60,160,40,0)']]); ell(g, 16, y0 + 18, 18, 15); g.fill();
      g.fillStyle = 'rgba(70,50,30,.8)'; blob(g, 16, y0 + 20, 12, rnd, 9); g.fill();
      for (const [x, y, r] of [[9, 22, 5.2], [23, 22, 5], [16, 14, 6.4], [16, 25, 4.6]]) {
        sphere(g, x, y0 + y, r * 0.85, r, '#9a8a62', { lw: 0.5 });
        g.fillStyle = 'rgba(170,255,120,.45)'; ell(g, x, y0 + y + 1, r * 0.45, r * 0.55); g.fill();
        g.strokeStyle = 'rgba(50,30,15,.55)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x - r * 0.4, y0 + y - r * 0.5); g.quadraticCurveTo(x, y0 + y, x + r * 0.3, y0 + y + r * 0.6); g.stroke();
      }
      g.strokeStyle = 'rgba(200,190,150,.35)'; g.lineWidth = 0.4; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(4 + rnd() * 24, y0 + 8 + rnd() * 18); g.quadraticCurveTo(16, y0 + 18, 4 + rnd() * 24, y0 + 8 + rnd() * 18); g.stroke(); }
    }
  }
  function makeBlock(type, P, v, m, scale, T) {
    const tex = makeTextures(P, scale, T);
    return sprite(T, T + BLOCK_H, scale, 0, BLOCK_H, (g) => drawBlock(g, type, P, v, m, T, tex));
  }


  // ---------- floor decor (transparent overlays; the ground itself is a material texture) ----------
  function makeFloor(P, scale, T) {
    const row = [];
    for (let v = 0; v < 8; v++) {
      row.push(sprite(T, T, scale, 0, 0, (g) => {
        const rnd = rng(v * 131 + 5);
        if (v === 1) { // loose gravel
          for (let i = 0; i < 7; i++) { const x = 4 + rnd() * 24, y = 4 + rnd() * 24, r = 0.8 + rnd() * 1.4; g.fillStyle = 'rgba(0,0,0,.35)'; ell(g, x + 0.5, y + 0.7, r, r * 0.7); g.fill(); sphere(g, x, y, r, r * 0.75, shade(P.floor, rnd() < 0.5 ? -0.25 : 0.1), { line: false, spec: false, rim: 0.12 }); }
        } else if (v === 2) { // crack in the rock floor
          g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 0.9;
          g.beginPath(); g.moveTo(3, 9); g.lineTo(10, 13); g.lineTo(9, 19); g.lineTo(14, 26); g.moveTo(10, 13); g.lineTo(18, 11); g.lineTo(24, 14); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(3.5, 10); g.lineTo(10.5, 14); g.stroke();
        } else if (v === 3) { // dark puddle with a faint reflection
          ell(g, 16, 17, 9, 5.5); g.fillStyle = rg(g, 14, 15, 10, [[0, 'rgba(40,60,70,.75)'], [1, 'rgba(10,14,18,.65)']]); g.fill();
          g.strokeStyle = 'rgba(180,220,255,.25)'; g.lineWidth = 0.6; g.beginPath(); g.ellipse(14, 15.5, 5, 2.2, 0, Math.PI * 1.1, Math.PI * 1.7); g.stroke();
        } else if (v === 4) { // old bones / debris
          g.strokeStyle = '#cfc4ae'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(9, 20); g.lineTo(19, 15); g.stroke();
          for (const [x, y] of [[8.5, 19], [9.5, 21], [19.5, 14], [18.5, 16]]) sphere(g, x, y, 1, 1, '#d8ccb6', { line: false, spec: false });
          g.fillStyle = 'rgba(0,0,0,.3)'; ell(g, 14.5, 19, 6, 1.5); g.fill();
        } else if (v === 5) { // old oil stain
          ell(g, 15, 16, 8, 5.5); g.fillStyle = rg(g, 15, 16, 9, [[0, 'rgba(10,8,6,.4)'], [1, 'rgba(10,8,6,0)']]); g.fill();
        }
      }));
    }
    return [row, row];
  }

  // ---------- soldiers: seen from above, facing right (+x); origin at the body centre ----------
  function camo(g, rnd, cols, n, x0, y0, w, h) {
    for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; blob(g, x0 + rnd() * w, y0 + rnd() * h, 1.2 + rnd() * 2.4, rnd, 7); g.fill(); }
  }
  function drawSoldier(g, d, f) {
    const rnd = rng(d.id.length * 97 + 3);
    const st = f ? 1 : -1;
    // boots and legs (stride)
    for (const s of [-1, 1]) {
      const fx = s * st * 4.5, y = s * 4.6;
      capsule(g, -1, y * 0.8, fx + 1, y, 2.8, d.pants);
      box(g, fx - 1.2, y - 2.6, 7, 5.2, 2.4, d.boots, 0.9);
    }
    // backpack / tank
    if (d.tool === 'flame') {
      for (const y of [-4.2, 4.2]) { rrect(g, -15, y - 3.6, 9, 7.2, 3.6); g.fillStyle = lg(g, 0, y - 3.6, 0, y + 3.6, [[0, '#ff8a5a'], [0.4, '#c8402a'], [1, '#5a1a12']]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 0.6; g.stroke(); }
      g.strokeStyle = '#2a2a2a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-8, 3); g.quadraticCurveTo(0, 12, 8, 6); g.stroke();
    } else {
      box(g, -14, -7, 9, 14, 3, d.pack, 0.9);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-13, -1, 7, 2);
      if (d.tool === 'drone') { box(g, -13, -5, 5, 4, 1, '#3a4250', 1); g.fillStyle = '#5bd1ff'; g.fillRect(-12, -4, 1.4, 1.4); g.strokeStyle = '#555'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-10, -5); g.lineTo(-16, -10); g.stroke(); }
    }
    // torso: plate carrier over the uniform
    rrect(g, -8, -11, 15, 22, 6); vol(g, -1, 0, 9, 12, d.shirt, 0.9);
    g.save(); rrect(g, -8, -11, 15, 22, 6); g.clip(); camo(g, rnd, d.camoCols, 14, -8, -11, 15, 22); g.restore();
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 0.6; rrect(g, -8, -11, 15, 22, 6); g.stroke();
    box(g, -6, -8, 11, 16, 3, d.vest, 0.85);
    g.save(); rrect(g, -6, -8, 11, 16, 3); g.clip(); camo(g, rnd, d.camoCols.map((c) => shade(c, -0.1)), 8, -6, -8, 11, 16); g.restore();
    for (const y of [-5.5, -1.5, 2.5]) box(g, 1.2, y, 3.6, 3.4, 0.8, shade(d.vest, -0.12), 0.7); // mag pouches
    g.fillStyle = d.accent; g.fillRect(-5, -7, 3, 2); // unit patch
    for (const s of [-1, 1]) sphere(g, -1, s * 9.5, 4, 3.4, shade(d.vest, 0.05), { spec: false, rim: 0.12, lw: 0.6 }); // shoulder pads
    // arms to the weapon
    const gx = d.tool === 'drone' ? 8 : 10;
    capsule(g, 0, 9, gx, 3.5, 2.5, d.shirt);
    capsule(g, 0, -9, gx + 7, -0.5, 2.5, d.shirt);
    // weapon
    if (d.tool === 'rifle') {
      rrect(g, 2, 0.6, 26, 3.4, 1); g.fillStyle = lg(g, 0, 0.6, 0, 4, [[0, '#5a6068'], [0.4, '#2a2e34'], [1, '#121418']]); g.fill();
      box(g, 9, 3.2, 3, 4.5, 0.8, '#24282e', 0.8); // magazine
      box(g, 11, -0.9, 6.5, 2.2, 1, '#1a1c20', 1); sphere(g, 17, 0.2, 1, 1, '#7ad0ff', { line: false }); // optic
      g.fillStyle = '#0c0e10'; g.fillRect(27, 1.3, 3.2, 2);
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(3, 1.1); g.lineTo(27, 1.1); g.stroke();
    } else if (d.tool === 'drone') {
      box(g, 6, -3.5, 9, 9, 1.5, '#2a3038', 1);
      g.fillStyle = rg(g, 10.5, 1, 5, [[0, '#9ff0ff'], [1, '#1a6a9a']]); g.fillRect(7.2, -2.3, 6.6, 6.6);
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 0.4; g.strokeRect(8, -1, 2.5, 2.5); g.beginPath(); g.moveTo(11, 2); g.lineTo(13, 0); g.stroke();
      rrect(g, 3, 4.5, 14, 2.4, 1); g.fillStyle = '#25282c'; g.fill(); // carbine on the sling
    } else if (d.tool === 'flame') {
      rrect(g, 2, 0, 24, 4.4, 1.8); g.fillStyle = lg(g, 0, 0, 0, 4.4, [[0, '#9aa0a8'], [0.4, '#50555c'], [1, '#202328']]); g.fill();
      box(g, 8, -2.4, 6, 3, 1, '#7a2a1a', 0.8);
      g.fillStyle = '#ffb43a'; ell(g, 26.5, 2.2, 1.2, 1.2); g.fill();
    } else if (d.tool === 'launcher') {
      rrect(g, 2, -0.5, 20, 6, 2.5); g.fillStyle = lg(g, 0, -0.5, 0, 5.5, [[0, '#6a7058'], [0.45, '#3a3e2e'], [1, '#1a1c14']]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 0.6; g.stroke();
      ell(g, 9, 2.5, 4.2, 4.2); g.fillStyle = metal(g, 5, -2, 13, 7); g.fill(); g.stroke(); // revolver drum
      g.fillStyle = '#0a0a0a'; ell(g, 22, 2.5, 1.6, 2.4); g.fill();
    }
    sphere(g, gx, 3.5, 2.4, 2.4, d.glove, { spec: false, lw: 0.6 });
    sphere(g, gx + 7, -0.5, 2.4, 2.4, d.glove, { spec: false, lw: 0.6 });
    // helmet with night-vision mount
    sphere(g, 1, 0, 6.8, 6.4, d.helmet, { lw: 0.7, rim: 0.15 });
    g.save(); ell(g, 1, 0, 6.8, 6.4); g.clip(); camo(g, rnd, d.camoCols.map((c) => shade(c, 0.05)), 6, -6, -6, 14, 13); g.restore();
    g.fillStyle = 'rgba(255,255,255,.25)'; ell(g, -1, -2.6, 2.6, 1.3, -0.4); g.fill();
    box(g, 5.8, -1.8, 2.6, 3.6, 0.8, '#1e2126', 1);
    if (d.nvg) { sphere(g, 8.8, -1.2, 1.1, 1.1, '#3cff8a', { line: false }); sphere(g, 8.8, 1.2, 1.1, 1.1, '#3cff8a', { line: false }); }
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-5, -3.5); g.lineTo(-5, 3.5); g.stroke(); // strap
  }

  // ---------- hive creatures: seen from above, facing right ----------
  const CHITIN = '#4a2f2a';
  function leg(g, x0, y0, x1, y1, x2, y2, w, col) { capsule(g, x0, y0, x1, y1, w, col); capsule(g, x1, y1, x2, y2, w * 0.75, shade(col, -0.1)); sphere(g, x1, y1, w * 0.9, w * 0.9, shade(col, 0.1), { line: false, spec: false }); }
  function legsSet(g, n, x0, dx, spread, f, col, w) {
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const ph = ((i + (s > 0 ? 1 : 0) + f) % 2) ? 2.5 : -2.5, x = x0 + i * dx;
      leg(g, x, s * 3, x + ph * 0.6 + 2, s * spread * 0.75, x + ph + 4 - i * 2, s * spread * 1.25, w || 1.1, col);
    }
  }
  function glowEye(g, x, y, r, col) {
    g.fillStyle = rg(g, x, y, r * 2.6, [[0, col], [1, 'rgba(0,0,0,0)']]); ell(g, x, y, r * 2.6, r * 2.6); g.fill();
    sphere(g, x, y, r, r, col, { line: false, rim: 0.4 });
  }
  function carapace(g, x, y, rx, ry, col, rnd) {
    sphere(g, x, y, rx, ry, col, { lw: 0.7, rim: 0.2 });
    g.save(); ell(g, x, y, rx, ry); g.clip();
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x - rx, y); g.lineTo(x + rx, y); g.stroke();
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(0,0,0,.18)'; ell(g, x - rx * 0.6 + rnd() * rx * 1.2, y - ry * 0.7 + rnd() * ry * 1.4, 1 + rnd() * 1.5, 0.8 + rnd()); g.fill(); }
    g.restore();
  }
  function mandibles(g, x, y, s, open, col) {
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(x, y + k * s * 0.5); g.quadraticCurveTo(x + s * 1.5, y + k * s * (1 + open), x + s * 2, y + k * s * 0.15); g.quadraticCurveTo(x + s, y + k * s * 0.6, x, y + k * s * 0.1); g.closePath(); g.fillStyle = lg(g, x, 0, x + s * 2, 0, [[0, shade(col, -0.2)], [1, '#e8dcc0']]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 0.5; g.stroke(); }
  }
  function drawMite(g, f) { const r = rng(11); legsSet(g, 3, -6, 5, 10, f, '#3a2420'); carapace(g, -5, 0, 9, 7, CHITIN, r); sphere(g, 5, 0, 5.5, 5, shade(CHITIN, 0.1), { lw: 0.6 }); mandibles(g, 9, 0, 3, f ? 0.5 : 0.1, CHITIN); glowEye(g, 8, -2.2, 1, '#ff4a2a'); glowEye(g, 8, 2.2, 1, '#ff4a2a'); }
  function drawBat(g, f) {
    const sp = f ? 1 : 0.55;
    for (const s of [-1, 1]) for (const k of [0, 1]) {
      g.save(); g.translate(k ? -3 : 1, s * 2); g.rotate(s * (k ? 1.9 : 1.2) * sp + (k ? 0.3 : 0) * s);
      ell(g, 9, 0, 9, 2.8); g.fillStyle = 'rgba(200,230,255,.28)'; g.fill(); g.strokeStyle = 'rgba(220,240,255,.5)'; g.lineWidth = 0.4; g.stroke();
      g.beginPath(); g.moveTo(1, 0); g.lineTo(17, 0); g.stroke();
      g.restore();
    }
    capsule(g, -12, 0, -2, 0, 2.2, '#3a3448'); sphere(g, 1, 0, 4, 3.6, '#4a4058'); sphere(g, 5.5, 0, 3, 3, '#5a4a68', { lw: 0.6 });
    glowEye(g, 7, -1.6, 1, '#ffd23a'); glowEye(g, 7, 1.6, 1, '#ffd23a');
  }
  function drawSpit(g, f) {
    const r = rng(21), pulse = f ? 1.06 : 0.95;
    legsSet(g, 3, -4, 5, 9, f, '#2a3020');
    ell(g, -7, 0, 9 * pulse, 7.5 * pulse); g.fillStyle = rg(g, -9, -2, 11, [[0, '#e8ff9a'], [0.35, '#9cf03a'], [1, '#2a5a10']]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 0.6; g.stroke();
    g.strokeStyle = 'rgba(30,70,10,.6)'; g.lineWidth = 0.6; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-14 + r() * 4, -6 + r() * 12); g.quadraticCurveTo(-7, r() * 6 - 3, -1, -3 + r() * 6); g.stroke(); }
    carapace(g, 4, 0, 5.5, 5, '#3a4428', r); mandibles(g, 8, 0, 2.5, f ? 0.7 : 0.2, '#3a4428'); glowEye(g, 7, -2, 0.9, '#c8ff3a'); glowEye(g, 7, 2, 0.9, '#c8ff3a');
  }
  function drawPuff(g, f) {
    const r = rng(31), s = f ? 1.08 : 0.94;
    legsSet(g, 2, -2, 5, 8, f, '#4a2828');
    ell(g, -2, 0, 10 * s, 9 * s); g.fillStyle = rg(g, -4, -3, 12, [[0, '#ffd0a0'], [0.4, '#e8603a'], [1, '#5a1a12']]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 0.6; g.stroke();
    g.strokeStyle = 'rgba(120,20,20,.7)'; g.lineWidth = 0.8; for (let i = 0; i < 6; i++) { const a = i * 1.05; g.beginPath(); g.moveTo(-2, 0); g.quadraticCurveTo(-2 + Math.cos(a + 0.4) * 5, Math.sin(a + 0.4) * 5, -2 + Math.cos(a) * 9 * s, Math.sin(a) * 8 * s); g.stroke(); }
    for (let i = 0; i < 4; i++) { const x = -7 + r() * 10, y = -6 + r() * 12; sphere(g, x, y, 1.4, 1.4, '#ffe08a', { line: false }); }
    sphere(g, 8, 0, 3.6, 3.4, '#5a2a24', { lw: 0.6 }); glowEye(g, 10, -1.3, 0.8, '#ff8a3a'); glowEye(g, 10, 1.3, 0.8, '#ff8a3a');
  }
  function drawGolem(g, f) {
    const r = rng(41);
    legsSet(g, 2, -4, 8, 13, f, '#3a3a40', 2);
    for (const s of [-1, 1]) { capsule(g, 2, s * 9, 12, s * 12, 3, '#4a4a52'); sphere(g, 14, s * 12, 4.5, 4, '#5a5a64', { lw: 0.6 }); g.fillStyle = '#d8d0c0'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(16, s * 12 + k * 2); g.lineTo(21, s * 12 + k * 3); g.lineTo(17, s * 12 + k * 0.5); g.fill(); } }
    for (let i = 0; i < 3; i++) carapace(g, -9 + i * 6, 0, 7, 10 - i, shade('#5a5a66', -i * 0.05), r);
    g.strokeStyle = 'rgba(255,140,40,.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-12, -3); g.lineTo(-6, 1); g.lineTo(-1, -2); g.stroke();
    sphere(g, 9, 0, 5, 5.5, '#4a4a54', { lw: 0.6 }); glowEye(g, 12, -2, 1.1, '#ff3a2a'); glowEye(g, 12, 2, 1.1, '#ff3a2a');
  }
  function drawTusk(g, f) {
    const r = rng(51);
    legsSet(g, 3, -7, 6, 11, f, '#3a2a20', 1.4);
    carapace(g, -4, 0, 12, 9, '#6a4a2a', r);
    g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 3; i++) g.fillRect(-12 + i * 6, -8, 1.2, 16);
    sphere(g, 9, 0, 5.5, 6, '#7a5a34', { lw: 0.6 });
    g.beginPath(); g.moveTo(12, -2.4); g.quadraticCurveTo(20, -1, 24, 0); g.quadraticCurveTo(20, 1, 12, 2.4); g.closePath(); g.fillStyle = lg(g, 12, 0, 24, 0, [[0, '#a89a7a'], [1, '#f4ecd8']]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 0.5; g.stroke();
    glowEye(g, 11, -3.5, 0.9, '#ff6a2a'); glowEye(g, 11, 3.5, 0.9, '#ff6a2a');
  }
  function drawWorm(g, f) {
    const w = f ? 1.2 : -1.2;
    for (let i = 4; i >= 0; i--) sphere(g, -14 + i * 5, Math.sin(i * 1.2 + w) * 1.8, 4 + i * 0.5, 4 + i * 0.5, shade('#a86a5a', -i * 0.03), { lw: 0.6, spec: i === 4 });
    ell(g, 9, 0, 3.5, 4.5); g.fillStyle = '#2a0a0a'; g.fill();
    g.fillStyle = '#f0e6d0'; for (let k = 0; k < 8; k++) { const a = k * 0.785; g.beginPath(); g.moveTo(9 + Math.cos(a) * 3.4, Math.sin(a) * 4.3); g.lineTo(9 + Math.cos(a + 0.2) * 1.5, Math.sin(a + 0.2) * 2); g.lineTo(9 + Math.cos(a + 0.4) * 3.4, Math.sin(a + 0.4) * 4.3); g.fill(); }
  }
  function drawShroom(g, f) { // brood nurse: fleshy pod with tendrils that mends others
    const r = rng(61);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + (f ? 0.2 : 0); capsule(g, 0, 0, Math.cos(a) * 12, Math.sin(a) * 12, 1, '#5a3a5a'); }
    ell(g, 0, 0, 8.5, 8); g.fillStyle = rg(g, -2, -2, 10, [[0, '#ffb0e0'], [0.4, '#a04a90'], [1, '#3a1030']]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 0.6; g.stroke();
    for (let i = 0; i < 5; i++) sphere(g, -4 + r() * 8, -4 + r() * 8, 1.3, 1.3, f ? '#a8ffd0' : '#6adca0', { line: false });
  }
  function drawGloom(g, f) { // swarmer jelly
    const s = f ? 1.08 : 0.94;
    for (let i = 0; i < 5; i++) { const a = Math.PI * 0.75 + i * 0.12 + (f ? 0.05 : -0.05); capsule(g, -3, 0, -3 + Math.cos(a) * 9, Math.sin(a) * 9 * (i - 2) * 0.5, 0.6, 'rgba(160,120,255,.7)'); }
    ell(g, 0, 0, 7 * s, 6 * s); g.fillStyle = rg(g, -1, -2, 8, [[0, 'rgba(240,220,255,.95)'], [0.5, 'rgba(160,110,255,.85)'], [1, 'rgba(60,20,140,.8)']]); g.fill();
    g.strokeStyle = 'rgba(220,200,255,.7)'; g.lineWidth = 0.5; g.stroke();
    glowEye(g, 3, -1.6, 0.8, '#ff5aa8'); glowEye(g, 3, 1.6, 0.8, '#ff5aa8');
  }
  function drawBoss(g, f) { // hive matriarch
    const r = rng(71);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const ph = ((i + f) % 2 ? 4 : -4); leg(g, -6 + i * 9, s * 12, -2 + i * 9 + ph, s * 28, 4 + i * 8 + ph * 2, s * 40, 3, '#2a1a24'); }
    for (let i = 0; i < 4; i++) carapace(g, -42 + i * 9, 0, 13 - i, 15 - i, shade('#4a2a3a', i * 0.04), r); // abdomen
    g.fillStyle = 'rgba(255,90,170,.5)'; for (let i = 0; i < 5; i++) { ell(g, -44 + i * 7, -6 + r() * 12, 1.6, 1.6); g.fill(); }
    carapace(g, -2, 0, 20, 22, '#5a3046', r);
    for (const s of [-1, 1]) { capsule(g, 10, s * 14, 28, s * 22, 4, '#3a2030'); g.beginPath(); g.moveTo(26, s * 18); g.quadraticCurveTo(42, s * 20, 46, s * (8 + (f ? 4 : 0))); g.quadraticCurveTo(36, s * 16, 28, s * 26); g.closePath(); g.fillStyle = lg(g, 26, 0, 46, 0, [[0, '#5a3046'], [1, '#e8d8c0']]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 0.8; g.stroke(); }
    sphere(g, 20, 0, 11, 11, '#6a3a52', { lw: 0.9 });
    for (let i = 0; i < 7; i++) { const a = -Math.PI * 0.8 + i * (Math.PI * 1.6 / 6); g.beginPath(); g.moveTo(14 + Math.cos(a) * 9, Math.sin(a) * 9); g.lineTo(14 + Math.cos(a) * 17, Math.sin(a) * 17); g.lineTo(14 + Math.cos(a + 0.18) * 9, Math.sin(a + 0.18) * 9); g.closePath(); g.fillStyle = '#d8c8b0'; g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 0.5; g.stroke(); }
    mandibles(g, 29, 0, 5, f ? 0.6 : 0.2, '#5a3046');
    for (const [x, y] of [[26, -5], [26, 5], [23, -8], [23, 8]]) glowEye(g, x, y, 1.6, '#ff2d55');
  }

  const ENEMY_ART = {
    mite: { w: 36, h: 32, ox: 18, oy: 16, draw: drawMite },
    bat: { w: 44, h: 44, ox: 20, oy: 22, draw: drawBat },
    spit: { w: 38, h: 30, ox: 19, oy: 15, draw: drawSpit },
    puff: { w: 32, h: 30, ox: 16, oy: 15, draw: drawPuff },
    golem: { w: 50, h: 40, ox: 24, oy: 20, draw: drawGolem },
    tusk: { w: 50, h: 34, ox: 24, oy: 17, draw: drawTusk },
    worm: { w: 38, h: 22, ox: 22, oy: 11, draw: drawWorm },
    shroom: { w: 30, h: 30, ox: 15, oy: 15, draw: drawShroom },
    gloom: { w: 26, h: 26, ox: 13, oy: 13, draw: drawGloom },
    boss: { w: 120, h: 96, ox: 64, oy: 48, draw: drawBoss },
  };

  let grainPat = null;
  function material(c) {
    const g = c.getContext('2d');
    if (!grainPat) {
      const n = document.createElement('canvas'); n.width = n.height = 96; const ng = n.getContext('2d'), im = ng.createImageData(96, 96), r = rng(77);
      for (let i = 0; i < im.data.length; i += 4) { const v = r() < 0.5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 12 + r() * 26; }
      ng.putImageData(im, 0, 0); grainPat = n;
    }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = g.createPattern(grainPat, 'repeat'); g.fillRect(0, 0, c.width, c.height);
    g.restore();
    return c;
  }
  function makeActors(heroes, scale) {
    const out = { dwarf: {}, enemy: {}, elite: {} };
    for (const d of heroes) out.dwarf[d.id] = [0, 1].map((f) => outline(material(sprite(50, 40, scale, 18, 20, (g) => drawSoldier(g, d, f))), scale, 0.5, 'rgba(0,0,0,.7)'));
    for (const k in ENEMY_ART) {
      const a = ENEMY_ART[k];
      const raw = [0, 1].map((f) => material(sprite(a.w, a.h, scale, a.ox, a.oy, (g) => a.draw(g, f))));
      out.enemy[k] = raw.map((c) => outline(c, scale, 0.5, 'rgba(0,0,0,.75)'));
      out.elite[k] = raw.map((c) => outline(outline(c, scale, 1.1, 'rgba(255,40,60,.9)'), scale, 0.4, 'rgba(0,0,0,.8)'));
    }
    return out;
  }

  // ---------- projectiles and pickups ----------
  function rotSet(w, h, scale, draw) {
    const S = Math.ceil(Math.hypot(w, h)) + 2, out = [];
    for (let i = 0; i < 16; i++) out.push(outline(sprite(S, S, scale, S / 2, S / 2, (g) => { g.rotate((i / 16) * Math.PI * 2); draw(g); }), scale, 0.4, 'rgba(0,0,0,.7)'));
    return out;
  }
  function drone(g, size, lit) {
    const s = size;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { capsule(g, 0, 0, x * s, y * s, s * 0.12, '#2a2e34'); ell(g, x * s, y * s, s * 0.55, s * 0.55); g.fillStyle = 'rgba(200,210,220,.22)'; g.fill(); g.strokeStyle = 'rgba(220,230,240,.4)'; g.lineWidth = 0.4; g.stroke(); sphere(g, x * s, y * s, s * 0.14, s * 0.14, '#555', { line: false, spec: false }); }
    box(g, -s * 0.45, -s * 0.35, s * 0.9, s * 0.7, s * 0.2, '#3a4048', 1);
    sphere(g, s * 0.35, 0, s * 0.16, s * 0.16, lit || '#ff3a3a', { line: false });
  }
  function makeBits(scale, P) {
    const o = (c) => outline(c, scale, 0.4, 'rgba(0,0,0,.7)');
    return {
      pick: rotSet(26, 26, scale, (g) => drone(g, 8, '#3cff8a')), // strike drone
      rivet: rotSet(16, 8, scale, (g) => { g.fillStyle = lg(g, -7, 0, 7, 0, [[0, 'rgba(255,200,80,0)'], [0.7, 'rgba(255,220,120,.9)'], [1, '#fff8e0']]); g.fillRect(-7, -0.8, 14, 1.6); }),
      dyna: rotSet(12, 12, scale, (g) => { sphere(g, 0, 0, 3.4, 3.8, '#4a5a3a', { lw: 0.5 }); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-3.3, -0.4, 6.6, 0.8); box(g, -1.2, -5.5, 2.4, 2.2, 0.5, '#8a8a7a', 1); }),
      acid: o(sprite(14, 14, scale, 7, 7, (g) => { ell(g, 0, 0, 4, 4); g.fillStyle = rg(g, -1, -1, 5, [[0, '#f4ffb0'], [0.4, '#9cf03a'], [1, 'rgba(60,140,20,.5)']]); g.fill(); })),
      gem: o(sprite(14, 14, scale, 7, 7, (g) => { // energy cell
        rrect(g, -3, -5, 6, 10, 1.4); g.fillStyle = lg(g, -3, 0, 3, 0, [[0, '#0a4a7a'], [0.5, '#5be0ff'], [1, '#0a3a6a']]); g.fill(); g.strokeStyle = '#c0d0e0'; g.lineWidth = 0.6; g.stroke();
        g.fillStyle = '#c0d0e0'; g.fillRect(-1.5, -6, 3, 1.2);
      })),
      bigGem: o(sprite(18, 18, scale, 9, 9, (g) => {
        rrect(g, -4.5, -7, 9, 14, 2); g.fillStyle = lg(g, -4.5, 0, 4.5, 0, [[0, '#4a0a6a'], [0.5, '#e07aff'], [1, '#3a0a5a']]); g.fill(); g.strokeStyle = '#d0c0e0'; g.lineWidth = 0.7; g.stroke();
        g.fillStyle = '#d0c0e0'; g.fillRect(-2, -8.4, 4, 1.6);
      })),
      gold: o(sprite(14, 12, scale, 7, 6, (g) => { // credit chip
        box(g, -4.5, -3, 9, 6, 1, '#c8a040', 1.1); g.fillStyle = '#5a4010'; g.fillRect(-2.5, -1.2, 5, 0.6); g.fillRect(-2.5, 0.4, 3, 0.6);
      })),
      meat: o(sprite(16, 14, scale, 8, 7, (g) => { // medkit
        box(g, -6, -4.5, 12, 9, 1.5, '#e8e8e4', 1); g.fillStyle = '#d8282a'; g.fillRect(-1.2, -3.2, 2.4, 6.4); g.fillRect(-3.2, -1.2, 6.4, 2.4);
      })),
      moth: o(sprite(16, 16, scale, 8, 8, (g) => drone(g, 4.5, '#5bd1ff'))), // escort drone
      chest: o(sprite(30, 24, scale, 15, 14, (g) => { // supply crate
        box(g, -13, -9, 26, 18, 1.5, '#4a5a3a', 1);
        g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 0.8; g.strokeRect(-11, -7, 22, 14); g.beginPath(); g.moveTo(-11, -7); g.lineTo(11, 7); g.moveTo(11, -7); g.lineTo(-11, 7); g.stroke();
        g.fillStyle = '#e8d8a0'; g.fillRect(-4, -2.5, 8, 5); g.fillStyle = '#2a2a2a'; g.fillRect(-3, -1, 6, 0.7); g.fillRect(-3, 0.6, 4, 0.7);
      })),
      mine: o(sprite(12, 12, scale, 6, 6, (g) => { sphere(g, 0, 0, 4.4, 4.4, '#4a4e40', { lw: 0.5 }); sphere(g, 0, 0, 1.2, 1.2, '#ff3a2a', { line: false }); })),
    };
  }

  // ---------- UI icons: realistic gear on a dark plate (64x64 design space) ----------
  const STEEL = '#8a929c', DARK = '#2a2f36', OLIVE = '#4f5a3a', AMBER = '#ffb02e';
  function rifle(g, x, y, s, a) { // side view assault rifle
    g.save(); g.translate(x, y); g.rotate(a || 0); g.scale(s, s);
    box(g, -26, -3, 40, 7, 1.5, DARK, 1); // receiver
    box(g, 12, -1.6, 16, 3.2, 1, '#1d2126', 1); // barrel
    box(g, -38, -2, 13, 9, 2, '#3a3226', 1); // stock
    box(g, -8, 4, 6, 12, 1.5, '#1d2126', 1); g.save(); g.translate(-12, 4); g.rotate(0.25); box(g, 0, 0, 5, 13, 1.5, '#2c2f33', 1); g.restore(); // mag + grip
    box(g, -18, -8, 16, 4, 1, '#1d2126', 1); sphere(g, -6, -6, 2, 2, '#3a8aff', { line: false }); // optic
    g.restore();
  }
  const ICONS = {
    pick: (g) => { g.translate(32, 32); drone(g, 13, '#3cff8a'); },
    rivet: (g) => { rifle(g, 34, 34, 0.95, -0.35); g.fillStyle = 'rgba(255,200,80,.9)'; g.save(); g.translate(56, 18); g.rotate(-0.35); g.fillRect(-2, -1, 10, 2); g.restore(); },
    flame: (g) => {
      g.fillStyle = rg(g, 44, 26, 22, [[0, '#fff3c0'], [0.35, '#ffb02e'], [0.7, 'rgba(230,80,20,.8)'], [1, 'rgba(120,20,0,0)']]); ell(g, 44, 26, 22, 16, -0.6); g.fill();
      g.save(); g.translate(26, 40); g.rotate(-0.6); box(g, -16, -4, 30, 8, 2, '#4a4f3a', 1); box(g, 12, -2, 10, 4, 1, '#1d2126', 1); g.restore();
      box(g, 6, 44, 12, 16, 4, '#8a2a1a', 1);
    },
    wisp: (g) => { g.save(); g.translate(20, 22); drone(g, 7, '#5bd1ff'); g.restore(); g.save(); g.translate(44, 42); drone(g, 7, '#5bd1ff'); g.restore(); g.strokeStyle = 'rgba(91,209,255,.5)'; g.lineWidth = 2; g.setLineDash([3, 4]); g.beginPath(); g.arc(32, 32, 24, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); },
    dyna: (g) => { sphere(g, 30, 36, 15, 17, OLIVE, { lw: 1.2 }); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(16, 36 + i * 6); g.lineTo(44, 36 + i * 6); g.stroke(); } box(g, 24, 12, 12, 8, 2, STEEL, 1); g.strokeStyle = STEEL; g.lineWidth = 2.5; g.beginPath(); g.arc(44, 16, 7, Math.PI, Math.PI * 2.2); g.stroke(); },
    quake: (g) => { for (let i = 3; i > 0; i--) { g.strokeStyle = 'rgba(120,200,255,' + (0.25 * i) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(32, 34, 8 + i * 7, 0, Math.PI * 2); g.stroke(); } sphere(g, 32, 34, 8, 8, '#4a5560', { lw: 1 }); sphere(g, 32, 34, 3, 3, '#9fe0ff', { line: false }); },
    bolt: (g) => { rifle(g, 30, 40, 0.8, -0.35); g.strokeStyle = '#9fe0ff'; g.lineWidth = 2.5; g.shadowColor = '#5bd1ff'; g.shadowBlur = 6; g.beginPath(); g.moveTo(44, 24); g.lineTo(50, 16); g.lineTo(47, 14); g.lineTo(58, 4); g.stroke(); g.shadowBlur = 0; },
    spikes: (g) => { sphere(g, 32, 36, 18, 10, '#4a4e40', { lw: 1.2 }); box(g, 22, 22, 20, 8, 3, '#3a3e34', 1); sphere(g, 32, 24, 3, 3, '#ff3a2a', { line: false }); g.fillStyle = '#ffcc33'; g.fillRect(18, 38, 28, 3); },
    crit: (g) => { g.strokeStyle = '#ff3a2a'; g.lineWidth = 2.5; g.beginPath(); g.arc(32, 32, 18, 0, Math.PI * 2); g.stroke(); for (const [a, b, c, d] of [[32, 6, 32, 20], [32, 44, 32, 58], [6, 32, 20, 32], [44, 32, 58, 32]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } sphere(g, 32, 32, 3, 3, '#ff3a2a', { line: false }); },
    armor: (g) => { g.beginPath(); g.moveTo(14, 12); g.lineTo(50, 12); g.lineTo(52, 40); g.quadraticCurveTo(32, 60, 12, 40); g.closePath(); g.fillStyle = lg(g, 12, 0, 52, 0, [[0, '#3a4030'], [0.5, '#6a7454'], [1, '#2e3426']]); g.fill(); g.strokeStyle = '#1a1d16'; g.lineWidth = 2; g.stroke(); box(g, 20, 20, 24, 18, 3, '#c8c0b0', 1); },
    beard: (g) => { g.save(); g.translate(32, 32); g.rotate(-0.7); box(g, -6, -22, 12, 34, 3, '#d8dde2', 1); g.fillStyle = '#d8282a'; g.fillRect(-6, -6, 12, 10); box(g, -2, 12, 4, 10, 1, STEEL, 1); g.fillStyle = '#ccc'; g.fillRect(-0.5, 22, 1, 8); g.restore(); },
    boots: (g) => { g.beginPath(); g.moveTo(16, 8); g.lineTo(34, 8); g.lineTo(36, 38); g.lineTo(54, 44); g.lineTo(54, 54); g.lineTo(14, 54); g.closePath(); g.fillStyle = lg(g, 14, 0, 54, 0, [[0, '#3a3024'], [1, '#5a4a36']]); g.fill(); g.strokeStyle = '#1a140e'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#1a1a1a'; g.fillRect(14, 50, 40, 5); g.strokeStyle = '#8a7a60'; g.lineWidth = 1.5; for (let y = 14; y < 38; y += 6) { g.beginPath(); g.moveTo(20, y); g.lineTo(30, y + 2); g.stroke(); } },
    hone: (g) => { box(g, 12, 22, 40, 24, 3, '#c8a868', 1); g.fillStyle = '#5a4020'; g.fillRect(16, 30, 32, 3); box(g, 26, 14, 12, 10, 2, DARK, 1); g.strokeStyle = '#d8282a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(32, 14); g.quadraticCurveTo(40, 4, 50, 8); g.stroke(); sphere(g, 36, 18, 2, 2, '#ff3a2a', { line: false }); },
    magnet: (g) => { box(g, 14, 8, 36, 48, 5, DARK, 1); g.fillStyle = '#0a1a14'; rrect(g, 18, 12, 28, 26, 3); g.fill(); g.strokeStyle = 'rgba(60,255,140,.5)'; g.lineWidth = 1; for (const r of [6, 11]) { g.beginPath(); g.arc(32, 25, r, 0, Math.PI * 2); g.stroke(); } g.fillStyle = '#3cff8a'; g.beginPath(); g.moveTo(32, 25); g.arc(32, 25, 12, -1.2, -0.5); g.closePath(); g.fill(); sphere(g, 38, 20, 1.6, 1.6, '#c8ffd8', { line: false }); box(g, 22, 44, 20, 6, 2, '#3a4048', 1); },
    might: (g) => { for (let i = 0; i < 3; i++) { const x = 18 + i * 14; box(g, x - 4, 24, 8, 30, 1.5, '#c89a3a', 1); g.beginPath(); g.moveTo(x - 4, 24); g.quadraticCurveTo(x - 4, 10, x, 6); g.quadraticCurveTo(x + 4, 10, x + 4, 24); g.closePath(); g.fillStyle = lg(g, x - 4, 0, x + 4, 0, [[0, '#3a3a3a'], [0.5, '#9aa0a8'], [1, '#2a2a2a']]); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 1; g.stroke(); } },
    gear: (g) => { g.save(); g.translate(30, 34); g.rotate(0.3); box(g, -8, -22, 16, 40, 2, '#2c2f33', 1); for (let i = 0; i < 5; i++) { g.fillStyle = '#c89a3a'; g.fillRect(-5, -20 + i * 4, 10, 2.5); } g.restore(); g.strokeStyle = AMBER; g.lineWidth = 3; g.beginPath(); g.arc(46, 20, 9, -0.5, Math.PI * 1.3); g.stroke(); g.fillStyle = AMBER; g.beginPath(); g.moveTo(52, 8); g.lineTo(56, 18); g.lineTo(46, 16); g.closePath(); g.fill(); },
    regen: (g) => { box(g, 10, 14, 44, 38, 5, '#e8e8e4', 1); g.fillStyle = '#d8282a'; g.fillRect(28, 20, 8, 26); g.fillRect(19, 29, 26, 8); box(g, 24, 8, 16, 7, 2, '#9aa0a8', 1); },
    greed: (g) => { box(g, 8, 18, 48, 34, 3, OLIVE, 1); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1.5; g.strokeRect(12, 22, 40, 26); g.fillStyle = '#e8d8a0'; g.fillRect(24, 30, 16, 10); g.fillStyle = '#2a2a2a'; g.fillRect(26, 33, 12, 1.5); g.fillRect(26, 36, 8, 1.5); },
    reroll: (g) => { g.strokeStyle = AMBER; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 17, 0.3, Math.PI * 1.6); g.stroke(); g.fillStyle = AMBER; g.beginPath(); g.moveTo(40, 6); g.lineTo(48, 20); g.lineTo(32, 20); g.closePath(); g.fill(); g.beginPath(); g.arc(32, 32, 17, Math.PI * 1.3 + 1.5, Math.PI * 2.25); g.stroke(); },
    heal: (g) => { ICONS.regen(g); },
    ember: (g) => { // hive egg
      g.fillStyle = rg(g, 32, 36, 26, [[0, 'rgba(160,255,120,.45)'], [1, 'rgba(60,140,40,0)']]); ell(g, 32, 36, 26, 24); g.fill();
      for (const [x, y, r] of [[22, 40, 10], [42, 40, 10], [32, 28, 13]]) { sphere(g, x, y, r * 0.85, r, '#8a7a5a', { lw: 1 }); g.fillStyle = 'rgba(150,255,110,.35)'; ell(g, x, y + 2, r * 0.5, r * 0.6); g.fill(); g.strokeStyle = 'rgba(60,40,20,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - r * 0.4, y - r * 0.5); g.quadraticCurveTo(x, y, x + r * 0.3, y + r * 0.6); g.stroke(); }
    },
    lift: (g) => { box(g, 10, 6, 44, 52, 3, '#3a4048', 1); g.fillStyle = '#1a1d22'; g.fillRect(16, 12, 32, 40); g.strokeStyle = '#ffcc33'; g.lineWidth = 2; g.strokeRect(16, 12, 32, 40); g.fillStyle = '#3cff8a'; g.beginPath(); g.moveTo(32, 18); g.lineTo(42, 30); g.lineTo(22, 30); g.closePath(); g.fill(); g.fillRect(28, 30, 8, 14); },
    gold: (g) => { g.save(); g.translate(32, 32); g.rotate(-0.2); box(g, -20, -13, 40, 26, 3, '#c8a040', 1.2); g.fillStyle = '#3a2a08'; g.fillRect(-14, -6, 12, 9); g.fillStyle = '#e8d090'; g.fillRect(-13, -5, 10, 7); g.fillStyle = 'rgba(60,40,10,.6)'; g.fillRect(4, -6, 12, 2); g.fillRect(4, -1, 9, 2); g.fillRect(4, 4, 12, 2); g.restore(); },
    trophy: (g) => { g.beginPath(); g.moveTo(32, 6); g.lineTo(38, 22); g.lineTo(56, 22); g.lineTo(42, 32); g.lineTo(48, 50); g.lineTo(32, 40); g.lineTo(16, 50); g.lineTo(22, 32); g.lineTo(8, 22); g.lineTo(26, 22); g.closePath(); g.fillStyle = lg(g, 8, 0, 56, 60, [[0, '#ffe08a'], [0.5, '#c89a3a'], [1, '#7a5a1a']]); g.fill(); g.strokeStyle = '#3a2a08'; g.lineWidth = 1.5; g.stroke(); },
  };
  const iconCache = {};
  function icon(name) {
    if (iconCache[name]) return iconCache[name];
    const sc = 2;
    const raw = document.createElement('canvas'); raw.width = raw.height = 64 * sc;
    const g = raw.getContext('2d'); g.scale(sc, sc); g.lineCap = 'round'; g.lineJoin = 'round';
    g.translate(32, 32); g.scale(0.86, 0.86); g.translate(-32, -32);
    (ICONS[name] || ICONS.gold)(g);
    const c = outline(raw, sc, 1.2, 'rgba(0,0,0,.85)');
    iconCache[name] = c.toDataURL();
    return iconCache[name];
  }
  const portraitCache = {};
  function dwarfPortrait(d) { // top-down soldier, turned to face up, on a dark tactical tile
    if (portraitCache[d.id]) return portraitCache[d.id];
    const sc = 4, c = document.createElement('canvas'); c.width = c.height = 48 * sc;
    const g = c.getContext('2d'); g.scale(sc, sc);
    g.fillStyle = rg(g, 24, 24, 30, [[0, '#2c343c'], [1, '#0d1116']]); g.fillRect(0, 0, 48, 48);
    g.strokeStyle = 'rgba(255,176,46,.18)'; g.lineWidth = 0.4; for (let i = 6; i < 48; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 48); g.moveTo(0, i); g.lineTo(48, i); g.stroke(); }
    const s = outline(material(sprite(50, 40, sc, 18, 20, (q) => drawSoldier(q, d, 0))), sc, 0.5, 'rgba(0,0,0,.7)');
    g.save(); g.translate(24, 27); g.rotate(-Math.PI / 2); g.scale(1.05, 1.05); g.drawImage(s, -18, -20, 50, 40); g.restore();
    portraitCache[d.id] = c.toDataURL();
    return portraitCache[d.id];
  }

  root.GD_ART = { INK, BLOCK_H, makeTextures, texTile, rng, shade, sprite, outline, ball, ell, makeFloor, makeBlock, makeActors, makeBits, icon, dwarfPortrait, ENEMY_ART, drawHero: drawSoldier, drawSoldier, material };
})(this);
