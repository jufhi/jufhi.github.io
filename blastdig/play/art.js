/* Blastdig: all art is drawn in code — bright, chunky cartoon shapes with thick ink outlines.
   Sprites are drawn once at screen resolution into canvases and reused. */
(function (root) {
  'use strict';

  const INK = '#1d1436';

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
  const SEMI = 'rgba(29,20,54,.6)';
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
      ember: texture(N, sd + 6, { base: '#5a2a4a', cells: 6, oct: 5, ridge: 0.5, emboss: 3.5, grain: 0.04, contrast: 1.3 }),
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

  // ---------- arena floor (32 x 32) ----------
  function makeFloor(P, scale, T) {
    const out = [];
    for (let shadeI = 0; shadeI < 2; shadeI++) {
      const row = [];
      const base = shadeI ? P.floor2 : P.floor;
      for (let v = 0; v < 8; v++) {
        row.push(sprite(T, T, scale, 0, 0, (g) => {
          const rnd = rng(v * 131 + shadeI * 17 + 5);
          // decor only: the ground itself comes from the material texture
          if (v === 1 || v === 5) { // grass tuft with blades
            const x = 8 + rnd() * 14, y = 14 + rnd() * 10;
            g.fillStyle = 'rgba(29,20,54,.18)'; ell(g, x, y + 1.5, 6, 1.8); g.fill();
            for (let k = 0; k < 7; k++) {
              const bx = x - 5 + k * 1.7, h = 4 + rnd() * 5, lean = (k - 3) * 0.6;
              g.beginPath(); g.moveTo(bx - 1, y + 1); g.quadraticCurveTo(bx + lean * 0.4, y - h * 0.5, bx + lean, y - h); g.quadraticCurveTo(bx + lean * 0.3 + 0.8, y - h * 0.4, bx + 1.2, y + 1); g.closePath();
              g.fillStyle = lg(g, 0, y - h, 0, y + 1, [[0, shade(P.deco, 0.35)], [1, shade(P.deco, -0.35)]]); g.fill();
              g.strokeStyle = 'rgba(29,20,54,.55)'; g.lineWidth = 0.5; g.stroke();
            }
          } else if (v === 2) { // pebbles
            for (let i = 0; i < 3; i++) { const x = 6 + rnd() * 20, y = 6 + rnd() * 20, r = 1.5 + rnd() * 1.6; g.fillStyle = 'rgba(29,20,54,.2)'; ell(g, x + 0.5, y + 1, r, r * 0.6); g.fill(); sphere(g, x, y, r, r * 0.75, shade(base, -0.2), { lw: 0.5, rim: 0.1 }); }
          } else if (v === 3) { // flowers
            for (let i = 0; i < 2; i++) {
              const x = 7 + rnd() * 18, y = 7 + rnd() * 18;
              g.strokeStyle = shade(P.deco, -0.3); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 0.5, y + 4); g.stroke();
              for (let k = 0; k < 5; k++) { const a = k * 1.2566; sphere(g, x + Math.cos(a) * 1.9, y + Math.sin(a) * 1.9, 1.5, 1.5, P.flower, { spec: false, lw: 0.5, rim: 0.15 }); }
              sphere(g, x, y, 1.2, 1.2, '#ffe14d', { spec: false, lw: 0.5 });
            }
          } else if (v === 4) { // crack
            g.strokeStyle = shade(base, -0.3); g.lineWidth = 1;
            g.beginPath(); g.moveTo(6, 8); g.lineTo(11, 12); g.lineTo(10, 17); g.moveTo(11, 12); g.lineTo(17, 11); g.stroke();
            g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(6.5, 9); g.lineTo(11.5, 13); g.stroke();
          }
        }));
      }
      out.push(row);
    }
    return out;
  }

  // ---------- rock blocks: 3/4 view, top face lifted by H, front face below ----------
  const BLOCK_H = 15;
  function blockColor(type, P) {
    return type === 1 ? P.dirt : type === 3 ? P.hard : type === 6 ? P.bed : type === 8 ? '#5a2a5a' : P.stone;
  }
  function topTexture(g, type, P, v, T) {
    const rnd = rng(type * 977 + v * 131 + 7);
    const col = blockColor(type, P);
    if (type === 6) { // arena wall: riveted metal-and-stone slab
      box(g, 2.5, 2.5, T - 5, T - 5, 4, shade(col, 0.12));
      for (const [x, y] of [[6.5, 6.5], [T - 6.5, 6.5], [6.5, T - 6.5], [T - 6.5, T - 6.5]]) sphere(g, x, y, 1.6, 1.6, '#b8c0d8', { lw: 0.5 });
      return;
    }
    if (type === 4) { // gold nuggets
      for (let i = 0; i < 4; i++) {
        const x = 6 + rnd() * 20, y = 6 + rnd() * 18, r = 2.4 + rnd() * 2;
        g.fillStyle = 'rgba(29,20,54,.3)'; ell(g, x + 0.6, y + 1, r, r * 0.8); g.fill();
        blob(g, x, y, r, rnd, 7); vol(g, x, y, r, r, '#ffc61a', 1.1); g.strokeStyle = INK; g.lineWidth = 0.9; g.stroke();
        g.fillStyle = '#fffbe0'; ell(g, x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.18, -0.5); g.fill();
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
    const capped = P.cap && type === 1;
    if (capped) drawCap(g, P, T, y0, m, rnd, tex, v);
    // bevel light on open edges of the top face
    if (up) { g.fillStyle = lg(g, 0, y0, 0, y0 + 5, [[0, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, y0, T, 5); }
    if (lf) { g.fillStyle = lg(g, 0, 0, 4, 0, [[0, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, y0, 4, T); }
    if (rt) { g.fillStyle = lg(g, T, 0, T - 5, 0, [[0, 'rgba(29,20,54,.3)'], [1, 'rgba(29,20,54,0)']]); g.fillRect(T - 5, y0, 5, T); }
    if (dn) { // front face: darker, strata, ambient occlusion at the foot
      const fy = T - H;
      if (tex && type !== 6) {
        texTile(g, type === 1 ? tex.dirt : type === 3 ? tex.hard : tex.strata, tex, v, 0, fy, T, H, T, H * 1.6);
        g.fillStyle = lg(g, 0, fy, 0, T, [[0, 'rgba(20,10,40,.22)'], [0.6, 'rgba(20,10,40,.42)'], [1, 'rgba(20,10,40,.62)']]); g.fillRect(0, fy, T, H);
      } else { g.fillStyle = lg(g, 0, fy, 0, T, [[0, shade(col, -0.18)], [0.6, shade(col, -0.36)], [1, shade(col, -0.55)]]); g.fillRect(0, fy, T, H); }
      if (type === 6) { // hazard stripes on the arena wall
        g.save(); g.beginPath(); g.rect(0, fy + 3.5, T, H - 7); g.clip();
        g.fillStyle = '#ffcc33'; g.fillRect(0, fy + 3.5, T, H - 7);
        g.fillStyle = INK; for (let x = -T; x < T * 2; x += 9) { g.beginPath(); g.moveTo(x, fy + H); g.lineTo(x + 4.5, fy + H); g.lineTo(x + 4.5 + H, fy); g.lineTo(x + H, fy); g.closePath(); g.fill(); }
        g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, fy + 3.5, T, 1.2);
        g.restore();
      } else {
        if (type === 4) for (let i = 0; i < 2; i++) { const x = 5 + rnd() * 22, y = fy + 4 + rnd() * 6; sphere(g, x, y, 1.8, 1.5, '#ffc61a', { lw: 0.6 }); }
        if (type === 5) for (let i = 0; i < 2; i++) { const x = 5 + rnd() * 22, y = fy + 5 + rnd() * 5; crystal(g, x, y + 3, 6, 1.6, (rnd() - 0.5) * 0.6, P.accent); }
      }
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, fy + 0.8, T, 1.2); // lit lip
      g.fillStyle = INK; g.fillRect(0, fy - 0.9, T, 1.8);
    }
    g.restore();
    // ink outline along open sides only, so neighbouring blocks merge into one mass
    g.save(); path(); g.clip();
    g.strokeStyle = 'rgba(29,20,54,.9)'; g.lineWidth = 3.4; g.beginPath();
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
    } else if (type === 8) { // ember crystal: the layer objective
      g.fillStyle = rg(g, 16, y0 + 16, 17, [[0, 'rgba(255,200,80,.7)'], [1, 'rgba(255,120,40,0)']]); ell(g, 16, y0 + 16, 17, 13); g.fill();
      crystal(g, 9, y0 + 25, 14, 3.6, -0.42, '#ff7a2a');
      crystal(g, 23, y0 + 25, 13, 3.4, 0.44, '#ff7a2a');
      crystal(g, 16, y0 + 27, 21, 4.6, 0.02, '#ffb43a');
    } else if (P.cap && type === 1 && up && rnd() < 0.35) { // a bush or snow lump on some caps
      const x = 9 + rnd() * 14, y = y0 + 12 + rnd() * 8;
      for (const [dx, dy, r] of [[-4, 1, 4.2], [4, 1, 4], [0, -2.5, 5]]) sphere(g, x + dx, y + dy, r, r * 0.9, shade(P.cap, -0.05), { lw: 0.9, rim: 0.2 });
      if (P.berry) for (const [dx, dy] of [[-3, -1], [2, -4], [4, 1]]) sphere(g, x + dx, y + dy, 1.1, 1.1, P.berry, { lw: 0.5 });
    }
  }
  function makeBlock(type, P, v, m, scale, T) {
    const tex = makeTextures(P, scale, T);
    return sprite(T, T + BLOCK_H, scale, 0, BLOCK_H, (g) => drawBlock(g, type, P, v, m, T, tex));
  }

  // ---------- heroes (all original, 3/4 front view turned to the right; origin at the body centre) ----------
  function drawHero(g, d, f) {
    const sw = f ? 1.8 : -1.8, bob = f ? -0.8 : 0;
    // back arm
    capsule(g, -8.5, -3 + bob, -11 - sw * 1.2, 4 + bob, 2.9, shade(d.shirt, -0.12));
    sphere(g, -11 - sw * 1.2, 5.5 + bob, 3, 3, d.glove || d.skin, { lw: 0.8 });
    // legs and shoes
    for (const s of [-1, 1]) {
      const x = s * 4 + (s === -1 ? sw : -sw) * 1.4;
      capsule(g, x, 6 + bob, x, 13.5, 3.3, d.pants);
      rrect(g, x - 4.6, 13, 10, 6, 3); g.fillStyle = lg(g, 0, 13, 0, 19, [[0, shade(d.boots, 0.35)], [0.6, d.boots], [1, shade(d.boots, -0.3)]]); g.fill();
      g.strokeStyle = SEMI; g.lineWidth = 0.8; g.stroke();
      g.fillStyle = '#f4f1ff'; rrect(g, x - 4.6, 17, 10, 2.2, 1.1); g.fill(); g.stroke(); // rubber sole
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x - 1, 14.2); g.lineTo(x + 2, 14.2); g.moveTo(x - 1, 15.6); g.lineTo(x + 2, 15.6); g.stroke(); // laces
      g.fillStyle = 'rgba(255,255,255,.55)'; ell(g, x - 2, 14.3, 1.6, 0.8, -0.2); g.fill();
    }
    // torso
    const tx = -10, ty = -8 + bob;
    g.beginPath(); g.moveTo(tx + 3, ty); g.lineTo(tx + 17, ty); g.quadraticCurveTo(tx + 21, ty + 1, tx + 20.5, ty + 7); g.lineTo(tx + 20, ty + 13); g.quadraticCurveTo(tx + 19.5, ty + 16, tx + 16, ty + 16); g.lineTo(tx + 4, ty + 16); g.quadraticCurveTo(tx + 0.5, ty + 16, tx, ty + 13); g.lineTo(tx - 0.5, ty + 7); g.quadraticCurveTo(tx - 1, ty + 1, tx + 3, ty); g.closePath();
    vol(g, 0, ty + 6, 12, 10, d.shirt); g.strokeStyle = SEMI; g.lineWidth = 0.9; g.stroke();
    g.save(); g.clip();
    if (d.overalls) { // bib with straps
      box(g, -6, ty + 5, 12, 12, 2.5, d.pants, 0.8);
      g.fillStyle = shade(d.pants, -0.2); g.fillRect(-7, ty, 2.6, 7); g.fillRect(4.4, ty, 2.6, 7);
      for (const x of [-4.2, 4.2]) sphere(g, x, ty + 6, 1.1, 1.1, '#ffd23a', { lw: 0.5 });
      g.fillStyle = shade(d.pants, -0.25); rrect(g, -2.5, ty + 8.5, 5, 3.5, 1); g.fill(); // pocket
    } else {
      g.fillStyle = shade(d.shirt, -0.25); g.beginPath(); g.moveTo(-3.5, ty); g.lineTo(0.5, ty + 4.5); g.lineTo(4.5, ty); g.closePath(); g.fill(); // collar shadow
      g.fillStyle = d.trim; g.beginPath(); g.moveTo(-4, ty - 0.5); g.lineTo(0.5, ty + 3.5); g.lineTo(5, ty - 0.5); g.lineTo(3.5, ty - 0.5); g.lineTo(0.5, ty + 2); g.lineTo(-2.5, ty - 0.5); g.closePath(); g.fill();
    }
    // belt
    g.fillStyle = lg(g, 0, ty + 11, 0, ty + 14, [[0, shade(d.belt || '#5a3a2a', 0.3)], [1, shade(d.belt || '#5a3a2a', -0.3)]]); g.fillRect(-12, ty + 11, 24, 3.2);
    g.restore();
    box(g, -2, ty + 10.6, 4.4, 4, 1, '#ffd23a', 1.2);
    if (d.badge) sphere(g, 6, ty + 4, 2, 2, d.badge, { lw: 0.6 });
    // head
    const hx = 1, hy = -18 + bob;
    sphere(g, hx - 11.6, hy + 1, 2.8, 3.4, d.skin, { lw: 0.8, spec: false }); // ear
    ell(g, hx, hy, 12.8, 12.2);
    g.fillStyle = rg(g, hx - 4, hy - 5, 18, [[0, shade(d.skin, 0.28)], [0.55, d.skin], [1, shade(d.skin, -0.28)]]); g.fill();
    g.strokeStyle = SEMI; g.lineWidth = 0.9; g.stroke();
    g.save(); ell(g, hx, hy, 12.8, 12.2); g.clip();
    g.fillStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(hx, hy, 11.8, 11.2, 0, Math.PI * 0.15, Math.PI * 0.7); g.stroke();
    g.restore();
    // face
    g.fillStyle = 'rgba(255,80,110,.32)'; ell(g, hx - 3.5, hy + 4.5, 2.6, 1.6); g.fill(); ell(g, hx + 9.5, hy + 4, 2, 1.5); g.fill();
    const mood = d.mood || 0;
    eye(g, hx + 0.2, hy - 0.5, 3.2, 4, { iris: d.eye, brow: mood, side: -1, browCol: d.browCol });
    eye(g, hx + 7.6, hy - 0.6, 2.9, 3.8, { iris: d.eye, brow: mood, side: 1, browCol: d.browCol });
    sphere(g, hx + 5, hy + 3.2, 1.6, 1.3, shade(d.skin, -0.06), { lw: 0.7, spec: false, rim: 0.3 }); // nose
    mouth(g, hx + 4.4, hy + 5.4, 4.2, 2.9, { teeth: true });
    if (d.freckles) { g.fillStyle = shade(d.skin, -0.3); for (const [x, y] of [[-3, 3], [-1.6, 3.8], [9, 3], [10.2, 3.6]]) { ell(g, hx + x, hy + y, 0.45, 0.45); g.fill(); } }
    // headgear
    if (d.hat === 'helmet') {
      g.beginPath(); g.moveTo(hx - 13, hy - 3); g.quadraticCurveTo(hx - 13, hy - 16, hx, hy - 16.5); g.quadraticCurveTo(hx + 13, hy - 16, hx + 13, hy - 3); g.closePath();
      vol(g, hx, hy - 9, 13, 8, d.hatCol); g.strokeStyle = SEMI; g.lineWidth = 0.9; g.stroke();
      g.fillStyle = shade(d.hatCol, -0.2); g.fillRect(hx - 1, hy - 16, 2, 13); // ridge
      g.fillStyle = 'rgba(255,255,255,.55)'; ell(g, hx - 6, hy - 11.5, 3.6, 1.6, -0.6); g.fill();
      rrect(g, hx - 15, hy - 4.6, 30, 3.8, 1.9); g.fillStyle = lg(g, 0, hy - 4.6, 0, hy - 0.8, [[0, shade(d.hatCol, 0.2)], [1, shade(d.hatCol, -0.35)]]); g.fill(); g.strokeStyle = SEMI; g.stroke();
      box(g, hx + 5.5, hy - 14.5, 6.5, 6, 2, '#dfe7f2');
      sphere(g, hx + 10.2, hy - 11.5, 2.6, 2.6, '#fff59a', { lw: 0.8 });
      g.fillStyle = 'rgba(255,250,170,.35)'; ell(g, hx + 13, hy - 11.5, 4, 3.4); g.fill();
    } else if (d.hat === 'goggles') {
      // pigtails
      for (const [x, y, r] of [[-13.5, 0, 4.6], [-12, 7, 3.6]]) sphere(g, hx + x, hy + y, r, r * 1.1, d.hair, { lw: 0.9 });
      g.beginPath(); g.moveTo(hx - 13, hy + 1); g.quadraticCurveTo(hx - 14, hy - 14, hx, hy - 13.5); g.quadraticCurveTo(hx + 13, hy - 14, hx + 13, hy - 2); g.quadraticCurveTo(hx + 6, hy - 9, hx - 2, hy - 7); g.quadraticCurveTo(hx - 8, hy - 6, hx - 10, hy + 2); g.closePath();
      vol(g, hx, hy - 8, 13, 8, d.hair); g.strokeStyle = SEMI; g.lineWidth = 0.9; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(hx - 7, hy - 9); g.quadraticCurveTo(hx - 2, hy - 12.5, hx + 4, hy - 11.5); g.stroke();
      rrect(g, hx - 12, hy - 11.5, 25, 3.4, 1.7); g.fillStyle = '#3c3f52'; g.fill();
      for (const x of [hx + 0.5, hx + 8]) {
        ell(g, x, hy - 10.5, 3.8, 3.2); g.fillStyle = metal(g, x - 4, hy - 14, x + 4, hy - 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.9; g.stroke();
        ell(g, x, hy - 10.5, 2.7, 2.2); g.fillStyle = rg(g, x - 1, hy - 11.5, 3.2, [[0, '#d6fbff'], [0.5, '#5bd1ff'], [1, '#1a6fb0']]); g.fill();
        g.fillStyle = '#fff'; ell(g, x - 1, hy - 11.3, 0.9, 0.6); g.fill();
      }
    } else if (d.hat === 'bandana') {
      g.beginPath(); g.moveTo(hx - 13, hy - 1); g.quadraticCurveTo(hx - 13, hy - 14, hx, hy - 14); g.quadraticCurveTo(hx + 13, hy - 14, hx + 13, hy - 1); g.lineTo(hx + 12, hy - 5); g.quadraticCurveTo(hx, hy - 9, hx - 12, hy - 5); g.closePath();
      vol(g, hx, hy - 9, 13, 6, d.hair); g.strokeStyle = SEMI; g.lineWidth = 0.9; g.stroke();
      g.beginPath(); g.moveTo(hx - 13, hy - 6); g.quadraticCurveTo(hx, hy - 12, hx + 13, hy - 6); g.lineTo(hx + 13, hy - 2.5); g.quadraticCurveTo(hx, hy - 8, hx - 13, hy - 2.5); g.closePath();
      vol(g, hx, hy - 6, 13, 4, d.hatCol); g.stroke();
      g.beginPath(); g.moveTo(hx - 12, hy - 5); g.quadraticCurveTo(hx - 19, hy - 9, hx - 20, hy - 3); g.quadraticCurveTo(hx - 16, hy - 4, hx - 12, hy - 2); g.closePath(); vol(g, hx - 16, hy - 5, 4, 3, d.hatCol); g.stroke();
      g.fillStyle = '#fff'; for (const x of [-6, 0, 6]) { ell(g, hx + x, hy - 6.5 + Math.abs(x) * 0.12, 0.9, 0.9); g.fill(); }
      // flame-shaped quiff
      g.beginPath(); g.moveTo(hx - 4, hy - 12); g.quadraticCurveTo(hx - 3, hy - 24, hx + 1, hy - 21); g.quadraticCurveTo(hx + 2, hy - 27, hx + 7, hy - 22); g.quadraticCurveTo(hx + 9, hy - 18, hx + 7, hy - 12); g.closePath();
      g.fillStyle = lg(g, 0, hy - 26, 0, hy - 12, [[0, '#ffe14d'], [0.5, '#ff8a2a'], [1, '#e8413a']]); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.9; g.stroke();
    } else if (d.hat === 'hood') {
      g.beginPath(); g.moveTo(hx - 14, hy + 4); g.quadraticCurveTo(hx - 15, hy - 15, hx, hy - 15.5); g.quadraticCurveTo(hx + 15, hy - 15, hx + 14, hy + 3); g.lineTo(hx + 11, hy + 1); g.quadraticCurveTo(hx + 11, hy - 9, hx, hy - 9.5); g.quadraticCurveTo(hx - 11, hy - 9, hx - 11, hy + 3); g.closePath();
      vol(g, hx, hy - 6, 14, 11, d.hatCol); g.strokeStyle = SEMI; g.lineWidth = 0.9; g.stroke();
      for (const [x, a] of [[-7, -0.45], [8, 0.45]]) { // ears
        g.save(); g.translate(hx + x, hy - 14); g.rotate(a);
        g.beginPath(); g.moveTo(-3.6, 2); g.lineTo(0, -7); g.lineTo(3.6, 2); g.closePath(); vol(g, 0, -2, 3.6, 4.5, d.hatCol); g.stroke();
        g.beginPath(); g.moveTo(-1.8, 1); g.lineTo(0, -4); g.lineTo(1.8, 1); g.closePath(); g.fillStyle = '#ff9cc4'; g.fill();
        g.restore();
      }
      g.beginPath(); g.moveTo(hx - 3, hy - 9); g.lineTo(hx - 1, hy - 14); g.lineTo(hx + 2, hy - 9.5); g.lineTo(hx + 5, hy - 13); g.lineTo(hx + 6, hy - 8.5); g.closePath(); g.fillStyle = lg(g, 0, hy - 14, 0, hy - 8, [[0, '#ffffff'], [1, '#cfd6ea']]); g.fill(); g.strokeStyle = SEMI; g.stroke();
      // bandit mask over the eyes
      g.save(); g.globalAlpha = 0.85; rrect(g, hx - 4, hy - 4, 16, 6.5, 3.2); g.fillStyle = '#2a1d50'; g.fill(); g.restore();
      eye(g, hx + 0.2, hy - 0.5, 3.2, 4, { iris: d.eye, brow: 0.6, side: -1 });
      eye(g, hx + 7.6, hy - 0.6, 2.9, 3.8, { iris: d.eye, brow: 0.6, side: 1 });
    }
    // front arm with the hero's tool
    const ax = 9 + sw * 0.4, ay = -3 + bob;
    capsule(g, ax, ay, ax + 3, ay + 6, 2.9, d.shirt);
    g.save(); g.translate(ax + 3, ay + 7);
    if (d.tool === 'pick') {
      capsule(g, -3, 2, 9, -5, 1.3, '#b5763a');
      g.beginPath(); g.moveTo(4, -11); g.quadraticCurveTo(11.5, -9, 13, -1); g.quadraticCurveTo(10, -6, 4.5, -8); g.closePath();
      g.fillStyle = metal(g, 4, -11, 13, -1); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.9; g.stroke();
      g.beginPath(); g.moveTo(5, -9); g.quadraticCurveTo(1, -9, -1.5, -6.5); g.lineTo(4, -7); g.closePath(); g.fillStyle = metal(g, -2, -9, 5, -6); g.fill(); g.stroke();
    } else if (d.tool === 'rivet') {
      box(g, -1, -4.5, 13, 6.5, 2.5, '#5b6aa0');
      g.fillStyle = metal(g, 11, -3.5, 15, 1); rrect(g, 11, -3.5, 4, 4.5, 1.2); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.8; g.stroke();
      box(g, 1, 1, 4, 5, 1.2, '#3a3e5a');
      sphere(g, 7, -6, 2, 2, '#ff6fa8', { lw: 0.6 });
    } else if (d.tool === 'flame') {
      box(g, -1, -4, 11, 6, 2.5, '#7a7f9a');
      sphere(g, 2, -6.5, 2.6, 2.6, '#ff5a36', { lw: 0.6 });
      g.beginPath(); g.moveTo(10, -4.5); g.quadraticCurveTo(20, -4, 22, -1); g.quadraticCurveTo(20, 2, 10, 2.5); g.closePath();
      g.fillStyle = lg(g, 10, 0, 22, 0, [[0, '#fff4a0'], [0.4, '#ffb43a'], [1, 'rgba(255,90,54,.2)']]); g.fill();
    } else if (d.tool === 'dyna') {
      for (const x of [0, 4.5]) { rrect(g, x, -10, 4.4, 12, 1.6); g.fillStyle = lg(g, x, 0, x + 4.4, 0, [[0, '#ff8a7e'], [0.4, '#e8413a'], [1, '#9a1f2a']]); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.8; g.stroke(); }
      g.fillStyle = '#ffd23a'; g.fillRect(-0.2, -5, 9.2, 2.2);
      g.strokeStyle = '#4a3a2a'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(4.4, -10); g.quadraticCurveTo(7, -15, 10, -14); g.stroke();
      g.fillStyle = rg(g, 10.4, -14.2, 3, [[0, '#ffffff'], [0.4, '#ffe14d'], [1, 'rgba(255,120,40,0)']]); ell(g, 10.4, -14.2, 3, 3); g.fill();
    }
    sphere(g, 0, 0, 3.2, 3.2, d.glove || d.skin, { lw: 0.8 });
    g.restore();
  }

  // ---------- enemies (all facing right) ----------
  function legs(g, n, x0, dx, y, len, f, col) {
    for (let i = 0; i < n; i++) { const s = (i + f) % 2 ? 2 : -2; capsule(g, x0 + i * dx, y, x0 + i * dx + s, y + len, 1.3, col); }
  }
  function drawMite(g, f) { // chomper beetle
    legs(g, 3, -9, 6, 4, 6, f, '#2a6a3a');
    sphere(g, -3, 0, 12.5, 9.5, '#45c85a');
    g.strokeStyle = 'rgba(20,60,30,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-3, -9.5); g.quadraticCurveTo(-1, 0, -3, 9.5); g.stroke();
    for (const [x, y, r] of [[-8, -3, 2.4], [-1, -5, 2], [-9, 4, 1.8], [-3, 3, 1.5]]) sphere(g, x, y, r, r * 0.8, '#2f9a3c', { spec: false, lw: 0.5, rim: 0.1 });
    sphere(g, 9, 1, 8, 7.2, '#7be36a');
    // jaw
    g.save(); g.translate(13, 3); g.rotate(f ? 0.15 : -0.05);
    mouth(g, 0, -1, 4.4, 3.4, { teeth: false, fangs: true });
    g.restore();
    eye(g, 8, -4, 3, 3.6, { iris: '#ff3a3a', brow: 0.9 });
    eye(g, 13.5, -3.5, 2.4, 3, { iris: '#ff3a3a', brow: 0.9, side: -1 });
  }
  function drawBat(g, f) {
    const up = f ? -11 : 4;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(s * 3, 0); g.quadraticCurveTo(s * 11, up - 5, s * 18, up); g.quadraticCurveTo(s * 15, up + 2, s * 14, up + 6); g.quadraticCurveTo(s * 11, up + 3, s * 10, up + 7); g.quadraticCurveTo(s * 7, up + 4, s * 6, 5); g.closePath();
      g.fillStyle = lg(g, 0, up - 5, 0, up + 8, [[0, '#b58cff'], [1, '#5a2aa6']]); g.fill(); g.strokeStyle = SEMI; g.lineWidth = 0.9; g.stroke();
      g.strokeStyle = 'rgba(40,10,80,.5)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(s * 4, 1); g.lineTo(s * 14, up + 5); g.moveTo(s * 4, 2); g.lineTo(s * 10, up + 6); g.stroke();
    }
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5, -3); g.lineTo(s * 7, -13); g.lineTo(s * 1, -6); g.closePath(); vol(g, s * 4, -7, 3, 4, '#8a4dd6'); g.strokeStyle = SEMI; g.stroke(); }
    sphere(g, 0, 1, 7.5, 7.5, '#a56cf0');
    eye(g, -2.6, -0.5, 2.6, 3, { iris: '#ffd23a', brow: 0.8, side: -1, look: 0.1 });
    eye(g, 3.2, -0.5, 2.6, 3, { iris: '#ffd23a', brow: 0.8, side: 1, look: 0.2 });
    mouth(g, 0.5, 3.6, 2.6, 1.8, { teeth: false, fangs: true });
  }
  function drawSpit(g, f) { // goo slug
    const s = f ? 1.06 : 0.96;
    g.beginPath(); g.moveTo(-15 * s, 9); g.quadraticCurveTo(-16 * s, -6 / s, -2, -6 / s); g.quadraticCurveTo(12 * s, -6, 12 * s, 6); g.quadraticCurveTo(12 * s, 10, 4, 10); g.lineTo(-12, 10); g.closePath();
    vol(g, -2, 2, 14, 9, '#b6e83a'); g.strokeStyle = SEMI; g.lineWidth = 0.9; g.stroke();
    for (const [x, y, r] of [[-9, 2, 2], [-4, -1, 1.6], [-7, 6, 1.4], [1, 3, 1.2]]) sphere(g, x, y, r, r * 0.8, '#86c21e', { spec: false, lw: 0.4, rim: 0.1 });
    capsule(g, 4, -3, 7, -11, 1.3, '#9ad62a'); capsule(g, 0, -3, 0, -12, 1.3, '#9ad62a');
    eye(g, 7.5, -12.5, 2.8, 3.1, { brow: 0.6, iris: '#6a2a8a' }); eye(g, 0, -13.5, 2.8, 3.1, { brow: 0.6, side: -1, iris: '#6a2a8a' });
    mouth(g, 8, 3, 3, f ? 2.6 : 1.6, { teeth: false });
    if (f) { g.fillStyle = 'rgba(180,240,60,.9)'; ell(g, 11, 7, 1.2, 1.8); g.fill(); }
  }
  function drawPuff(g, f) { // bomb mushroom
    capsule(g, 0, 0, 0, 7, 4.6, '#fff1d6');
    g.beginPath(); g.moveTo(-15, 1); g.quadraticCurveTo(-14, -16, 0, -16); g.quadraticCurveTo(14, -16, 15, 1); g.quadraticCurveTo(0, 5, -15, 1); g.closePath();
    vol(g, 0, -7, 15, 10, '#e8413a'); g.strokeStyle = SEMI; g.lineWidth = 0.9; g.stroke();
    for (const [x, y, r] of [[-7, -7, 2.8], [2, -11, 2.4], [8.5, -4.5, 2.2], [-1, -4, 1.7], [-11, -2, 1.4]]) sphere(g, x, y, r, r * 0.85, '#ffffff', { spec: false, lw: 0.5, rim: 0.3, k: 0.3 });
    g.fillStyle = 'rgba(255,255,255,.45)'; ell(g, -6, -12, 4, 1.6, -0.4); g.fill();
    g.strokeStyle = '#4a3a2a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -16); g.quadraticCurveTo(3.5, -21, 1, -23); g.stroke();
    g.fillStyle = rg(g, 1, -23.5, f ? 5 : 3.5, [[0, '#ffffff'], [0.35, '#ffe14d'], [1, 'rgba(255,100,40,0)']]); ell(g, 1, -23.5, f ? 5 : 3.5, f ? 5 : 3.5); g.fill();
    eye(g, -2, 3.6, 1.9, 2.3, { brow: 0.8, side: -1 }); eye(g, 3, 3.6, 1.9, 2.3, { brow: 0.8 });
    mouth(g, 0.6, 6.5, 2, 1.2, { teeth: false });
  }
  function drawGolem(g, f) { // rock bruiser
    sphere(g, f ? -11 : -13, 12, 5.6, 4, '#6d7590', { spec: false }); sphere(g, f ? 13 : 11, 12, 5.6, 4, '#6d7590', { spec: false });
    g.beginPath(); g.moveTo(-15, 8); g.lineTo(-17, -5); g.lineTo(-9, -16); g.lineTo(6, -17); g.lineTo(16, -7); g.lineTo(15, 8); g.lineTo(6, 13); g.lineTo(-8, 13); g.closePath();
    vol(g, 0, -2, 17, 15, '#8a93b0'); g.strokeStyle = SEMI; g.lineWidth = 0.9; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(-13, 2); g.lineTo(-14, -5); g.lineTo(-8, -13); g.lineTo(5, -14); g.lineTo(2, -8); g.lineTo(-7, -8); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(29,20,54,.45)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-9, -16); g.lineTo(-6, -6); g.lineTo(6, -17); g.moveTo(-6, -6); g.lineTo(-15, 8); g.stroke();
    for (const [x, y, r] of [[-6, -15, 4.5], [-1, -16, 3.2]]) sphere(g, x, y, r, r * 0.6, '#4fd15a', { lw: 0.6, spec: false }); // moss cap
    // glowing cracks
    g.strokeStyle = 'rgba(255,170,60,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-8, 3); g.lineTo(-2, 6); g.lineTo(4, 3); g.stroke();
    g.strokeStyle = '#ffe14d'; g.lineWidth = 1.2; g.stroke();
    // arm
    sphere(g, 15, 2, 5.5, 6, '#7d86a3', { lw: 0.9 });
    eye(g, 5, -6, 3, 3.4, { iris: '#ff3a3a', brow: 1, side: -1 }); eye(g, 11, -5, 2.6, 3, { iris: '#ff3a3a', brow: 1 });
  }
  function drawTusk(g, f) { // charging rhino beetle
    legs(g, 3, -9, 6, 6, 6, f, '#7a2a10');
    sphere(g, -3, 0, 13.5, 10.5, '#ff7a2a');
    g.strokeStyle = 'rgba(120,30,10,.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-3, -10.5); g.quadraticCurveTo(-1, 0, -3, 10.5); g.stroke();
    sphere(g, 10, 2, 6.5, 6.2, '#ffa04a');
    g.beginPath(); g.moveTo(12, -2); g.quadraticCurveTo(20, -6, 22, -16); g.quadraticCurveTo(17, -9, 11, -6.5); g.closePath();
    g.fillStyle = lg(g, 11, -2, 22, -16, [[0, '#d8c7a0'], [0.5, '#fff8e6'], [1, '#ffffff']]); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.9; g.stroke();
    eye(g, 10, -1, 2.6, 3.1, { brow: 1, iris: '#3a0a0a' });
    mouth(g, 14, 4.5, 2, 1.4, { teeth: false, fangs: true });
  }
  function drawWorm(g, f) {
    const w = f ? 1.5 : -1.5;
    sphere(g, -10, 6 + w, 6, 5.2, '#ff6fa8', { spec: false }); sphere(g, -3, 3 - w, 7, 6.2, '#ff86b6', { spec: false }); sphere(g, 6, -1 + w, 8.5, 8, '#ff9cc4');
    mouth(g, 11, 1.5 + w, 3, 2.4, { teeth: false, fangs: true });
    eye(g, 6, -5 + w, 2.6, 3.2, { brow: 0.6, side: -1, iris: '#3a0a2a' }); eye(g, 11, -5 + w, 2.3, 3, { brow: 0.6, iris: '#3a0a2a' });
  }
  function drawShroom(g, f) { // healer
    capsule(g, 0, 0, 0, 7, 4.6, '#fff1d6');
    g.beginPath(); g.moveTo(-15, 2); g.quadraticCurveTo(-13, -17, 0, -17); g.quadraticCurveTo(13, -17, 15, 2); g.quadraticCurveTo(0, 5, -15, 2); g.closePath();
    vol(g, 0, -7, 15, 10, '#3bb8ff'); g.strokeStyle = SEMI; g.lineWidth = 0.9; g.stroke();
    g.beginPath(); for (const [x, y, w, h] of [[-1.8, -13, 3.6, 9], [-5, -10.5, 10, 3.6]]) g.rect(x, y, w, h);
    g.fillStyle = '#fff'; g.fill(); g.strokeStyle = 'rgba(20,80,140,.6)'; g.lineWidth = 0.6; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.45)'; ell(g, -8, -10, 3, 1.4, -0.5); g.fill();
    if (f) for (const [x, y] of [[-12, -17], [12, -19], [0, -22]]) { g.fillStyle = rg(g, x, y, 2.6, [[0, '#ffffff'], [0.4, '#b8ffcf'], [1, 'rgba(120,255,160,0)']]); ell(g, x, y, 2.6, 2.6); g.fill(); }
    eye(g, -2, 4, 1.9, 2.3, { brow: -0.3, side: -1, iris: '#1a5aa0' }); eye(g, 3, 4, 1.9, 2.3, { brow: -0.3, iris: '#1a5aa0' });
    g.strokeStyle = INK; g.lineWidth = 0.8; g.beginPath(); g.arc(0.6, 6.5, 1.5, 0.2, Math.PI - 0.2); g.stroke();
  }
  function drawGloom(g, f) { // ghost blob that splits
    const k = f ? 1 : -1;
    g.beginPath(); g.moveTo(-10, 8); g.lineTo(-10, -2); g.quadraticCurveTo(-10, -12, 0, -12); g.quadraticCurveTo(10, -12, 10, -2); g.lineTo(10, 8);
    g.quadraticCurveTo(7, 5 + 3 * k, 5, 8); g.quadraticCurveTo(2.5, 5 - 3 * k, 0, 8); g.quadraticCurveTo(-2.5, 5 + 3 * k, -5, 8); g.quadraticCurveTo(-7, 5 - 3 * k, -10, 8); g.closePath();
    vol(g, 0, -2, 10, 10, '#c86bff'); g.strokeStyle = SEMI; g.lineWidth = 0.9; g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 7, -9); g.lineTo(s * 9.5, -17); g.lineTo(s * 3, -11); g.closePath(); vol(g, s * 7, -12, 3, 4, '#a84de0'); g.strokeStyle = SEMI; g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.5)'; ell(g, -4, -7, 3, 1.5, -0.5); g.fill();
    eye(g, -0.5, -2, 2.6, 3, { brow: 0.8, side: -1, iris: '#ff3a8a' }); eye(g, 5.5, -2, 2.4, 2.8, { brow: 0.8, iris: '#ff3a8a' });
    mouth(g, 2.5, 2.6, 2.2, 1.4, { teeth: false, fangs: true });
  }
  function drawBoss(g, f) { // King Crusher: a huge crowned drill-mole
    sphere(g, -30, 22, 10, 6.5, '#5a32a0', { spec: false }); sphere(g, 18, 26, 10, 6.5, '#5a32a0', { spec: false });
    sphere(g, -8, 2, 43, 33, '#8a55d6', { lw: 1.4 });
    // fur tufts on the back
    for (let i = 0; i < 5; i++) { const a = Math.PI * (1.05 + i * 0.12), x = -8 + Math.cos(a) * 42, y = 2 + Math.sin(a) * 32; g.beginPath(); g.moveTo(x - 4, y + 2); g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); g.lineTo(x + 4, y + 2); g.closePath(); g.fillStyle = '#7a45c6'; g.fill(); g.strokeStyle = SEMI; g.lineWidth = 0.9; g.stroke(); }
    ell(g, -12, 13, 23, 15); g.fillStyle = rg(g, -16, 8, 26, [[0, '#e0ccff'], [1, '#a47ae8']]); g.fill(); // belly
    // drill snout
    g.save(); g.translate(30, 4);
    g.beginPath(); g.moveTo(0, -13); g.lineTo(28, 0); g.lineTo(0, 13); g.closePath();
    g.fillStyle = metal(g, 0, -13, 0, 13); g.fill();
    g.save(); g.clip(); g.strokeStyle = 'rgba(70,80,110,.75)'; g.lineWidth = 2.2;
    for (let i = 0; i < 6; i++) { const x = -2 + i * 5 + (f ? 2.5 : 0); g.beginPath(); g.moveTo(x, -14); g.lineTo(x + 6, 14); g.stroke(); }
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -13); g.lineTo(28, 0); g.lineTo(0, 13); g.closePath(); g.stroke();
    g.restore();
    sphere(g, 30, 4, 4, 13, '#c9a03a', { lw: 1.2 }); // drill collar
    // mouth
    mouth(g, 16, 15, 13, f ? 7 : 4.5, { teeth: true, fangs: true });
    // claws
    for (const [x, y] of [[-36, -2], [4, 30]]) { sphere(g, x + 5, y, 7, 5, '#7a45c6', { spec: false }); for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + k * 5, y + 3); g.lineTo(x + k * 5 + 2, y + 11); g.lineTo(x + k * 5 + 4, y + 3); g.closePath(); g.fillStyle = lg(g, 0, y + 3, 0, y + 11, [[0, '#ffe680'], [1, '#d08a12']]); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.9; g.stroke(); } }
    eye(g, 8, -10, 6, 6.6, { iris: '#ff2d55', brow: 1, side: -1 }); eye(g, 22, -8, 5, 5.8, { iris: '#ff2d55', brow: 1 });
    // crown
    g.beginPath(); g.moveTo(-13, -26); g.lineTo(-15, -43); g.lineTo(-6, -34); g.lineTo(0, -48); g.lineTo(6, -34); g.lineTo(15, -43); g.lineTo(13, -26); g.closePath();
    g.fillStyle = lg(g, -15, -48, 15, -26, [[0, '#fff4a0'], [0.45, '#ffd23a'], [1, '#c98a12']]); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = shade('#c98a12', -0.1); g.fillRect(-13, -30, 26, 4);
    sphere(g, 0, -31, 2.8, 2.8, '#ff3a6a', { lw: 0.7 }); sphere(g, -8, -30, 2.1, 2.1, '#3bb8ff', { lw: 0.6 }); sphere(g, 8, -30, 2.1, 2.1, '#3cff6e', { lw: 0.6 });
    for (const [x, y] of [[-15, -43], [0, -48], [15, -43]]) sphere(g, x, y, 1.8, 1.8, '#fff4a0', { lw: 0.6 });
  }

  const ENEMY_ART = {
    mite: { w: 42, h: 32, ox: 21, oy: 16, draw: drawMite },
    bat: { w: 42, h: 36, ox: 21, oy: 18, draw: drawBat },
    spit: { w: 38, h: 38, ox: 19, oy: 22, draw: drawSpit },
    puff: { w: 34, h: 42, ox: 17, oy: 28, draw: drawPuff },
    golem: { w: 44, h: 40, ox: 21, oy: 20, draw: drawGolem },
    tusk: { w: 48, h: 38, ox: 23, oy: 20, draw: drawTusk },
    worm: { w: 38, h: 30, ox: 19, oy: 15, draw: drawWorm },
    shroom: { w: 34, h: 42, ox: 17, oy: 26, draw: drawShroom },
    gloom: { w: 28, h: 30, ox: 14, oy: 17, draw: drawGloom },
    boss: { w: 124, h: 104, ox: 60, oy: 54, draw: drawBoss },
  };

  // surface grain + a soft contact shadow toward the feet, so sprites read as real materials
  let grainPat = null;
  function material(c) {
    const g = c.getContext('2d');
    if (!grainPat) {
      const n = document.createElement('canvas'); n.width = n.height = 96; const ng = n.getContext('2d'), im = ng.createImageData(96, 96), r = rng(77);
      for (let i = 0; i < im.data.length; i += 4) { const v = r() < 0.5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 10 + r() * 22; }
      ng.putImageData(im, 0, 0); grainPat = n;
    }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = g.createPattern(grainPat, 'repeat'); g.fillRect(0, 0, c.width, c.height);
    const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, 'rgba(255,240,210,.1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,10,40,.22)');
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    g.restore();
    return c;
  }
  function makeActors(heroes, scale) {
    const out = { dwarf: {}, enemy: {}, elite: {} };
    for (const d of heroes) out.dwarf[d.id] = [0, 1].map((f) => outline(material(sprite(52, 68, scale, 24, 47, (g) => drawHero(g, d, f))), scale, 1));
    for (const k in ENEMY_ART) {
      const a = ENEMY_ART[k];
      const raw = [0, 1].map((f) => material(sprite(a.w, a.h, scale, a.ox, a.oy, (g) => a.draw(g, f))));
      out.enemy[k] = raw.map((c) => outline(c, scale, k === 'boss' ? 1.5 : 1));
      out.elite[k] = raw.map((c) => outline(outline(c, scale, 1.3, '#ff2d55'), scale, 1));
    }
    return out;
  }

  // ---------- projectiles and pickups ----------
  function rotSet(w, h, scale, draw) {
    const S = Math.ceil(Math.hypot(w, h)) + 2, out = [];
    for (let i = 0; i < 16; i++) out.push(outline(sprite(S, S, scale, S / 2, S / 2, (g) => { g.rotate((i / 16) * Math.PI * 2); draw(g); }), scale, 1.1));
    return out;
  }
  function makeBits(scale, P) {
    const o = (c, w) => outline(c, scale, w || 1.2);
    const bits = {
      pick: rotSet(26, 26, scale, (g) => {
        g.strokeStyle = '#a8703a'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(-6, 8); g.lineTo(5, -5); g.stroke();
        g.strokeStyle = '#dfe7ef'; g.lineWidth = 4; g.beginPath(); g.moveTo(-4, -10); g.quadraticCurveTo(5, -9, 10, 1); g.stroke();
        g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-1, -10); g.quadraticCurveTo(4, -8, 7, -3); g.stroke();
      }),
      rivet: rotSet(16, 10, scale, (g) => {
        g.fillStyle = '#ffcf3a'; ell(g, 0, 0, 6.5, 2.8); g.fill();
        g.fillStyle = '#fff6c8'; ell(g, 2, -0.6, 3, 1.1); g.fill();
      }),
      dyna: rotSet(16, 24, scale, (g) => {
        g.fillStyle = '#e8413a'; rrect(g, -4, -6, 8, 14, 2); g.fill();
        g.fillStyle = '#ff8a7e'; g.fillRect(-3, -5, 2, 12);
        g.fillStyle = '#ffe14d'; g.fillRect(-4, -1, 8, 2);
        g.strokeStyle = '#4a3a2a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -6); g.quadraticCurveTo(3, -9, 2, -11); g.stroke();
      }),
      acid: o(sprite(16, 16, scale, 8, 8, (g) => { ball(g, 0, 0, 5.5, 5.5, '#9cf03a'); })),
      gem: o(sprite(16, 18, scale, 8, 9, (g) => {
        g.fillStyle = '#2fb4ff'; g.beginPath(); g.moveTo(0, -7); g.lineTo(6, 0); g.lineTo(0, 7); g.lineTo(-6, 0); g.closePath(); g.fill();
        g.fillStyle = '#a8ecff'; g.beginPath(); g.moveTo(0, -7); g.lineTo(6, 0); g.lineTo(0, 0); g.closePath(); g.fill();
        g.fillStyle = '#fff'; g.fillRect(-2, -3, 1.6, 2.4);
      })),
      bigGem: o(sprite(22, 24, scale, 11, 12, (g) => {
        g.fillStyle = '#c04cf0'; g.beginPath(); g.moveTo(0, -10); g.lineTo(8, -1); g.lineTo(0, 10); g.lineTo(-8, -1); g.closePath(); g.fill();
        g.fillStyle = '#f0b0ff'; g.beginPath(); g.moveTo(0, -10); g.lineTo(8, -1); g.lineTo(0, 0); g.lineTo(-3, -2); g.closePath(); g.fill();
        g.fillStyle = '#fff'; g.fillRect(-1, -7, 1.8, 3.4);
      })),
      gold: o(sprite(16, 16, scale, 8, 8, (g) => {
        g.fillStyle = '#d08a12'; ell(g, 0.6, 0.8, 5.4, 5.4); g.fill();
        g.fillStyle = '#ffd23a'; ell(g, 0, 0, 5.2, 5.2); g.fill();
        g.strokeStyle = '#d08a12'; g.lineWidth = 1.2; ell(g, 0, 0, 3, 3); g.stroke();
        g.fillStyle = '#fff6c0'; ell(g, -1.8, -1.9, 1.4, 1.1); g.fill();
      })),
      meat: o(sprite(22, 18, scale, 11, 9, (g) => { // drumstick
        g.fillStyle = '#fff1d6'; g.fillRect(2, -1.6, 8, 3.2); ell(g, 10, -2.2, 2.2, 2.2); g.fill(); ell(g, 10, 2.2, 2.2, 2.2); g.fill();
        ball(g, -2, 0, 7.5, 6, '#e0782e');
      })),
      moth: o(sprite(20, 18, scale, 10, 9, (g) => { // firefly sprite
        g.fillStyle = 'rgba(200,250,255,.9)'; ell(g, -4, -3, 5, 3.2, -0.5); g.fill(); ell(g, 4, -3, 5, 3.2, 0.5); g.fill();
        ball(g, 0, 1, 3.4, 4.4, '#ffe14d');
      }), 1),
      chest: o(sprite(30, 28, scale, 15, 18, (g) => {
        g.fillStyle = '#b5652a'; rrect(g, -12, -6, 24, 14, 3); g.fill();
        g.fillStyle = '#d98a3a'; g.beginPath(); g.moveTo(-12, -5); g.quadraticCurveTo(0, -17, 12, -5); g.closePath(); g.fill();
        g.fillStyle = '#ffd23a'; g.fillRect(-12, -5, 24, 2.6); g.fillRect(-2, -8, 4, 9);
        g.fillStyle = INK; g.fillRect(-0.8, -3.5, 1.6, 2.6);
        g.fillStyle = 'rgba(255,255,255,.35)'; ell(g, -5, -10, 4, 1.6, -0.3); g.fill();
      }), 1.4),
    };
    return bits;
  }

  // ---------- icons for upgrade cards (drawn at 64 x 64, ink-outlined) ----------
  const ICONS = {
    pick: (g) => { g.strokeStyle = '#a8703a'; g.lineWidth = 8; g.beginPath(); g.moveTo(16, 50); g.lineTo(42, 22); g.stroke(); g.strokeStyle = '#dfe7ef'; g.lineWidth = 9; g.beginPath(); g.moveTo(20, 12); g.quadraticCurveTo(44, 12, 54, 34); g.stroke(); },
    rivet: (g) => { g.fillStyle = '#5b6177'; rrect(g, 8, 24, 34, 16, 5); g.fill(); g.fillStyle = '#3a3e52'; rrect(g, 13, 36, 10, 18, 3); g.fill(); g.fillStyle = '#ffcf3a'; ell(g, 51, 32, 9, 4.5); g.fill(); },
    flame: (g) => { g.fillStyle = '#ff6a2a'; g.beginPath(); g.moveTo(32, 58); g.quadraticCurveTo(6, 46, 20, 22); g.quadraticCurveTo(24, 32, 30, 32); g.quadraticCurveTo(26, 12, 40, 4); g.quadraticCurveTo(38, 22, 48, 28); g.quadraticCurveTo(58, 48, 32, 58); g.fill(); g.fillStyle = '#ffe14d'; g.beginPath(); g.moveTo(32, 54); g.quadraticCurveTo(20, 46, 28, 34); g.quadraticCurveTo(32, 42, 36, 36); g.quadraticCurveTo(44, 46, 32, 54); g.fill(); },
    wisp: (g) => { g.fillStyle = 'rgba(200,250,255,.95)'; ell(g, 21, 26, 13, 8, -0.5); g.fill(); ell(g, 43, 26, 13, 8, 0.5); g.fill(); ball(g, 32, 36, 8, 12, '#ffe14d'); },
    dyna: (g) => { g.fillStyle = '#e8413a'; rrect(g, 13, 20, 12, 36, 3); g.fill(); rrect(g, 27, 20, 12, 36, 3); g.fill(); g.fillStyle = '#ffe14d'; g.fillRect(11, 33, 30, 5); g.strokeStyle = '#4a3a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(26, 20); g.quadraticCurveTo(36, 8, 46, 12); g.stroke(); g.fillStyle = '#ffcf3a'; ell(g, 48, 11, 5, 5); g.fill(); },
    quake: (g) => { g.strokeStyle = '#ffcf3a'; g.lineWidth = 5; ell(g, 32, 50, 27, 9); g.stroke(); g.fillStyle = '#3bb8ff'; g.beginPath(); g.moveTo(18, 48); g.lineTo(20, 12); g.lineTo(38, 12); g.lineTo(38, 34); g.lineTo(52, 40); g.lineTo(52, 48); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(20, 12, 18, 6); },
    bolt: (g) => { g.fillStyle = '#ffe14d'; g.beginPath(); g.moveTo(38, 4); g.lineTo(14, 36); g.lineTo(30, 36); g.lineTo(24, 60); g.lineTo(50, 26); g.lineTo(34, 26); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(36, 10); g.lineTo(22, 32); g.lineTo(28, 32); g.closePath(); g.fill(); },
    spikes: (g) => { for (const [x, h] of [[16, 30], [30, 44], [44, 34], [55, 22]]) { g.fillStyle = '#2fb4ff'; g.beginPath(); g.moveTo(x - 8, 58); g.lineTo(x, 58 - h); g.lineTo(x + 8, 58); g.closePath(); g.fill(); g.fillStyle = '#c8f4ff'; g.beginPath(); g.moveTo(x - 1, 58); g.lineTo(x, 58 - h); g.lineTo(x + 6, 58); g.closePath(); g.fill(); } },
    crit: (g) => { g.fillStyle = '#fff'; ell(g, 32, 32, 26, 26); g.fill(); g.fillStyle = '#ff3a6a'; ell(g, 32, 32, 18, 18); g.fill(); g.fillStyle = '#fff'; ell(g, 32, 32, 10, 10); g.fill(); g.fillStyle = '#ff3a6a'; ell(g, 32, 32, 4, 4); g.fill(); },
    armor: (g) => { g.fillStyle = '#3bb8ff'; g.beginPath(); g.moveTo(32, 6); g.lineTo(54, 14); g.lineTo(52, 36); g.quadraticCurveTo(46, 52, 32, 58); g.quadraticCurveTo(18, 52, 12, 36); g.lineTo(10, 14); g.closePath(); g.fill(); g.fillStyle = '#a8ecff'; g.beginPath(); g.moveTo(32, 12); g.lineTo(48, 18); g.lineTo(46, 34); g.quadraticCurveTo(42, 46, 32, 50); g.closePath(); g.fill(); },
    beard: (g) => { g.fillStyle = '#ff3a6a'; g.beginPath(); g.moveTo(32, 56); g.bezierCurveTo(4, 36, 10, 8, 32, 20); g.bezierCurveTo(54, 8, 60, 36, 32, 56); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; ell(g, 21, 22, 6, 3.5, -0.6); g.fill(); },
    boots: (g) => { g.fillStyle = '#ff7a2a'; g.beginPath(); g.moveTo(20, 10); g.lineTo(38, 10); g.lineTo(38, 36); g.lineTo(56, 42); g.lineTo(56, 54); g.lineTo(18, 54); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(18, 46, 38, 4); g.fillStyle = '#ffe14d'; g.fillRect(4, 22, 10, 4); g.fillRect(2, 32, 12, 4); g.fillRect(6, 42, 8, 4); },
    hone: (g) => { g.save(); g.translate(32, 36); g.rotate(-0.3); g.fillStyle = '#8a93b0'; rrect(g, -22, -8, 44, 16, 4); g.fill(); g.fillStyle = '#c8d0e8'; g.fillRect(-20, -8, 40, 5); g.restore(); g.fillStyle = '#ffe14d'; for (const [x, y] of [[46, 14], [52, 22], [40, 10]]) { ell(g, x, y, 3, 3); g.fill(); } },
    magnet: (g) => { g.strokeStyle = '#ff3a6a'; g.lineWidth = 12; g.beginPath(); g.arc(32, 30, 15, Math.PI, 0); g.stroke(); g.fillStyle = '#ff3a6a'; g.fillRect(11, 29, 12, 14); g.fillRect(41, 29, 12, 14); g.fillStyle = '#e8eef5'; g.fillRect(11, 43, 12, 9); g.fillRect(41, 43, 12, 9); },
    might: (g) => { g.fillStyle = '#ff3a6a'; ell(g, 32, 34, 20, 18); g.fill(); g.fillStyle = '#ffe14d'; g.beginPath(); g.moveTo(14, 20); g.lineTo(32, 4); g.lineTo(50, 20); g.lineTo(42, 18); g.lineTo(32, 12); g.lineTo(22, 18); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; ell(g, 24, 28, 6, 3.5, -0.5); g.fill(); },
    gear: (g) => { g.fillStyle = '#ffcf3a'; g.save(); g.translate(32, 32); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillRect(-5, -27, 10, 11); } ell(g, 0, 0, 19, 19); g.fill(); g.fillStyle = '#c98a12'; ell(g, 0, 0, 7, 7); g.fill(); g.restore(); },
    regen: (g) => { g.fillStyle = '#4fd15a'; g.fillRect(24, 10, 16, 44); g.fillRect(10, 24, 44, 16); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(26, 12, 4, 14); },
    greed: (g) => { for (const [x, y] of [[22, 40], [42, 40], [32, 24]]) { g.fillStyle = '#d08a12'; ell(g, x + 1.5, y + 2, 12, 12); g.fill(); g.fillStyle = '#ffd23a'; ell(g, x, y, 12, 12); g.fill(); g.fillStyle = '#fff6c0'; ell(g, x - 4, y - 4, 3, 3); g.fill(); } },
    reroll: (g) => { g.fillStyle = '#a56cf0'; rrect(g, 10, 10, 44, 44, 10); g.fill(); g.fillStyle = '#fff'; for (const [x, y] of [[22, 22], [42, 22], [32, 32], [22, 42], [42, 42]]) { ell(g, x, y, 4, 4); g.fill(); } },
    heal: (g) => { g.fillStyle = '#fff1d6'; g.fillRect(34, 26, 18, 8); ell(g, 52, 26, 5, 5); g.fill(); ell(g, 52, 34, 5, 5); g.fill(); ball(g, 24, 30, 18, 14, '#e0782e'); },
    ember: (g) => { g.fillStyle = 'rgba(255,140,60,.35)'; ell(g, 32, 38, 26, 22); g.fill(); g.strokeStyle = INK; for (const [x, h, a] of [[20, 30, -0.35], [32, 42, 0], [44, 26, 0.4]]) { g.save(); g.translate(x, 56); g.rotate(a); g.fillStyle = '#e0561a'; g.beginPath(); g.moveTo(-7, 0); g.lineTo(-6, -h * 0.7); g.lineTo(0, -h); g.lineTo(6, -h * 0.7); g.lineTo(7, 0); g.closePath(); g.fill(); g.fillStyle = '#ffb43a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -h); g.lineTo(6, -h * 0.7); g.lineTo(7, 0); g.closePath(); g.fill(); g.restore(); } },
    lift: (g) => { g.fillStyle = '#ffcf3a'; g.fillRect(12, 8, 7, 50); g.fillRect(45, 8, 7, 50); g.fillStyle = '#3bb8ff'; rrect(g, 9, 38, 46, 14, 4); g.fill(); g.fillStyle = '#4fd15a'; g.beginPath(); g.moveTo(32, 6); g.lineTo(45, 24); g.lineTo(19, 24); g.closePath(); g.fill(); },
    gold: (g) => { g.fillStyle = '#d08a12'; ell(g, 34, 34, 23, 23); g.fill(); g.fillStyle = '#ffd23a'; ell(g, 32, 32, 23, 23); g.fill(); g.strokeStyle = '#d08a12'; g.lineWidth = 4; ell(g, 32, 32, 14, 14); g.stroke(); g.fillStyle = '#fff6c0'; ell(g, 23, 22, 6, 4, -0.5); g.fill(); },
    trophy: (g) => { g.fillStyle = '#ffd23a'; g.beginPath(); g.moveTo(16, 8); g.lineTo(48, 8); g.quadraticCurveTo(48, 36, 32, 38); g.quadraticCurveTo(16, 36, 16, 8); g.fill(); g.fillRect(28, 36, 8, 10); rrect(g, 18, 46, 28, 8, 3); g.fill(); g.strokeStyle = '#ffd23a'; g.lineWidth = 4; g.beginPath(); g.arc(14, 18, 7, Math.PI * 0.5, Math.PI * 1.5); g.stroke(); g.beginPath(); g.arc(50, 18, 7, -Math.PI * 0.5, Math.PI * 0.5); g.stroke(); },
  };
  const iconCache = {};
  function icon(name) {
    if (iconCache[name]) return iconCache[name];
    const sc = 2; // 128px source, shown at 30..60 css px
    const raw = document.createElement('canvas'); raw.width = raw.height = 64 * sc;
    const g = raw.getContext('2d'); g.scale(sc, sc); g.lineCap = 'round'; g.lineJoin = 'round';
    g.translate(32, 32); g.scale(0.86, 0.86); g.translate(-32, -32);
    (ICONS[name] || ICONS.gold)(g);
    const c = outline(raw, sc, 3);
    iconCache[name] = c.toDataURL();
    return iconCache[name];
  }
  const portraitCache = {};
  function dwarfPortrait(d) {
    if (portraitCache[d.id]) return portraitCache[d.id];
    const sc = 4;
    const raw = sprite(46, 67, sc, 22, 47, (g) => drawHero(g, d, 0));
    portraitCache[d.id] = outline(raw, sc, 1.5).toDataURL();
    return portraitCache[d.id];
  }

  root.GD_ART = { INK, BLOCK_H, makeTextures, texTile, rng, shade, sprite, outline, ball, ell, makeFloor, makeBlock, makeActors, makeBits, icon, dwarfPortrait, ENEMY_ART, drawHero };
})(this);
