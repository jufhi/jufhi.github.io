/* Frostfit art: ice blocks, frozen fish, thick ice and rocks, all drawn on canvas (no image files).
   Every sprite is drawn once per size into an offscreen canvas and then reused. */
(function (root) {
  'use strict';

  // [light, mid, dark] for colours 1..7
  const PALETTE = [
    null,
    ['#c4f4ff', '#4fd8ff', '#1595c9'], // ice blue
    ['#bcd5ff', '#4a8dff', '#2350c4'], // sapphire
    ['#e2d3ff', '#9b6bff', '#5d32c7'], // violet
    ['#ffd0e7', '#ff6fb5', '#d1307d'], // pink
    ['#c6ffe8', '#3fe0a8', '#139a6c'], // mint
    ['#fff1b8', '#ffc93c', '#d48a00'], // gold
    ['#ffd6c9', '#ff7a59', '#cc4127'], // coral
  ];
  const FISH_BODY = new (root.Path2D || function () {})('M34 16c-6 9-18 11-27 3 9-10 21-10 27-3z');
  const FISH_TAIL = new (root.Path2D || function () {})('M33 16l11-9v18z');
  const FISH_FIN = new (root.Path2D || function () {})('M14 9c4-4 9-4 13 0');

  const cache = new Map();
  function sprite(keyName, px, draw) {
    const k = keyName + '@' + px;
    let c = cache.get(k);
    if (!c) {
      c = document.createElement('canvas');
      c.width = c.height = px;
      draw(c.getContext('2d'), px);
      cache.set(k, c);
      if (cache.size > 400) cache.delete(cache.keys().next().value);
    }
    return c;
  }

  function rr(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  }

  function shine(g, p, a) {
    g.save();
    g.globalAlpha = a;
    g.fillStyle = '#fff';
    g.beginPath(); g.ellipse(p * 0.31, p * 0.25, p * 0.15, p * 0.065, -0.55, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(p * 0.55, p * 0.18, p * 0.035, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function cube(g, p, light, mid, dark, alpha) {
    const m = p * 0.045, r = p * 0.2;
    g.save();
    g.globalAlpha = alpha == null ? 1 : alpha;
    // lip (bottom side)
    rr(g, m, m, p - 2 * m, p - 2 * m, r);
    g.fillStyle = dark; g.fill();
    // top face
    const gr = g.createLinearGradient(0, m, 0, p - m);
    gr.addColorStop(0, light); gr.addColorStop(0.55, mid); gr.addColorStop(1, mid);
    rr(g, m, m, p - 2 * m, p - 2 * m - p * 0.085, r);
    g.fillStyle = gr; g.fill();
    // inner bevel
    rr(g, p * 0.17, p * 0.15, p * 0.66, p * 0.6, r * 0.65);
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.fill();
    g.lineWidth = Math.max(1, p * 0.025); g.strokeStyle = 'rgba(255,255,255,0.28)'; g.stroke();
    g.restore();
  }

  function drawFish(g, cx, cy, w, alpha, flip) {
    g.save();
    g.globalAlpha = alpha == null ? 1 : alpha;
    g.translate(cx, cy);
    const s = w / 48;
    g.scale(flip ? -s : s, s);
    g.translate(-24, -16);
    g.lineJoin = 'round'; g.lineWidth = 3.8; g.strokeStyle = '#983617';
    g.stroke(FISH_TAIL); g.stroke(FISH_BODY);
    g.fillStyle = '#ff7a1c'; g.fill(FISH_TAIL);
    g.fillStyle = '#ff9a3c'; g.fill(FISH_BODY);
    g.strokeStyle = '#ff7a1c'; g.lineWidth = 3; g.lineCap = 'round'; g.stroke(FISH_FIN);
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath(); g.ellipse(20, 13, 7, 2.5, -0.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1b2a4a'; g.beginPath(); g.arc(13, 15, 2.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(12.2, 14.2, 0.9, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function frost(g, p) {
    // cracks and frost on thick ice
    g.save();
    g.strokeStyle = 'rgba(90,150,200,0.55)'; g.lineWidth = Math.max(1, p * 0.03); g.lineCap = 'round';
    g.beginPath();
    g.moveTo(p * 0.2, p * 0.62); g.lineTo(p * 0.42, p * 0.5); g.lineTo(p * 0.5, p * 0.66); g.lineTo(p * 0.74, p * 0.56);
    g.moveTo(p * 0.42, p * 0.5); g.lineTo(p * 0.38, p * 0.3);
    g.stroke();
    // snow cap
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(p * 0.1, p * 0.24);
    g.quadraticCurveTo(p * 0.18, p * 0.04, p * 0.4, p * 0.1);
    g.quadraticCurveTo(p * 0.55, p * 0.02, p * 0.7, p * 0.1);
    g.quadraticCurveTo(p * 0.92, p * 0.06, p * 0.9, p * 0.26);
    g.quadraticCurveTo(p * 0.78, p * 0.2, p * 0.66, p * 0.26);
    g.quadraticCurveTo(p * 0.5, p * 0.18, p * 0.36, p * 0.27);
    g.quadraticCurveTo(p * 0.2, p * 0.2, p * 0.1, p * 0.24);
    g.fill();
    g.restore();
  }

  const DRAW = {
    block(g, p, color) {
      const c = PALETTE[color] || PALETTE[1];
      cube(g, p, c[0], c[1], c[2]);
      shine(g, p, 0.75);
    },
    fish(g, p) {
      cube(g, p, '#effcff', '#a6e6fb', '#5fb4d9');
      drawFish(g, p * 0.47, p * 0.49, p * 0.95, 1, false);
      g.fillStyle = 'rgba(255,255,255,.75)';
      g.beginPath(); g.arc(p * 0.76, p * 0.3, p * 0.045, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(p * 0.83, p * 0.2, p * 0.03, 0, Math.PI * 2); g.fill();
      // ice over the fish
      g.save(); g.globalAlpha = 0.08; rr(g, p * 0.1, p * 0.1, p * 0.8, p * 0.7, p * 0.15); g.fillStyle = '#e6f8ff'; g.fill(); g.restore();
      shine(g, p, 0.85);
    },
    thick(g, p) {
      cube(g, p, '#ffffff', '#d4ecfb', '#8fbfe0');
      frost(g, p);
      shine(g, p, 0.5);
    },
    thickFish(g, p) {
      cube(g, p, '#ffffff', '#d4ecfb', '#8fbfe0');
      drawFish(g, p * 0.47, p * 0.51, p * 0.93, 0.9, false);
      g.save(); g.globalAlpha = 0.23; rr(g, p * 0.1, p * 0.1, p * 0.8, p * 0.7, p * 0.15); g.fillStyle = '#ffffff'; g.fill(); g.restore();
      frost(g, p);
    },
    // ice bomb: a dark blue frost orb with a spark fuse; the countdown is drawn by the game
    bomb(g, p) {
      cube(g, p, '#8fd0ff', '#3c7fd6', '#1d4a8f');
      const cx = p * 0.5, cy = p * 0.52, r = p * 0.27;
      const gr = g.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
      gr.addColorStop(0, '#5a6c8c'); gr.addColorStop(1, '#141c2e');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9aa7b8'; rr(g, cx - p * 0.07, cy - r - p * 0.06, p * 0.14, p * 0.09, p * 0.02); g.fill();
      g.strokeStyle = '#d9b36a'; g.lineWidth = Math.max(1, p * 0.035); g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx, cy - r - p * 0.05); g.quadraticCurveTo(cx + p * 0.1, cy - r - p * 0.16, cx + p * 0.18, cy - r - p * 0.1); g.stroke();
      g.fillStyle = '#ffcf4a'; g.beginPath(); g.arc(cx + p * 0.19, cy - r - p * 0.1, p * 0.05, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(cx - r * 0.35, cy - r * 0.4, r * 0.25, r * 0.13, -0.6, 0, Math.PI * 2); g.fill();
    },
    rock(g, p) {
      const m = p * 0.06;
      g.save();
      g.beginPath();
      g.moveTo(m + p * 0.1, p - m);
      g.lineTo(m, p * 0.55); g.lineTo(p * 0.16, p * 0.2); g.lineTo(p * 0.5, m + p * 0.04); g.lineTo(p * 0.84, p * 0.18);
      g.lineTo(p - m, p * 0.58); g.lineTo(p - m - p * 0.08, p - m); g.closePath();
      const gr = g.createLinearGradient(0, 0, 0, p);
      gr.addColorStop(0, '#b8c4d4'); gr.addColorStop(1, '#55627a');
      g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(30,40,60,.35)'; g.lineWidth = Math.max(1, p * 0.03); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.18)';
      g.beginPath(); g.moveTo(p * 0.16, p * 0.22); g.lineTo(p * 0.5, p * 0.1); g.lineTo(p * 0.42, p * 0.5); g.lineTo(p * 0.12, p * 0.56); g.closePath(); g.fill();
      g.fillStyle = 'rgba(30,40,60,.3)';
      [[0.62, 0.62, 0.04], [0.35, 0.76, 0.03], [0.72, 0.8, 0.025]].forEach(([x, y, r]) => { g.beginPath(); g.arc(p * x, p * y, p * r, 0, Math.PI * 2); g.fill(); });
      // snow on top
      g.fillStyle = '#fff';
      g.beginPath();
      g.moveTo(p * 0.16, p * 0.22); g.lineTo(p * 0.5, p * 0.1); g.lineTo(p * 0.84, p * 0.2);
      g.quadraticCurveTo(p * 0.74, p * 0.3, p * 0.62, p * 0.24); g.quadraticCurveTo(p * 0.48, p * 0.32, p * 0.36, p * 0.25); g.quadraticCurveTo(p * 0.24, p * 0.32, p * 0.16, p * 0.22);
      g.fill();
      g.restore();
    },
    slot(g, p) {
      const m = p * 0.06;
      rr(g, m, m, p - 2 * m, p - 2 * m, p * 0.18);
      g.fillStyle = 'rgba(160,215,255,0.13)'; g.fill();
      g.strokeStyle = 'rgba(190,230,255,0.12)'; g.lineWidth = Math.max(1, p * 0.02); g.stroke();
    },
  };

  function px(size) { return Math.max(4, Math.round(size * (root.devicePixelRatio || 1))); }

  // Draws one cell. kind uses FrostLogic.K values.
  function cell(g, x, y, s, color, kind, alpha) {
    if (!color) return;
    let name, fn;
    switch (kind) {
      case 1: name = 'fish'; fn = (c, p) => DRAW.fish(c, p); break;
      case 2: name = 'thick'; fn = (c, p) => DRAW.thick(c, p); break;
      case 3: name = 'rock'; fn = (c, p) => DRAW.rock(c, p); break;
      case 4: name = 'thickFish'; fn = (c, p) => DRAW.thickFish(c, p); break;
      case 5: name = 'bomb'; fn = (c, p) => DRAW.bomb(c, p); break;
      default: name = 'b' + color; fn = (c, p) => DRAW.block(c, p, color);
    }
    const P = px(s);
    const img = sprite(name, P, fn);
    if (alpha != null && alpha < 1) { g.save(); g.globalAlpha *= alpha; g.drawImage(img, x, y, s, s); g.restore(); }
    else g.drawImage(img, x, y, s, s);
  }
  function slot(g, x, y, s) { g.drawImage(sprite('slot', px(s), (c, p) => DRAW.slot(c, p)), x, y, s, s); }

  // Board panel: frosted glass with snow along the top edge.
  function panel(g, x, y, w, h) {
    g.save();
    rr(g, x, y, w, h, w * 0.05);
    g.fillStyle = 'rgba(8,28,72,0.62)'; g.fill();
    g.lineWidth = 3; g.strokeStyle = 'rgba(190,235,255,0.55)'; g.stroke();
    rr(g, x + 5, y + 5, w - 10, h - 10, w * 0.04);
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(190,235,255,0.15)'; g.stroke();
    // snow lumps
    g.fillStyle = '#f4fbff';
    g.beginPath();
    const n = 9, lump = w / n;
    g.moveTo(x + w * 0.04, y + 2);
    for (let i = 0; i < n; i++) {
      const cx = x + lump * (i + 0.5);
      const hh = (i % 3 === 1 ? 0.5 : 0.32) * lump;
      g.quadraticCurveTo(cx, y - hh, Math.min(x + w * 0.96, cx + lump / 2), y + 2);
    }
    g.quadraticCurveTo(x + w * 0.5, y + lump * 0.32, x + w * 0.04, y + 2);
    g.fill();
    g.restore();
  }

  root.FrostArt = { PALETTE, cell, slot, panel, drawFish, rr };
})(this);
