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
      g.fillStyle = shade(col, rnd() < 0.5 ? -0.18 : 0.1);
      blob(g, rnd() * T, rnd() * T, 3 + rnd() * 6, rnd, 7); g.fill();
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
      for (let i = 0; i < 6; i++) {
        g.fillStyle = shade(P.floor, rnd() < 0.5 ? -0.25 : 0.12);
        blob(g, rnd() * T, rnd() * T, 1 + rnd() * 2.5, rnd, 6); g.fill();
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

  function makeTiles(P, scale, T) {
    const out = {};
    for (let type = 0; type <= 7; type++) {
      out[type] = [];
      for (let v = 0; v < 4; v++) out[type].push(sprite(T, T, scale, 0, 0, (g) => drawTile(g, type, P, v, T)));
    }
    return out;
  }

  // ---------- dwarves ----------
  function drawDwarf(g, d, frame) {
    const step = frame % 2 === 0 ? 1 : -1;
    const bob = frame % 2 === 0 ? 0 : -1;
    // pick on the back
    g.strokeStyle = '#6b4424'; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(-9, 6 + bob); g.lineTo(-2, -14 + bob); g.stroke();
    g.strokeStyle = '#a9b0b8'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-8, -15 + bob); g.quadraticCurveTo(-2, -18 + bob, 4, -14 + bob); g.stroke();
    // boots
    g.fillStyle = '#2b1d14';
    g.beginPath(); g.ellipse(-4 + step * 2, 13, 4.6, 3.2, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(5 - step * 2, 13, 4.6, 3.2, 0, 0, 7); g.fill();
    // body
    g.fillStyle = shade(d.tunic, -0.25);
    g.beginPath(); g.ellipse(0, 4 + bob, 11, 10, 0, 0, 7); g.fill();
    g.fillStyle = d.tunic;
    g.beginPath(); g.ellipse(-1, 3 + bob, 10, 9, 0, 0, 7); g.fill();
    g.fillStyle = '#3a2416'; g.fillRect(-10, 6 + bob, 20, 3.4);
    g.fillStyle = d.trim; g.fillRect(-2, 5.6 + bob, 4.6, 4.2);
    // arm
    g.fillStyle = shade(d.tunic, -0.12);
    g.beginPath(); g.ellipse(-8, 4 + bob, 3.6, 5, 0.3, 0, 7); g.fill();
    g.fillStyle = '#e9b48c'; g.beginPath(); g.arc(-9, 8.5 + bob, 2.6, 0, 7); g.fill();
    // braids
    if (d.braids) {
      g.fillStyle = shade(d.beard, -0.1);
      for (const bx of [-6, 9]) { for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(bx, -4 + k * 4 + bob, 2.6 - k * 0.3, 0, 7); g.fill(); } }
    }
    // head
    g.fillStyle = '#e9b48c'; g.beginPath(); g.arc(2, -8 + bob, 7.5, 0, 7); g.fill();
    // beard
    g.fillStyle = shade(d.beard, -0.2);
    g.beginPath(); g.moveTo(-4, -7 + bob); g.quadraticCurveTo(-5, 6 + bob, 4, 9 + bob); g.quadraticCurveTo(13, 4 + bob, 10.5, -7 + bob); g.closePath(); g.fill();
    g.fillStyle = d.beard;
    g.beginPath(); g.moveTo(-2.5, -7 + bob); g.quadraticCurveTo(-3, 4 + bob, 4.5, 7 + bob); g.quadraticCurveTo(11, 2 + bob, 10, -7 + bob); g.closePath(); g.fill();
    g.strokeStyle = shade(d.beard, -0.35); g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(2, -2 + bob); g.lineTo(3, 4 + bob); g.moveTo(6, -2 + bob); g.lineTo(6.5, 4 + bob); g.stroke();
    // nose and eye
    g.fillStyle = '#d98a6c'; g.beginPath(); g.arc(8.2, -7 + bob, 2.8, 0, 7); g.fill();
    g.fillStyle = '#1b120c'; g.beginPath(); g.arc(5.4, -10.4 + bob, 1.2, 0, 7); g.fill();
    // helmet
    g.fillStyle = '#7d858c';
    g.beginPath(); g.arc(2, -11 + bob, 8.6, Math.PI, 0); g.closePath(); g.fill();
    g.fillStyle = '#a7b0b8'; g.beginPath(); g.arc(0.5, -13 + bob, 5, Math.PI * 1.1, Math.PI * 1.6); g.lineTo(0.5, -13 + bob); g.fill();
    g.fillStyle = '#5c636a'; g.fillRect(-7.5, -12 + bob, 19.5, 2.6);
    // lamp
    g.fillStyle = '#3a3d40'; g.fillRect(7.5, -17.5 + bob, 4.5, 5);
    g.fillStyle = '#ffe58a'; g.beginPath(); g.arc(11, -15 + bob, 2.4, 0, 7); g.fill();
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
    boss: { w: 104, h: 84, ox: 56, oy: 42, draw: drawBoss, eyes: [[18, -12], [24, -8], [18, 12]], eye: '#ff4a6a' },
  };

  function makeActors(dwarves, scale) {
    const out = { dwarf: {}, enemy: {} };
    for (const d of dwarves) {
      out.dwarf[d.id] = [0, 1].map((f) => sprite(36, 40, scale, 18, 22, (g) => drawDwarf(g, d, f)));
    }
    for (const k in ENEMY_ART) {
      const a = ENEMY_ART[k];
      out.enemy[k] = [0, 1].map((f) => sprite(a.w, a.h, scale, a.ox, a.oy, (g) => a.draw(g, f)));
    }
    return out;
  }

  // ---------- small things: projectiles and pickups ----------
  function makeBits(scale, P) {
    return {
      pick: sprite(24, 24, scale, 12, 12, (g) => {
        g.strokeStyle = '#7a4c28'; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, 8); g.lineTo(5, -5); g.stroke();
        g.strokeStyle = '#c4ccd4'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(-3, -10); g.quadraticCurveTo(5, -8, 9, 1); g.stroke();
        g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(-1, -9); g.quadraticCurveTo(4, -7, 7, -2); g.stroke();
      }),
      rivet: sprite(14, 8, scale, 7, 4, (g) => {
        g.fillStyle = '#ffd35a'; g.beginPath(); g.ellipse(0, 0, 6, 2.4, 0, 0, 7); g.fill();
        g.fillStyle = '#fff6c8'; g.beginPath(); g.ellipse(2, -0.5, 3, 1, 0, 0, 7); g.fill();
      }),
      dyna: sprite(16, 22, scale, 8, 11, (g) => {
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
  }

  // ---------- icons for upgrade cards (drawn at 64 x 64) ----------
  const ICONS = {
    pick: (g) => { g.strokeStyle = '#8a5a2e'; g.lineWidth = 7; g.beginPath(); g.moveTo(16, 50); g.lineTo(42, 22); g.stroke(); g.strokeStyle = '#cfd6dd'; g.lineWidth = 8; g.beginPath(); g.moveTo(20, 12); g.quadraticCurveTo(44, 12, 54, 34); g.stroke(); },
    rivet: (g) => { g.fillStyle = '#6b737a'; g.fillRect(10, 26, 30, 14); g.fillStyle = '#9aa3ab'; g.fillRect(10, 26, 30, 5); g.fillStyle = '#5a3a22'; g.fillRect(14, 38, 9, 16); g.fillStyle = '#ffd35a'; g.beginPath(); g.ellipse(50, 33, 9, 4, 0, 0, 7); g.fill(); },
    flame: (g) => { g.fillStyle = '#ff6a2a'; g.beginPath(); g.moveTo(32, 56); g.quadraticCurveTo(8, 44, 22, 22); g.quadraticCurveTo(24, 32, 30, 32); g.quadraticCurveTo(26, 14, 38, 6); g.quadraticCurveTo(36, 22, 46, 28); g.quadraticCurveTo(56, 46, 32, 56); g.fill(); g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(32, 54); g.quadraticCurveTo(20, 46, 28, 34); g.quadraticCurveTo(32, 42, 36, 36); g.quadraticCurveTo(44, 46, 32, 54); g.fill(); },
    wisp: (g) => { g.fillStyle = 'rgba(255,230,140,.35)'; g.beginPath(); g.arc(32, 32, 24, 0, 7); g.fill(); g.fillStyle = '#fff1b0'; g.beginPath(); g.ellipse(22, 28, 12, 8, -0.5, 0, 7); g.ellipse(42, 28, 12, 8, 0.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(32, 32, 4, 11, 0, 0, 7); g.fill(); },
    dyna: (g) => { g.fillStyle = '#c8322a'; g.fillRect(14, 20, 11, 34); g.fillRect(27, 20, 11, 34); g.fillStyle = '#e8574a'; g.fillRect(14, 20, 4, 34); g.fillRect(27, 20, 4, 34); g.fillStyle = '#3a2a20'; g.fillRect(12, 32, 28, 5); g.strokeStyle = '#d9c9a0'; g.lineWidth = 3; g.beginPath(); g.moveTo(26, 20); g.quadraticCurveTo(36, 8, 46, 12); g.stroke(); g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(48, 11, 5, 0, 7); g.fill(); },
    quake: (g) => { g.strokeStyle = '#ffd35a'; g.lineWidth = 4; g.beginPath(); g.ellipse(32, 48, 26, 9, 0, 0, 7); g.stroke(); g.fillStyle = '#5a3a22'; g.beginPath(); g.moveTo(20, 46); g.lineTo(22, 12); g.lineTo(38, 12); g.lineTo(38, 36); g.lineTo(50, 40); g.lineTo(50, 48); g.closePath(); g.fill(); g.fillStyle = '#7a5232'; g.fillRect(22, 12, 16, 6); },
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
    gold: (g) => { g.fillStyle = '#8a5e12'; g.beginPath(); g.arc(34, 34, 22, 0, 7); g.fill(); g.fillStyle = '#f5c531'; g.beginPath(); g.arc(32, 32, 22, 0, 7); g.fill(); g.fillStyle = '#fff2a8'; g.beginPath(); g.arc(24, 24, 6, 0, 7); g.fill(); },
  };
  const iconCache = {};
  function icon(name) {
    if (iconCache[name]) return iconCache[name];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); g.scale(2, 2); g.lineCap = 'round'; g.lineJoin = 'round';
    (ICONS[name] || ICONS.gold)(g);
    iconCache[name] = c.toDataURL();
    return iconCache[name];
  }
  function dwarfPortrait(d, size) {
    const c = sprite(40, 40, size / 40, 19, 22, (g) => drawDwarf(g, d, 0));
    return c.toDataURL();
  }

  root.GD_ART = { rng, shade, sprite, makeTiles, makeActors, makeBits, icon, dwarfPortrait, ENEMY_ART, drawDwarf };
})(this);
