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

  // ---------- drawing helpers ----------
  function ell(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, Math.PI * 2); }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
  // a shaded ball: base colour, darker belly, glossy highlight
  function ball(g, x, y, rx, ry, col, rot, soft) {
    g.save(); g.translate(x, y); if (rot) g.rotate(rot);
    g.fillStyle = col; ell(g, 0, 0, rx, ry); g.fill();
    g.save(); ell(g, 0, 0, rx, ry); g.clip();
    g.fillStyle = shade(col, soft ? -0.1 : -0.25); ell(g, rx * 0.15, ry * (soft ? 1.25 : 0.95), rx * 1.25, ry * (soft ? 0.6 : 0.75)); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; ell(g, -rx * 0.35, -ry * 0.48, rx * 0.36, ry * 0.2, -0.5); g.fill();
    g.restore(); g.restore();
  }
  function blob(g, x, y, r, rnd, n) {
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, rr = r * (0.8 + rnd() * 0.3);
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
  }
  // cartoon eye looking right: white, pupil, shine; brow > 0 makes it angry
  function eye(g, x, y, r, brow, pupil) {
    g.fillStyle = '#fff'; ell(g, x, y, r * 0.85, r); g.fill();
    g.fillStyle = pupil || INK; ell(g, x + r * 0.3, y + r * 0.1, r * 0.48, r * 0.6); g.fill();
    g.fillStyle = '#fff'; ell(g, x + r * 0.15, y - r * 0.2, r * 0.18, r * 0.18); g.fill();
    if (brow) { g.strokeStyle = INK; g.lineWidth = r * 0.45; g.beginPath(); g.moveTo(x - r * 0.9, y - r * (1.1 + brow * 0.3)); g.lineTo(x + r * 0.9, y - r * (1.1 - brow * 0.5)); g.stroke(); }
  }
  function crystal(g, x, y, h, wdt, a, col) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = shade(col, -0.3);
    g.beginPath(); g.moveTo(-wdt, 0); g.lineTo(-wdt, -h * 0.7); g.lineTo(0, -h); g.lineTo(wdt, -h * 0.7); g.lineTo(wdt, 0); g.closePath(); g.fill();
    g.fillStyle = col;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -h); g.lineTo(wdt, -h * 0.7); g.lineTo(wdt, 0); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(wdt * 0.25, -h * 0.75, wdt * 0.3, h * 0.45);
    g.strokeStyle = INK; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(-wdt, 0); g.lineTo(-wdt, -h * 0.7); g.lineTo(0, -h); g.lineTo(wdt, -h * 0.7); g.lineTo(wdt, 0); g.stroke();
    g.restore();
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
          g.fillStyle = base; g.fillRect(0, 0, T, T);
          // soft speckles
          for (let i = 0; i < 5; i++) { g.fillStyle = shade(base, rnd() < 0.5 ? -0.06 : 0.06); ell(g, 4 + rnd() * 24, 4 + rnd() * 24, 1.4 + rnd() * 2, 1 + rnd() * 1.4); g.fill(); }
          if (v === 1 || v === 5) { // grass tuft
            const x = 8 + rnd() * 14, y = 12 + rnd() * 12;
            g.fillStyle = shade(P.deco, -0.15); g.strokeStyle = INK; g.lineWidth = 1.1;
            g.beginPath(); g.moveTo(x - 5, y + 2); g.quadraticCurveTo(x - 5, y - 4, x - 3, y - 6); g.quadraticCurveTo(x - 2, y - 2, x, y - 7); g.quadraticCurveTo(x + 1.5, y - 2, x + 3.5, y - 6); g.quadraticCurveTo(x + 5, y - 3, x + 5, y + 2); g.closePath(); g.fill(); g.stroke();
            g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - 2.6, y - 3, 1, 3);
          } else if (v === 2) { // pebbles
            for (let i = 0; i < 3; i++) { const x = 6 + rnd() * 20, y = 6 + rnd() * 20, r = 1.6 + rnd() * 1.6; g.fillStyle = shade(base, -0.3); ell(g, x, y + 0.6, r, r * 0.75); g.fill(); g.fillStyle = shade(base, 0.25); ell(g, x - 0.3, y - 0.2, r * 0.85, r * 0.6); g.fill(); }
          } else if (v === 3) { // flowers
            for (let i = 0; i < 2; i++) {
              const x = 7 + rnd() * 18, y = 7 + rnd() * 18;
              g.fillStyle = P.flower; g.strokeStyle = INK; g.lineWidth = 0.9;
              for (let k = 0; k < 5; k++) { const a = k * 1.2566; ell(g, x + Math.cos(a) * 2, y + Math.sin(a) * 2, 1.5, 1.5); g.fill(); g.stroke(); }
              g.fillStyle = '#ffe14d'; ell(g, x, y, 1.3, 1.3); g.fill();
            }
          } else if (v === 4) { // little crack
            g.strokeStyle = shade(base, -0.28); g.lineWidth = 1.2;
            g.beginPath(); g.moveTo(6, 8); g.lineTo(11, 12); g.lineTo(10, 17); g.moveTo(11, 12); g.lineTo(17, 11); g.stroke();
          }
        }));
      }
      out.push(row);
    }
    return out;
  }

  // ---------- rock blocks: 3/4 view, top face lifted by H, front face below ----------
  const BLOCK_H = 11;
  function blockColor(type, P) {
    return type === 1 ? P.dirt : type === 3 ? P.hard : type === 6 ? P.bed : type === 8 ? '#5a2a4a' : P.stone;
  }
  function topTexture(g, type, P, v, T) {
    const rnd = rng(type * 977 + v * 131 + 7);
    const col = blockColor(type, P);
    if (type === 6) { // arena wall: dark slab with bolts
      g.fillStyle = shade(col, 0.12); rrect(g, 3, 3, T - 6, T - 6, 4); g.fill();
      g.fillStyle = shade(col, -0.25); for (const [x, y] of [[7, 7], [T - 7, 7], [7, T - 7], [T - 7, T - 7]]) { ell(g, x, y, 1.6, 1.6); g.fill(); }
      return;
    }
    if (type === 1) { // soft dirt: round lumps
      for (let i = 0; i < 5; i++) { const x = 5 + rnd() * 22, y = 5 + rnd() * 22, r = 2.5 + rnd() * 3; g.fillStyle = shade(col, -0.12); ell(g, x, y + 0.8, r, r * 0.8); g.fill(); g.fillStyle = shade(col, 0.12); ell(g, x - 0.4, y - 0.3, r * 0.8, r * 0.6); g.fill(); }
      for (let i = 0; i < 6; i++) { g.fillStyle = shade(col, -0.3); ell(g, rnd() * T, rnd() * T, 0.9, 0.9); g.fill(); }
    } else if (type === 3) { // hard rock: chunky cracked plates
      g.strokeStyle = shade(col, -0.45); g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(0, 12 + rnd() * 6); g.lineTo(12 + rnd() * 6, 14 + rnd() * 4); g.lineTo(T, 10 + rnd() * 8); g.moveTo(14 + rnd() * 4, 14); g.lineTo(12 + rnd() * 8, T); g.stroke();
      g.strokeStyle = shade(col, 0.25); g.lineWidth = 1;
      g.beginPath(); g.moveTo(3, 4); g.lineTo(10, 4); g.moveTo(19, 21); g.lineTo(26, 21); g.stroke();
    } else { // stone and ore: rounded cobbles
      for (let i = 0; i < 4; i++) {
        const x = 6 + rnd() * 20, y = 6 + rnd() * 20, r = 3 + rnd() * 3;
        g.fillStyle = shade(col, -0.22); blob(g, x + 0.6, y + 1, r, rnd, 8); g.fill();
        g.fillStyle = shade(col, 0.08); blob(g, x, y, r, rnd, 8); g.fill();
        g.fillStyle = shade(col, 0.3); ell(g, x - r * 0.25, y - r * 0.4, r * 0.45, r * 0.2); g.fill();
      }
    }
    if (type === 4) { // gold nuggets
      for (let i = 0; i < 4; i++) {
        const x = 6 + rnd() * 20, y = 6 + rnd() * 18, r = 2.6 + rnd() * 2;
        g.fillStyle = INK; blob(g, x, y, r + 1.1, rnd, 6); g.fill();
        g.fillStyle = '#c98a12'; blob(g, x + 0.4, y + 0.5, r, rnd, 6); g.fill();
        g.fillStyle = '#ffd23a'; blob(g, x - 0.2, y - 0.3, r * 0.8, rnd, 6); g.fill();
        g.fillStyle = '#fff6c0'; ell(g, x - r * 0.3, y - r * 0.35, r * 0.25, r * 0.2); g.fill();
      }
    }
  }
  function drawBlock(g, type, P, v, m, T) {
    const H = BLOCK_H, col = blockColor(type, P);
    const up = m & 1, rt = m & 2, dn = m & 4, lf = m & 8;
    const R = 7;
    const y0 = -H, y1 = dn ? T : T - H;
    const r1 = up && lf ? R : 0, r2 = up && rt ? R : 0, r3 = dn && rt ? R * 0.7 : 0, r4 = dn && lf ? R * 0.7 : 0;
    const path = () => {
      g.beginPath();
      g.moveTo(r1, y0); g.lineTo(T - r2, y0); if (r2) g.arcTo(T, y0, T, y0 + r2, r2);
      g.lineTo(T, y1 - r3); if (r3) g.arcTo(T, y1, T - r3, y1, r3);
      g.lineTo(r4, y1); if (r4) g.arcTo(0, y1, 0, y1 - r4, r4);
      g.lineTo(0, y0 + r1); if (r1) g.arcTo(0, y0, r1, y0, r1);
      g.closePath();
    };
    g.save(); path(); g.clip();
    g.fillStyle = col; g.fillRect(0, y0, T, T);
    g.save(); g.translate(0, y0); topTexture(g, type, P, v, T); g.restore();
    if (up) { g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(0, y0, T, 2.2); }
    if (lf) { g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, y0, 2, T); }
    if (rt) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(T - 2.4, y0, 2.4, T); }
    if (dn) { // front face
      const fy = T - H;
      g.fillStyle = shade(col, -0.32); g.fillRect(0, fy, T, H);
      if (type === 6) { // hazard stripes on the arena wall
        g.save(); g.beginPath(); g.rect(0, fy + 2.5, T, H - 5); g.clip();
        g.fillStyle = '#ffcc33'; g.fillRect(0, fy + 2.5, T, H - 5);
        g.fillStyle = INK; for (let x = -T; x < T * 2; x += 8) { g.beginPath(); g.moveTo(x, fy + H); g.lineTo(x + 4, fy + H); g.lineTo(x + 4 + H, fy); g.lineTo(x + H, fy); g.closePath(); g.fill(); }
        g.restore();
      } else {
        g.fillStyle = shade(col, -0.45);
        const rnd = rng(v * 7 + type);
        for (let i = 0; i < 3; i++) { ell(g, 4 + rnd() * 24, fy + 4 + rnd() * 4, 2 + rnd() * 2, 1.1); g.fill(); }
        g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, T - 3, T, 3);
      }
      g.fillStyle = INK; g.fillRect(0, fy - 0.8, T, 1.6);
    }
    g.restore();
    // ink outline along open sides only, so neighbouring blocks merge into one mass
    g.strokeStyle = INK; g.lineWidth = 2.6;
    g.beginPath();
    if (up) { g.moveTo(r1 ? r1 : -1, y0 + 1); g.lineTo(T - (r2 || -1), y0 + 1); }
    if (rt) { g.moveTo(T - 1, y0 + (r2 || -1)); g.lineTo(T - 1, y1 - (r3 || -1)); }
    if (dn) { g.moveTo(T - (r3 || -1), y1 - 1); g.lineTo(r4 ? r4 : -1, y1 - 1); }
    if (lf) { g.moveTo(1, y1 - (r4 || -1)); g.lineTo(1, y0 + (r1 || -1)); }
    g.stroke();
    g.beginPath();
    if (r1) g.arc(r1 + 1 - 1, y0 + r1 + 1 - 1, r1 - 1, Math.PI, Math.PI * 1.5);
    g.stroke(); g.beginPath();
    if (r2) g.arc(T - r2, y0 + r2, r2 - 1, Math.PI * 1.5, Math.PI * 2);
    g.stroke(); g.beginPath();
    if (r3) g.arc(T - r3, y1 - r3, r3 - 1, 0, Math.PI * 0.5);
    g.stroke(); g.beginPath();
    if (r4) g.arc(r4, y1 - r4, r4 - 1, Math.PI * 0.5, Math.PI);
    g.stroke();
    // things that stick out of the top face
    const rnd = rng(type * 31 + v * 7);
    if (type === 5) {
      for (let i = 0; i < 3; i++) crystal(g, 7 + i * 8 + rnd() * 3, y0 + 16 + rnd() * 8, 9 + rnd() * 7, 2.6, (rnd() - 0.5) * 0.7, P.accent);
    } else if (type === 8) { // ember crystal: the layer objective
      g.fillStyle = 'rgba(255,140,60,.35)'; ell(g, 16, y0 + 18, 15, 10); g.fill();
      crystal(g, 9, y0 + 24, 13, 3.4, -0.4, '#ff8a2a');
      crystal(g, 23, y0 + 24, 12, 3.2, 0.42, '#ff8a2a');
      crystal(g, 16, y0 + 26, 19, 4.2, 0.02, '#ffb43a');
    }
  }
  function makeBlock(type, P, v, m, scale, T) {
    return sprite(T, T + BLOCK_H, scale, 0, BLOCK_H, (g) => drawBlock(g, type, P, v, m, T));
  }

  // ---------- heroes (all original, facing right; origin at the body centre) ----------
  function drawHero(g, d, f) {
    const step = f ? 1 : -1;
    // legs
    g.fillStyle = d.pants;
    rrect(g, -6 + step * 1.5, 6, 5.5, 8, 2.5); g.fill();
    rrect(g, 1 - step * 1.5, 6, 5.5, 8, 2.5); g.fill();
    g.fillStyle = d.boots;
    rrect(g, -7 + step * 1.5, 11.5, 7.5, 4, 2); g.fill();
    rrect(g, 0 - step * 1.5, 11.5, 7.5, 4, 2); g.fill();
    // back arm
    g.fillStyle = shade(d.shirt, -0.2); ell(g, -8, 2, 3.4, 4.4); g.fill();
    // body
    g.fillStyle = d.shirt; rrect(g, -9, -4, 18, 13, 6); g.fill();
    g.save(); rrect(g, -9, -4, 18, 13, 6); g.clip();
    g.fillStyle = shade(d.shirt, -0.22); g.fillRect(-9, 4, 18, 6);
    g.fillStyle = d.trim; g.fillRect(-9, 3, 18, 2.6); // belt
    g.fillStyle = '#ffe36a'; rrect(g, -1.6, 2.6, 3.4, 3.4, 1); g.fill();
    if (d.badge) { g.fillStyle = d.badge; ell(g, 3.5, -0.8, 2, 2); g.fill(); }
    g.restore();
    // head
    ball(g, 1.5, -13, 11, 10.5, d.skin, 0, true);
    // cheeks + face
    g.fillStyle = 'rgba(255,90,90,.35)'; ell(g, 8.5, -9.5, 2.2, 1.4); g.fill();
    eye(g, 4.5, -13.5, 3, 0); eye(g, 10, -13.2, 2.7, 0);
    g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.arc(8, -8.8, 2.6, 0.15, Math.PI - 0.5); g.stroke();
    // headgear
    if (d.hat === 'helmet') {
      g.fillStyle = d.hatCol; g.beginPath(); g.arc(1, -16, 11.5, Math.PI, 0); g.closePath(); g.fill();
      g.fillStyle = shade(d.hatCol, -0.25); rrect(g, -12, -17, 26, 3.4, 1.7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.45)'; ell(g, -3, -23, 4, 1.8, -0.3); g.fill();
      g.fillStyle = '#e8eef5'; rrect(g, 7, -24, 6, 5, 1.6); g.fill(); g.fillStyle = '#fff59a'; ell(g, 12.5, -21.5, 2.4, 2.4); g.fill();
    } else if (d.hat === 'goggles') {
      g.fillStyle = d.hair; // pigtails
      ell(g, -10, -9, 4, 5.5, 0.4); g.fill(); ell(g, -6, -22, 9, 5.5, -0.2); g.fill();
      g.fillStyle = d.hair; g.beginPath(); g.arc(1.5, -15, 11, Math.PI * 1.05, Math.PI * 1.85); g.closePath(); g.fill();
      g.fillStyle = '#3c3f52'; rrect(g, -9, -21, 22, 3.6, 1.8); g.fill();
      for (const x of [3, 10]) { g.fillStyle = '#5bd1ff'; ell(g, x, -19.5, 3.4, 3); g.fill(); g.fillStyle = '#fff'; ell(g, x - 1, -20.5, 1, 0.8); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; ell(g, x, -19.5, 3.4, 3); g.stroke(); }
    } else if (d.hat === 'bandana') {
      g.fillStyle = d.hair; g.beginPath(); g.arc(1.5, -14, 11.2, Math.PI * 0.95, Math.PI * 1.9); g.closePath(); g.fill();
      g.fillStyle = d.hatCol; rrect(g, -10, -22, 22, 5, 2.5); g.fill();
      g.beginPath(); g.moveTo(-9, -20); g.lineTo(-16, -23); g.lineTo(-15, -16); g.closePath(); g.fill();
      g.fillStyle = '#fff'; for (const x of [-4, 2, 8]) { ell(g, x, -19.5, 1, 1); g.fill(); }
      // flame tuft
      g.fillStyle = '#ff9a2a'; g.beginPath(); g.moveTo(-2, -22); g.quadraticCurveTo(2, -32, 0, -28); g.quadraticCurveTo(5, -31, 6, -22); g.closePath(); g.fill();
    } else if (d.hat === 'hood') {
      g.fillStyle = d.hatCol; g.beginPath(); g.arc(1.5, -14, 12.5, Math.PI * 0.85, Math.PI * 2.05); g.closePath(); g.fill();
      g.fillStyle = shade(d.hatCol, 0.2); ell(g, -6, -26, 3, 4, -0.5); g.fill(); ell(g, 6, -27, 3, 4, 0.5); g.fill(); // ears
      g.fillStyle = d.hair; g.beginPath(); g.moveTo(-1, -22); g.lineTo(2, -28); g.lineTo(4, -22); g.lineTo(8, -26); g.lineTo(9, -20); g.closePath(); g.fill();
      g.fillStyle = 'rgba(30,20,60,.55)'; rrect(g, 1, -16.5, 13, 4.5, 2.2); g.fill(); // mask band
      eye(g, 4.5, -13.5, 3, 0.4); eye(g, 10, -13.2, 2.7, 0.4);
    }
    // front arm with the hero's tool
    g.save(); g.translate(8, 2);
    if (d.tool === 'pick') {
      g.strokeStyle = '#9a6233'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-2, 2); g.lineTo(10, -3); g.stroke();
      g.strokeStyle = '#cfd8e2'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(6, -10); g.quadraticCurveTo(12, -6, 12, 3); g.stroke();
    } else if (d.tool === 'rivet') {
      g.fillStyle = '#5b6177'; rrect(g, 0, -4, 11, 5.5, 2); g.fill(); g.fillStyle = '#ffcf3a'; rrect(g, 10, -3.2, 3, 4, 1); g.fill(); g.fillStyle = '#3a3e52'; g.fillRect(2, 0.5, 3, 4);
    } else if (d.tool === 'flame') {
      g.fillStyle = '#7a7f93'; rrect(g, 0, -3.5, 9, 5, 2); g.fill();
      g.fillStyle = '#ff7a2a'; g.beginPath(); g.moveTo(9, -4); g.quadraticCurveTo(17, -2, 9, 2); g.closePath(); g.fill();
      g.fillStyle = '#ffe14d'; g.beginPath(); g.moveTo(9, -2.4); g.quadraticCurveTo(13, -1, 9, 0.8); g.closePath(); g.fill();
    } else if (d.tool === 'dyna') {
      g.fillStyle = '#e8413a'; rrect(g, 1, -8, 5, 11, 1.6); g.fill(); g.fillStyle = '#ff7a6e'; g.fillRect(1.6, -7, 1.4, 9);
      g.strokeStyle = '#4a3a2a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(3.5, -8); g.quadraticCurveTo(6, -12, 8, -11); g.stroke();
      g.fillStyle = '#ffe14d'; ell(g, 8.4, -11.2, 1.6, 1.6); g.fill();
    }
    g.fillStyle = d.skin; ell(g, 0, 0, 3.4, 3.4); g.fill();
    g.restore();
  }

  // ---------- enemies (all facing right) ----------
  function legs(g, n, x0, dx, y, len, f, col) {
    g.strokeStyle = col; g.lineWidth = 2.6;
    for (let i = 0; i < n; i++) { const s = (i + f) % 2 ? 2 : -2; g.beginPath(); g.moveTo(x0 + i * dx, y); g.lineTo(x0 + i * dx + s, y + len); g.stroke(); }
  }
  function drawMite(g, f) { // chomper beetle
    legs(g, 3, -8, 6, 5, 6, f, INK);
    ball(g, -2, 0, 12, 9, '#4fd15a');
    g.fillStyle = '#2f9a3c'; for (const [x, y] of [[-7, -3], [-2, -6], [-9, 3]]) { ell(g, x, y, 2.2, 1.8); g.fill(); }
    ball(g, 9, 1, 7, 6.5, '#7be36a');
    g.fillStyle = '#7a1f3d'; g.beginPath(); g.moveTo(16, -1); g.lineTo(10, 2); g.lineTo(16, 5 + f); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(15, -0.5); g.lineTo(13.5, 1.5); g.lineTo(12.5, -0.3); g.moveTo(15, 4.5 + f); g.lineTo(13.5, 2.8); g.lineTo(12.5, 4.2 + f); g.fill();
    eye(g, 9, -4, 3, 0.8);
  }
  function drawBat(g, f) {
    const up = f ? -10 : 4;
    g.fillStyle = '#8a4dd6';
    g.beginPath(); g.moveTo(-3, 0); g.quadraticCurveTo(-11, up - 4, -17, up); g.quadraticCurveTo(-13, up + 2, -12, up + 5); g.quadraticCurveTo(-8, up + 3, -6, 4); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(3, 0); g.quadraticCurveTo(11, up - 4, 17, up); g.quadraticCurveTo(13, up + 2, 12, up + 5); g.quadraticCurveTo(8, up + 3, 6, 4); g.closePath(); g.fill();
    g.fillStyle = '#6a34ad'; g.beginPath(); g.moveTo(-5, -4); g.lineTo(-6, -12); g.lineTo(-1, -6); g.moveTo(5, -4); g.lineTo(6, -12); g.lineTo(1, -6); g.fill();
    ball(g, 0, 1, 7, 7, '#a56cf0');
    eye(g, -2.4, -0.5, 2.4, 0.6, '#d0102a'); eye(g, 3, -0.5, 2.4, 0.6, '#d0102a');
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-2, 4); g.lineTo(-1.2, 7); g.lineTo(-0.4, 4); g.moveTo(2, 4); g.lineTo(1.2, 7); g.lineTo(0.4, 4); g.fill();
  }
  function drawSpit(g, f) { // goo slug
    const s = f ? 1.06 : 0.96;
    ball(g, -2, 3, 13 * s, 8.5 / s, '#b6e83a');
    g.fillStyle = '#86c21e'; for (const [x, y] of [[-8, 1], [-3, -1], [-6, 6]]) { ell(g, x, y, 1.8, 1.4); g.fill(); }
    g.strokeStyle = '#86c21e'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(5, -2); g.lineTo(7, -11); g.moveTo(1, -2); g.lineTo(1, -12); g.stroke();
    eye(g, 7, -12, 2.8, 0.5); eye(g, 1, -13, 2.8, 0.5);
    g.fillStyle = '#3a5a10'; ell(g, 9, 4, 2.6, f ? 3.4 : 2); g.fill();
  }
  function drawPuff(g, f) { // bomb mushroom
    g.fillStyle = '#fff1d6'; rrect(g, -5, -2, 10, 12, 4); g.fill();
    g.fillStyle = '#e8413a'; g.beginPath(); g.moveTo(-14, 1); g.quadraticCurveTo(-13, -15, 0, -15); g.quadraticCurveTo(13, -15, 14, 1); g.quadraticCurveTo(0, 4, -14, 1); g.fill();
    g.fillStyle = '#fff'; for (const [x, y, r] of [[-7, -6, 2.6], [2, -10, 2.2], [8, -4, 2], [-1, -4, 1.6]]) { ell(g, x, y, r, r); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.4)'; ell(g, -5, -11, 4, 1.6, -0.4); g.fill();
    g.strokeStyle = '#4a3a2a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -15); g.quadraticCurveTo(3, -20, 1, -22); g.stroke();
    g.fillStyle = f ? '#ffe14d' : '#ff8a2a'; ell(g, 1, -22.5, 2.2, 2.2); g.fill();
    eye(g, -1.5, 4, 1.8, 0.7); eye(g, 2.8, 4, 1.8, 0.7);
  }
  function drawGolem(g, f) { // rock bruiser
    ball(g, f ? -11 : -13, 12, 5.5, 3.8, '#6d7590'); ball(g, f ? 13 : 11, 12, 5.5, 3.8, '#6d7590');
    g.fillStyle = '#8a93b0';
    g.beginPath(); g.moveTo(-15, 8); g.lineTo(-17, -5); g.lineTo(-9, -16); g.lineTo(6, -17); g.lineTo(16, -7); g.lineTo(15, 8); g.lineTo(6, 13); g.lineTo(-8, 13); g.closePath(); g.fill();
    g.fillStyle = '#a9b2cf'; g.beginPath(); g.moveTo(-13, 2); g.lineTo(-14, -5); g.lineTo(-8, -13); g.lineTo(5, -14); g.lineTo(12, -7); g.lineTo(3, -4); g.closePath(); g.fill();
    g.fillStyle = '#6d7590'; g.fillRect(-15, 6, 30, 3);
    g.fillStyle = '#4fd15a'; ell(g, -6, -14, 5, 2.6); g.fill(); // moss cap
    g.strokeStyle = '#ff9a2a'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-8, 2); g.lineTo(-2, 5); g.lineTo(4, 2); g.stroke();
    eye(g, 5, -6, 3, 1, '#d0102a'); eye(g, 11, -5, 2.6, 1, '#d0102a');
  }
  function drawTusk(g, f) { // charging rhino beetle
    legs(g, 3, -8, 6, 6, 6, f, INK);
    ball(g, -3, 0, 13, 10, '#ff7a2a');
    g.fillStyle = '#d8541a'; g.fillRect(-3.6, -9.5, 1.2, 19);
    ball(g, 10, 2, 6, 6, '#ffa04a');
    g.fillStyle = '#fff3d6'; g.beginPath(); g.moveTo(12, -2); g.quadraticCurveTo(20, -6, 21, -15); g.quadraticCurveTo(16, -8, 11, -6); g.closePath(); g.fill();
    eye(g, 10, -1, 2.6, 1);
  }
  function drawWorm(g, f) {
    const w = f ? 1.5 : -1.5;
    ball(g, -9, 6 + w, 6, 5, '#ff6fa8'); ball(g, -2, 3 - w, 7, 6, '#ff86b6'); ball(g, 6, -1 + w, 8, 7.5, '#ff9cc4');
    g.fillStyle = '#7a1f3d'; ell(g, 12, 1 + w, 3, 4); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(13, -2 + w); g.lineTo(12, 0 + w); g.lineTo(14, 0 + w); g.fill();
    eye(g, 7, -5 + w, 2.8, 0.6);
  }
  function drawShroom(g, f) { // healer
    g.fillStyle = '#fff1d6'; rrect(g, -5, -1, 10, 12, 4); g.fill();
    g.fillStyle = '#3bb8ff'; g.beginPath(); g.moveTo(-14, 2); g.quadraticCurveTo(-12, -16, 0, -16); g.quadraticCurveTo(12, -16, 14, 2); g.quadraticCurveTo(0, 5, -14, 2); g.fill();
    g.fillStyle = '#fff'; g.fillRect(-1.6, -12, 3.2, 9); g.fillRect(-4.5, -9, 9, 3.2); // plus
    g.fillStyle = 'rgba(255,255,255,.4)'; ell(g, -7, -9, 3, 1.5, -0.5); g.fill();
    if (f) { g.fillStyle = '#b8ffcf'; for (const [x, y] of [[-12, -16], [12, -18], [0, -21]]) { ell(g, x, y, 1.4, 1.4); g.fill(); } }
    eye(g, -1.5, 4.5, 1.8, 0); eye(g, 2.8, 4.5, 1.8, 0);
  }
  function drawGloom(g, f) { // ghost blob that splits
    g.fillStyle = '#c86bff';
    g.beginPath(); g.moveTo(-10, 8); g.lineTo(-10, -2); g.quadraticCurveTo(-10, -12, 0, -12); g.quadraticCurveTo(10, -12, 10, -2); g.lineTo(10, 8);
    const k = f ? 1 : -1;
    g.quadraticCurveTo(7, 5 + 3 * k, 5, 8); g.quadraticCurveTo(2.5, 5 - 3 * k, 0, 8); g.quadraticCurveTo(-2.5, 5 + 3 * k, -5, 8); g.quadraticCurveTo(-7, 5 - 3 * k, -10, 8); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-7, -9); g.lineTo(-9, -16); g.lineTo(-3, -11); g.moveTo(7, -9); g.lineTo(9, -16); g.lineTo(3, -11); g.fill();
    g.fillStyle = 'rgba(255,255,255,.45)'; ell(g, -4, -7, 3, 1.6, -0.5); g.fill();
    g.fillStyle = '#7a0a4a'; g.beginPath(); g.arc(3, 4, 2.4, 0, Math.PI); g.fill();
    eye(g, 0, -2, 2.6, 0.7, '#7a0a4a'); eye(g, 6, -2, 2.4, 0.7, '#7a0a4a');
  }
  function drawBoss(g, f) { // King Crusher: a huge crowned drill-mole
    ball(g, -30, 20, 9, 6, '#6a3fb0'); ball(g, 20, 24, 9, 6, '#6a3fb0');
    ball(g, -8, 2, 42, 32, '#8a55d6');
    g.fillStyle = '#b48cf0'; ell(g, -12, 12, 22, 14); g.fill(); // belly
    // drill snout
    g.save(); g.translate(30, 4);
    g.fillStyle = '#cfd8e2'; g.beginPath(); g.moveTo(0, -12); g.lineTo(26, 0); g.lineTo(0, 12); g.closePath(); g.fill();
    g.strokeStyle = '#8a93b0'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const x = 4 + i * 5 + (f ? 2 : 0); g.beginPath(); g.moveTo(x, -10 + x * 0.45); g.lineTo(x + 3, 10 - x * 0.45); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -12); g.lineTo(26, 0); g.lineTo(0, 12); g.stroke();
    g.restore();
    // mouth
    g.fillStyle = '#5a1030'; g.beginPath(); g.ellipse(16, 18, 12, f ? 8 : 5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(7 + i * 5, 13); g.lineTo(9.5 + i * 5, 17); g.lineTo(12 + i * 5, 13); g.fill(); }
    // claws
    for (const [x, y] of [[-34, -4], [6, 28]]) { g.fillStyle = '#ffd23a'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + k * 5, y); g.lineTo(x + k * 5 + 2, y + 8); g.lineTo(x + k * 5 + 4, y); g.fill(); } }
    eye(g, 8, -10, 6, 1, '#d0102a'); eye(g, 22, -8, 5, 1, '#d0102a');
    // crown
    g.fillStyle = '#ffd23a'; g.beginPath(); g.moveTo(-12, -26); g.lineTo(-14, -42); g.lineTo(-6, -34); g.lineTo(0, -46); g.lineTo(6, -34); g.lineTo(14, -42); g.lineTo(12, -26); g.closePath(); g.fill();
    g.fillStyle = '#ff3a6a'; ell(g, 0, -31, 2.6, 2.6); g.fill(); g.fillStyle = '#3bb8ff'; ell(g, -8, -30, 2, 2); g.fill(); ell(g, 8, -30, 2, 2); g.fill();
    g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-12, -26); g.lineTo(-14, -42); g.lineTo(-6, -34); g.lineTo(0, -46); g.lineTo(6, -34); g.lineTo(14, -42); g.lineTo(12, -26); g.closePath(); g.stroke();
  }

  const ENEMY_ART = {
    mite: { w: 40, h: 30, ox: 20, oy: 15, draw: drawMite },
    bat: { w: 40, h: 34, ox: 20, oy: 17, draw: drawBat },
    spit: { w: 36, h: 36, ox: 18, oy: 20, draw: drawSpit },
    puff: { w: 32, h: 40, ox: 16, oy: 26, draw: drawPuff },
    golem: { w: 40, h: 38, ox: 20, oy: 19, draw: drawGolem },
    tusk: { w: 46, h: 36, ox: 22, oy: 18, draw: drawTusk },
    worm: { w: 36, h: 28, ox: 18, oy: 14, draw: drawWorm },
    shroom: { w: 32, h: 40, ox: 16, oy: 24, draw: drawShroom },
    gloom: { w: 26, h: 26, ox: 13, oy: 13, draw: drawGloom },
    boss: { w: 120, h: 100, ox: 58, oy: 52, draw: drawBoss },
  };

  function makeActors(heroes, scale) {
    const out = { dwarf: {}, enemy: {}, elite: {} };
    for (const d of heroes) out.dwarf[d.id] = [0, 1].map((f) => outline(sprite(40, 48, scale, 20, 32, (g) => drawHero(g, d, f)), scale, 1.5));
    for (const k in ENEMY_ART) {
      const a = ENEMY_ART[k];
      const raw = [0, 1].map((f) => sprite(a.w, a.h, scale, a.ox, a.oy, (g) => a.draw(g, f)));
      out.enemy[k] = raw.map((c) => outline(c, scale, k === 'boss' ? 2.2 : 1.5));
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
    const raw = sprite(40, 44, sc, 20, 32, (g) => drawHero(g, d, 0));
    portraitCache[d.id] = outline(raw, sc, 1.5).toDataURL();
    return portraitCache[d.id];
  }

  root.GD_ART = { INK, BLOCK_H, rng, shade, sprite, outline, ball, ell, makeFloor, makeBlock, makeActors, makeBits, icon, dwarfPortrait, ENEMY_ART, drawHero };
})(this);
