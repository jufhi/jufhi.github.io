/* Tidepool Trio: all sea creatures are drawn in code on a canvas (no image files).
   drawPiece(g, tier, size) draws inside a size x size box at the current origin. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;

  // tier colors used for the soft badge behind each creature and for effects
  const COLORS = [null, '#9be7ff', '#ff9cc2', '#ffa64d', '#ff5b4d', '#ffd23f', '#b07cff', '#5fd17a', '#ffcf5c', '#4f8dff', '#ffe27a'];
  const NAMES = {
    en: [null, 'Bubble', 'Shell', 'Starfish', 'Crab', 'Fish', 'Octopus', 'Turtle', 'Puffer', 'Whale', 'Golden Pearl'],
    ru: [null, 'Пузырёк', 'Ракушка', 'Морская звезда', 'Краб', 'Рыбка', 'Осьминог', 'Черепаха', 'Рыба-ёж', 'Кит', 'Золотая жемчужина'],
  };

  function rg(g, x, y, r, stops) {
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s));
    return gr;
  }
  function lg(g, y0, y1, stops) {
    const gr = g.createLinearGradient(0, y0, 0, y1);
    stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s));
    return gr;
  }
  let closed = false;
  function eyes(g, x, y, gap, r, look) {
    look = look || 0;
    if (closed) {
      g.strokeStyle = '#1d2340'; g.lineWidth = Math.max(1.5, r * 0.38); g.lineCap = 'round';
      [-1, 1].forEach((d) => { g.beginPath(); g.arc(x + d * gap, y - r * 0.2, r * 0.75, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); });
      return;
    }
    [-1, 1].forEach((d) => {
      const ex = x + d * gap;
      g.fillStyle = '#fff';
      g.beginPath(); g.ellipse(ex, y, r, r * 1.12, 0, 0, TAU); g.fill();
      g.fillStyle = '#1d2340';
      g.beginPath(); g.arc(ex + look * r * 0.25, y + r * 0.12, r * 0.62, 0, TAU); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(ex + look * r * 0.25 - r * 0.22, y - r * 0.18, r * 0.24, 0, TAU); g.fill();
    });
  }
  function smile(g, x, y, w, lw) {
    g.strokeStyle = '#3a1730'; g.lineWidth = lw; g.lineCap = 'round';
    g.beginPath(); g.arc(x, y - w * 0.3, w * 0.55, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  }
  function cheeks(g, x, y, gap, r) {
    g.fillStyle = 'rgba(255,90,120,.45)';
    [-1, 1].forEach((d) => { g.beginPath(); g.ellipse(x + d * gap, y, r, r * 0.65, 0, 0, TAU); g.fill(); });
  }
  function outline(g, w) { g.lineWidth = w; g.strokeStyle = 'rgba(30,20,60,.55)'; g.lineJoin = 'round'; g.stroke(); }
  function shine(g, x, y, rx, ry, a) {
    g.fillStyle = 'rgba(255,255,255,' + (a || 0.55) + ')';
    g.beginPath(); g.ellipse(x, y, rx, ry, -0.5, 0, TAU); g.fill();
  }

  const DRAW = {
    1(g, s) { // bubble
      const c = s / 2, r = s * 0.3;
      g.fillStyle = rg(g, c, c, r, ['rgba(255,255,255,.95)', 'rgba(170,235,255,.75)', 'rgba(90,190,240,.85)']);
      g.beginPath(); g.arc(c, c, r, 0, TAU); g.fill();
      g.lineWidth = s * 0.03; g.strokeStyle = 'rgba(40,120,190,.7)'; g.stroke();
      shine(g, c - r * 0.4, c - r * 0.45, r * 0.28, r * 0.16, 0.95);
      g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(c + r * 0.45, c + r * 0.4, r * 0.1, 0, TAU); g.fill();
      eyes(g, c, c + r * 0.05, r * 0.32, r * 0.17);
      smile(g, c, c + r * 0.42, r * 0.26, s * 0.025);
      // tiny bubbles
      g.fillStyle = 'rgba(255,255,255,.75)'; g.strokeStyle = 'rgba(40,120,190,.5)'; g.lineWidth = s * 0.015;
      [[0.82, 0.24, 0.05], [0.9, 0.38, 0.03]].forEach((b) => { g.beginPath(); g.arc(s * b[0], s * b[1], s * b[2], 0, TAU); g.fill(); g.stroke(); });
    },
    2(g, s) { // scallop shell
      const c = s / 2, top = s * 0.18, bot = s * 0.78, w = s * 0.36;
      g.beginPath();
      g.moveTo(c, bot);
      g.lineTo(c - w * 0.3, bot);
      g.quadraticCurveTo(c - w * 1.1, s * 0.58, c - w * 0.95, s * 0.38);
      g.quadraticCurveTo(c - w * 0.6, top, c, top);
      g.quadraticCurveTo(c + w * 0.6, top, c + w * 0.95, s * 0.38);
      g.quadraticCurveTo(c + w * 1.1, s * 0.58, c + w * 0.3, bot);
      g.closePath();
      g.fillStyle = rg(g, c, s * 0.45, s * 0.42, ['#ffe1ec', '#ff9cc2', '#e0558c']);
      g.fill(); outline(g, s * 0.028);
      g.save(); g.clip();
      g.strokeStyle = 'rgba(190,50,110,.45)'; g.lineWidth = s * 0.022;
      for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(c, bot + s * 0.02); g.lineTo(c + k * w * 0.36, top - s * 0.02); g.stroke(); }
      g.restore();
      // hinge
      g.fillStyle = '#f07aa6'; g.beginPath();
      g.moveTo(c - w * 0.45, bot - s * 0.02); g.lineTo(c + w * 0.45, bot - s * 0.02); g.lineTo(c + w * 0.3, bot + s * 0.08); g.lineTo(c - w * 0.3, bot + s * 0.08); g.closePath();
      g.fill(); outline(g, s * 0.022);
      shine(g, c - w * 0.45, s * 0.32, s * 0.08, s * 0.04);
      eyes(g, c, s * 0.48, s * 0.1, s * 0.055);
      cheeks(g, c, s * 0.58, s * 0.17, s * 0.04);
      smile(g, c, s * 0.62, s * 0.08, s * 0.022);
    },
    3(g, s) { // starfish
      const c = s / 2, cy = s * 0.53, R = s * 0.4, r = s * 0.19;
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r : R;
        const x = c + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (k === 0) g.moveTo(x, y);
        else {
          const pa = a - Math.PI / 10, pr = (k % 2 ? R : r) * 0.92;
          g.quadraticCurveTo(c + Math.cos(pa) * pr * 0.85, cy + Math.sin(pa) * pr * 0.85, x, y);
        }
      }
      g.closePath();
      g.fillStyle = rg(g, c, cy, R, ['#ffe0a6', '#ffa64d', '#e46a12']);
      g.fill(); outline(g, s * 0.028);
      g.fillStyle = 'rgba(255,240,200,.85)';
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + k * TAU / 5;
        for (let d = 0.45; d < 0.9; d += 0.2) { g.beginPath(); g.arc(c + Math.cos(a) * R * d, cy + Math.sin(a) * R * d, s * 0.017, 0, TAU); g.fill(); }
      }
      eyes(g, c, cy - s * 0.02, s * 0.075, s * 0.05);
      cheeks(g, c, cy + s * 0.07, s * 0.12, s * 0.03);
      smile(g, c, cy + s * 0.1, s * 0.06, s * 0.022);
    },
    4(g, s) { // crab
      const c = s / 2, cy = s * 0.6;
      g.lineCap = 'round';
      [-1, 1].forEach((d) => {
        // legs
        g.strokeStyle = '#a3241a'; g.lineWidth = s * 0.038;
        for (let k = 0; k < 3; k++) {
          g.beginPath(); g.moveTo(c + d * s * 0.18, cy + s * 0.02 + k * s * 0.05);
          g.quadraticCurveTo(c + d * s * 0.33, cy + k * s * 0.05, c + d * s * 0.38, cy + s * 0.12 + k * s * 0.06); g.stroke();
        }
        // arm
        g.strokeStyle = '#c8301f'; g.lineWidth = s * 0.05;
        g.beginPath(); g.moveTo(c + d * s * 0.17, cy - s * 0.06); g.quadraticCurveTo(c + d * s * 0.33, cy - s * 0.08, c + d * s * 0.32, cy - s * 0.2); g.stroke();
        // pincer: a big lower jaw and a smaller upper finger with a notch between
        g.save(); g.translate(c + d * s * 0.31, cy - s * 0.29); g.scale(d, 1);
        g.fillStyle = rg(g, 0, 0, s * 0.13, ['#ffc0b3', '#ff5b4d', '#c02818']);
        g.beginPath();
        g.moveTo(-s * 0.02, s * 0.09);
        g.bezierCurveTo(-s * 0.13, s * 0.06, -s * 0.13, -s * 0.08, -s * 0.03, -s * 0.12);
        g.lineTo(s * 0.01, -s * 0.03);
        g.lineTo(s * 0.07, -s * 0.13);
        g.bezierCurveTo(s * 0.13, -s * 0.06, s * 0.1, s * 0.07, -s * 0.02, s * 0.09);
        g.closePath(); g.fill(); outline(g, s * 0.022);
        shine(g, -s * 0.06, -s * 0.02, s * 0.025, s * 0.04, 0.6);
        g.restore();
      });
      // eye stalks
      g.strokeStyle = '#c8301f'; g.lineWidth = s * 0.03;
      [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(c + d * s * 0.07, cy - s * 0.12); g.lineTo(c + d * s * 0.09, cy - s * 0.2); g.stroke(); });
      g.fillStyle = rg(g, c, cy, s * 0.25, ['#ffb3a6', '#ff5b4d', '#c8301f']);
      g.beginPath(); g.moveTo(c - s * 0.25, cy + s * 0.02);
      g.bezierCurveTo(c - s * 0.25, cy - s * 0.2, c + s * 0.25, cy - s * 0.2, c + s * 0.25, cy + s * 0.02);
      g.bezierCurveTo(c + s * 0.24, cy + s * 0.16, c - s * 0.24, cy + s * 0.16, c - s * 0.25, cy + s * 0.02);
      g.fill(); outline(g, s * 0.028);
      g.fillStyle = 'rgba(255,220,200,.6)';
      [[-0.12, -0.06], [0.12, -0.06], [0, -0.1]].forEach((p) => { g.beginPath(); g.arc(c + p[0] * s, cy + p[1] * s, s * 0.016, 0, TAU); g.fill(); });
      shine(g, c - s * 0.12, cy - s * 0.07, s * 0.06, s * 0.03);
      eyes(g, c, cy - s * 0.22, s * 0.09, s * 0.05);
      cheeks(g, c, cy + s * 0.03, s * 0.14, s * 0.03);
      smile(g, c, cy + s * 0.06, s * 0.07, s * 0.022);
    },
    5(g, s) { // round fish
      const c = s * 0.46, cy = s * 0.5;
      // tail
      g.beginPath(); g.moveTo(c + s * 0.22, cy); g.lineTo(c + s * 0.44, cy - s * 0.17); g.quadraticCurveTo(c + s * 0.38, cy, c + s * 0.44, cy + s * 0.17); g.closePath();
      g.fillStyle = '#3aa0e8'; g.fill(); outline(g, s * 0.025);
      // top fin
      g.beginPath(); g.moveTo(c - s * 0.08, cy - s * 0.24); g.quadraticCurveTo(c + s * 0.08, cy - s * 0.4, c + s * 0.2, cy - s * 0.16); g.closePath();
      g.fillStyle = '#3aa0e8'; g.fill(); outline(g, s * 0.025);
      g.fillStyle = rg(g, c, cy, s * 0.3, ['#fff3b0', '#ffd23f', '#f09a10']);
      g.beginPath(); g.ellipse(c, cy, s * 0.3, s * 0.26, 0, 0, TAU); g.fill(); outline(g, s * 0.028);
      g.save(); g.beginPath(); g.ellipse(c, cy, s * 0.3, s * 0.26, 0, 0, TAU); g.clip();
      g.fillStyle = 'rgba(58,160,232,.9)';
      g.beginPath(); g.ellipse(c + s * 0.1, cy, s * 0.05, s * 0.3, 0, 0, TAU); g.fill();
      g.restore();
      // side fin
      g.fillStyle = '#3aa0e8'; g.beginPath(); g.moveTo(c - s * 0.04, cy + s * 0.1); g.quadraticCurveTo(c + s * 0.06, cy + s * 0.06, c + s * 0.1, cy + s * 0.16); g.quadraticCurveTo(c + s * 0.02, cy + s * 0.18, c - s * 0.04, cy + s * 0.1); g.fill(); outline(g, s * 0.014);
      shine(g, c - s * 0.13, cy - s * 0.12, s * 0.07, s * 0.035);
      eyes(g, c - s * 0.1, cy - s * 0.04, s * 0.075, s * 0.055, -1);
      g.fillStyle = '#ff7a8a'; g.beginPath(); g.ellipse(c - s * 0.25, cy + s * 0.07, s * 0.032, s * 0.026, 0, 0, TAU); g.fill(); outline(g, s * 0.016);
      cheeks(g, c - s * 0.12, cy + s * 0.07, s * 0.0001, s * 0.03);
    },
    6(g, s) { // octopus with curly arms
      const c = s / 2, cy = s * 0.38;
      g.lineCap = 'round';
      // six arms: each bends outward and curls up at the tip
      const arms = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];
      const armPath = (k) => {
        const d = Math.sign(k), x0 = c + k * s * 0.07, y0 = cy + s * 0.15;
        const spread = Math.abs(k) / 2.5;
        const tx = x0 + d * s * (0.06 + spread * 0.16), ty = y0 + s * (0.3 - spread * 0.08);
        g.beginPath(); g.moveTo(x0, y0);
        g.bezierCurveTo(x0, y0 + s * 0.14, tx - d * s * 0.06, ty + s * 0.02, tx, ty - s * 0.02);
        g.quadraticCurveTo(tx + d * s * 0.04, ty - s * 0.07, tx - d * s * 0.005, ty - s * 0.07);
      };
      for (const pass of [['#6a33c4', 0.09], ['#b07cff', 0.058]]) {
        g.strokeStyle = pass[0]; g.lineWidth = s * pass[1];
        arms.forEach((k) => { armPath(k); g.stroke(); });
      }
      g.fillStyle = 'rgba(255,230,255,.9)';
      arms.forEach((k) => { const d = Math.sign(k), sp = Math.abs(k) / 2.5; for (let j = 1; j <= 2; j++) { g.beginPath(); g.arc(c + k * s * 0.07 + d * s * (0.02 + sp * 0.06) * j, cy + s * 0.15 + s * 0.07 * j, s * 0.012, 0, TAU); g.fill(); } });
      g.fillStyle = rg(g, c, cy, s * 0.3, ['#e6d6ff', '#b07cff', '#7a3fd8']);
      g.beginPath(); g.ellipse(c, cy, s * 0.27, s * 0.25, 0, 0, TAU); g.fill(); outline(g, s * 0.028);
      g.fillStyle = 'rgba(255,255,255,.35)';
      [[-0.13, -0.12, 0.035], [0.14, -0.08, 0.025], [0.03, -0.19, 0.02]].forEach((p) => { g.beginPath(); g.arc(c + p[0] * s, cy + p[1] * s, p[2] * s, 0, TAU); g.fill(); });
      eyes(g, c, cy + s * 0.02, s * 0.1, s * 0.062);
      cheeks(g, c, cy + s * 0.11, s * 0.17, s * 0.035);
      smile(g, c, cy + s * 0.14, s * 0.07, s * 0.024);
    },
    7(g, s) { // turtle
      const c = s / 2, cy = s * 0.54;
      const skin = rg(g, c, cy, s * 0.4, ['#d6ffd0', '#8fe06a', '#3f9e2c']);
      g.fillStyle = skin;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((p) => { g.beginPath(); g.ellipse(c + p[0] * s * 0.25, cy + p[1] * s * 0.14, s * 0.1, s * 0.06, p[0] * p[1] * 0.6, 0, TAU); g.fill(); outline(g, s * 0.02); });
      // head
      g.beginPath(); g.ellipse(c, cy - s * 0.26, s * 0.14, s * 0.12, 0, 0, TAU); g.fill(); outline(g, s * 0.025);
      // shell
      g.fillStyle = rg(g, c, cy, s * 0.3, ['#c7f08a', '#5fbf3a', '#2e7a1f']);
      g.beginPath(); g.ellipse(c, cy + s * 0.04, s * 0.27, s * 0.22, 0, 0, TAU); g.fill(); outline(g, s * 0.028);
      g.strokeStyle = 'rgba(30,80,20,.55)'; g.lineWidth = s * 0.02;
      g.beginPath();
      for (let k = 0; k < 6; k++) { const a = k * TAU / 6; const x = c + Math.cos(a) * s * 0.1, y = cy + s * 0.04 + Math.sin(a) * s * 0.085; if (k) g.lineTo(x, y); else g.moveTo(x, y); }
      g.closePath(); g.stroke();
      for (let k = 0; k < 6; k++) { const a = k * TAU / 6; g.beginPath(); g.moveTo(c + Math.cos(a) * s * 0.1, cy + s * 0.04 + Math.sin(a) * s * 0.085); g.lineTo(c + Math.cos(a) * s * 0.25, cy + s * 0.04 + Math.sin(a) * s * 0.2); g.stroke(); }
      shine(g, c - s * 0.12, cy - s * 0.06, s * 0.07, s * 0.035);
      eyes(g, c, cy - s * 0.28, s * 0.06, s * 0.042);
      smile(g, c, cy - s * 0.2, s * 0.05, s * 0.02);
    },
    8(g, s) { // pufferfish
      const c = s / 2, cy = s * 0.52, r = s * 0.27;
      g.fillStyle = '#e0a020';
      for (let k = 0; k < 16; k++) {
        const a = k * TAU / 16;
        g.beginPath();
        g.moveTo(c + Math.cos(a - 0.12) * r * 0.92, cy + Math.sin(a - 0.12) * r * 0.92);
        g.lineTo(c + Math.cos(a) * r * 1.38, cy + Math.sin(a) * r * 1.38);
        g.lineTo(c + Math.cos(a + 0.12) * r * 0.92, cy + Math.sin(a + 0.12) * r * 0.92);
        g.closePath(); g.fill(); outline(g, s * 0.012);
      }
      g.fillStyle = rg(g, c, cy, r, ['#fff6c8', '#ffcf5c', '#e89a1a']);
      g.beginPath(); g.arc(c, cy, r, 0, TAU); g.fill(); outline(g, s * 0.028);
      g.save(); g.beginPath(); g.arc(c, cy, r, 0, TAU); g.clip();
      g.fillStyle = 'rgba(255,255,240,.85)'; g.beginPath(); g.ellipse(c, cy + r * 0.75, r * 0.95, r * 0.5, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(160,90,10,.4)';
      [[-0.4, -0.5], [0.1, -0.65], [0.5, -0.35], [-0.6, -0.1]].forEach((p) => { g.beginPath(); g.arc(c + p[0] * r, cy + p[1] * r, r * 0.08, 0, TAU); g.fill(); });
      g.restore();
      eyes(g, c, cy - r * 0.08, r * 0.38, r * 0.22);
      g.fillStyle = '#e04a6a'; g.beginPath(); g.ellipse(c, cy + r * 0.42, r * 0.12, r * 0.1, 0, 0, TAU); g.fill(); outline(g, s * 0.015);
      cheeks(g, c, cy + r * 0.25, r * 0.55, r * 0.12);
    },
    9(g, s) { // whale
      g.translate(-s * 0.1, -s * 0.05); s *= 1.08;
      const c = s * 0.47, cy = s * 0.56;
      // spout
      g.fillStyle = 'rgba(170,230,255,.95)'; g.strokeStyle = 'rgba(40,120,190,.6)'; g.lineWidth = s * 0.018;
      [[c - s * 0.05, s * 0.14, s * 0.045], [c + s * 0.03, s * 0.1, s * 0.05], [c - s * 0.01, s * 0.2, s * 0.04]].forEach((b) => { g.beginPath(); g.arc(b[0], b[1], b[2], 0, TAU); g.fill(); g.stroke(); });
      // tail
      g.fillStyle = '#3a6fe0';
      g.beginPath(); g.moveTo(c + s * 0.26, cy + s * 0.02); g.quadraticCurveTo(c + s * 0.36, cy - s * 0.04, c + s * 0.38, cy - s * 0.2);
      g.quadraticCurveTo(c + s * 0.44, cy - s * 0.12, c + s * 0.5, cy - s * 0.17); g.quadraticCurveTo(c + s * 0.44, cy + s * 0.04, c + s * 0.28, cy + s * 0.1); g.closePath();
      g.fill(); outline(g, s * 0.024);
      g.fillStyle = rg(g, c, cy - s * 0.05, s * 0.38, ['#bcd6ff', '#4f8dff', '#2a56c4']);
      g.beginPath(); g.moveTo(c - s * 0.36, cy);
      g.bezierCurveTo(c - s * 0.36, cy - s * 0.3, c + s * 0.3, cy - s * 0.3, c + s * 0.3, cy + s * 0.04);
      g.bezierCurveTo(c + s * 0.3, cy + s * 0.2, c - s * 0.36, cy + s * 0.24, c - s * 0.36, cy);
      g.fill(); outline(g, s * 0.028);
      g.save(); g.clip();
      g.fillStyle = '#e8f2ff'; g.beginPath(); g.ellipse(c - s * 0.06, cy + s * 0.2, s * 0.32, s * 0.12, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(80,120,190,.35)'; g.lineWidth = s * 0.012;
      for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(c - s * 0.3 + k * s * 0.08, cy + s * 0.1); g.lineTo(c - s * 0.28 + k * s * 0.08, cy + s * 0.2); g.stroke(); }
      g.restore();
      g.fillStyle = '#2a56c4'; g.beginPath(); g.ellipse(c - s * 0.02, cy + s * 0.08, s * 0.08, s * 0.04, -0.4, 0, TAU); g.fill();
      shine(g, c - s * 0.12, cy - s * 0.15, s * 0.09, s * 0.04);
      eyes(g, c - s * 0.16, cy - s * 0.03, s * 0.07, s * 0.05, -1);
      cheeks(g, c - s * 0.16, cy + s * 0.05, s * 0.11, s * 0.03);
      smile(g, c - s * 0.2, cy + s * 0.08, s * 0.06, s * 0.022);
    },
    10(g, s) { // golden pearl in an open shell, with a crown
      const c = s / 2, cy = s * 0.58;
      g.fillStyle = rg(g, c, cy + s * 0.1, s * 0.4, ['#fff0c0', '#f5b84a', '#b8701a']);
      g.beginPath(); g.moveTo(c - s * 0.4, cy + s * 0.05); g.quadraticCurveTo(c, cy + s * 0.42, c + s * 0.4, cy + s * 0.05); g.quadraticCurveTo(c, cy + s * 0.15, c - s * 0.4, cy + s * 0.05);
      g.fill(); outline(g, s * 0.025);
      const r = s * 0.2;
      g.fillStyle = rg(g, c, cy - s * 0.04, r, ['#ffffff', '#ffe27a', '#e0a000']);
      g.beginPath(); g.arc(c, cy - s * 0.04, r, 0, TAU); g.fill(); outline(g, s * 0.028);
      shine(g, c - r * 0.4, cy - s * 0.04 - r * 0.45, r * 0.3, r * 0.17, 0.95);
      // crown
      g.fillStyle = lg(g, cy - r - s * 0.2, cy - r, ['#fff6a0', '#ffc21a']);
      g.beginPath(); const y0 = cy - s * 0.04 - r * 0.85, w = s * 0.14;
      g.moveTo(c - w, y0); g.lineTo(c - w * 1.15, y0 - s * 0.14); g.lineTo(c - w * 0.45, y0 - s * 0.06); g.lineTo(c, y0 - s * 0.17);
      g.lineTo(c + w * 0.45, y0 - s * 0.06); g.lineTo(c + w * 1.15, y0 - s * 0.14); g.lineTo(c + w, y0); g.closePath();
      g.fill(); outline(g, s * 0.022);
      g.fillStyle = '#ff4f7a'; g.beginPath(); g.arc(c, y0 - s * 0.04, s * 0.022, 0, TAU); g.fill();
      eyes(g, c, cy - s * 0.04, r * 0.36, r * 0.2);
      smile(g, c, cy + r * 0.45, r * 0.25, s * 0.022);
      // sparkles
      g.fillStyle = '#fff';
      [[0.16, 0.3, 0.04], [0.84, 0.36, 0.03], [0.8, 0.75, 0.025]].forEach((p) => sparkle(g, s * p[0], s * p[1], s * p[2]));
    },
  };

  function sparkle(g, x, y, r) {
    g.beginPath();
    g.moveTo(x, y - r * 2); g.quadraticCurveTo(x, y, x + r * 2, y); g.quadraticCurveTo(x, y, x, y + r * 2); g.quadraticCurveTo(x, y, x - r * 2, y); g.quadraticCurveTo(x, y, x, y - r * 2);
    g.fill();
  }

  function drawWild(g, s) {
    const c = s / 2, r = s * 0.3;
    const gr = g.createConicGradient ? g.createConicGradient(0, c, c) : null;
    if (gr) { ['#ff7a9a', '#ffd23f', '#5fd17a', '#4fc3ff', '#b07cff', '#ff7a9a'].forEach((col, i) => gr.addColorStop(i / 5, col)); g.fillStyle = gr; }
    else g.fillStyle = '#ffd23f';
    g.beginPath(); g.arc(c, c, r, 0, TAU); g.fill();
    g.fillStyle = rg(g, c, c, r, ['rgba(255,255,255,.95)', 'rgba(255,255,255,.35)', 'rgba(255,255,255,0)']);
    g.beginPath(); g.arc(c, c, r, 0, TAU); g.fill();
    g.lineWidth = s * 0.03; g.strokeStyle = 'rgba(60,30,110,.6)'; g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke();
    shine(g, c - r * 0.4, c - r * 0.45, r * 0.3, r * 0.17, 0.95);
    g.fillStyle = '#fff';
    sparkle(g, s * 0.2, s * 0.22, s * 0.035); sparkle(g, s * 0.82, s * 0.3, s * 0.03); sparkle(g, s * 0.78, s * 0.8, s * 0.025);
    g.fillStyle = '#4a2a8a'; g.font = '900 ' + Math.round(s * 0.26) + 'px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('?', c, c + s * 0.02);
  }

  function drawRock(g, s, chest) {
    const c = s / 2;
    if (!chest) {
      g.fillStyle = rg(g, c, c, s * 0.42, ['#d7dde6', '#9aa6b8', '#5f6b80']);
      g.beginPath();
      g.moveTo(s * 0.12, s * 0.66); g.quadraticCurveTo(s * 0.1, s * 0.34, s * 0.32, s * 0.22); g.quadraticCurveTo(s * 0.55, s * 0.08, s * 0.74, s * 0.24);
      g.quadraticCurveTo(s * 0.94, s * 0.4, s * 0.88, s * 0.66); g.quadraticCurveTo(s * 0.8, s * 0.88, s * 0.5, s * 0.88); g.quadraticCurveTo(s * 0.18, s * 0.88, s * 0.12, s * 0.66);
      g.fill(); outline(g, s * 0.03);
      g.strokeStyle = 'rgba(60,70,90,.45)'; g.lineWidth = s * 0.025; g.lineCap = 'round';
      g.beginPath(); g.moveTo(s * 0.4, s * 0.3); g.lineTo(s * 0.48, s * 0.48); g.lineTo(s * 0.42, s * 0.6); g.stroke();
      shine(g, s * 0.34, s * 0.34, s * 0.09, s * 0.045, 0.6);
      // barnacles / moss
      g.fillStyle = '#6fbf5a';
      [[0.22, 0.74, 0.07], [0.32, 0.8, 0.05], [0.76, 0.72, 0.05]].forEach((p) => { g.beginPath(); g.arc(s * p[0], s * p[1], s * p[2], 0, TAU); g.fill(); });
      return;
    }
    const x = s * 0.12, y = s * 0.2, w = s * 0.76, h = s * 0.62;
    g.fillStyle = lg(g, y, y + h, ['#c98a4a', '#9a5a22', '#6b3a12']);
    g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, s * 0.08) : g.rect(x, y, w, h); g.fill(); outline(g, s * 0.03);
    g.fillStyle = lg(g, y, y + h * 0.35, ['#e0a464', '#b8702f']);
    g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h * 0.35, [s * 0.08, s * 0.08, 0, 0]) : g.rect(x, y, w, h * 0.35); g.fill(); outline(g, s * 0.025);
    g.fillStyle = '#d9b44a';
    [x + w * 0.18, x + w * 0.82].forEach((bx) => { g.fillRect(bx - s * 0.035, y, s * 0.07, h); });
    g.fillStyle = lg(g, y + h * 0.28, y + h * 0.58, ['#fff3a0', '#d9a020']);
    g.beginPath(); g.roundRect ? g.roundRect(c - s * 0.08, y + h * 0.26, s * 0.16, s * 0.18, s * 0.03) : g.rect(c - s * 0.08, y + h * 0.26, s * 0.16, s * 0.18); g.fill(); outline(g, s * 0.02);
    g.fillStyle = '#3a1a00'; g.beginPath(); g.arc(c, y + h * 0.4, s * 0.022, 0, TAU); g.fill();
    // seaweed draped over
    g.strokeStyle = '#4fae4a'; g.lineWidth = s * 0.04; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x + w * 0.62, y - s * 0.02); g.quadraticCurveTo(x + w * 0.72, y + h * 0.3, x + w * 0.64, y + h * 0.55); g.stroke();
  }

  // Sea urchin: a purple spiky ball with a grumpy face.
  function drawUrchin(g, s) {
    const c = s / 2, r = s * 0.24;
    g.save();
    g.strokeStyle = '#3d1a63'; g.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const a = i * TAU / 16 + (i % 2) * 0.1, L = i % 2 ? s * 0.4 : s * 0.44;
      g.lineWidth = s * 0.05;
      g.beginPath(); g.moveTo(c + Math.cos(a) * r * 0.8, c + Math.sin(a) * r * 0.8); g.lineTo(c + Math.cos(a) * L, c + Math.sin(a) * L); g.stroke();
      g.strokeStyle = i % 2 ? '#7a3fc0' : '#3d1a63';
    }
    g.fillStyle = rg(g, c - r * 0.3, c - r * 0.3, r * 1.3, ['#c08cff', '#8a4fd6', '#4d2290']);
    g.beginPath(); g.arc(c, c, r, 0, TAU); g.fill(); outline(g, s * 0.03);
    shine(g, c - r * 0.35, c - r * 0.45, r * 0.3, r * 0.16, 0.8);
    // grumpy eyes
    g.fillStyle = '#fff';
    [-1, 1].forEach((d) => { g.beginPath(); g.arc(c + d * r * 0.38, c - r * 0.02, r * 0.2, 0, TAU); g.fill(); });
    g.fillStyle = '#1e0b33';
    [-1, 1].forEach((d) => { g.beginPath(); g.arc(c + d * r * 0.36, c + r * 0.04, r * 0.1, 0, TAU); g.fill(); });
    g.strokeStyle = '#1e0b33'; g.lineWidth = s * 0.025;
    [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(c + d * r * 0.62, c - r * 0.3); g.lineTo(c + d * r * 0.18, c - r * 0.18); g.stroke(); });
    g.beginPath(); g.arc(c, c + r * 0.55, r * 0.22, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    g.restore();
  }

  // A creature frozen in a block of ice.
  function drawIce(g, tier, s) {
    const f = DRAW[tier];
    if (f) { g.save(); g.translate(s * 0.1, s * 0.1); g.scale(0.8, 0.8); f(g, s); g.restore(); }
    const x = s * 0.06, y = s * 0.06, w = s * 0.88, rr = s * 0.14;
    g.save();
    g.beginPath(); g.roundRect ? g.roundRect(x, y, w, w, rr) : g.rect(x, y, w, w);
    const gr = g.createLinearGradient(x, y, x + w, y + w);
    gr.addColorStop(0, 'rgba(235,250,255,.82)'); gr.addColorStop(0.5, 'rgba(170,225,255,.55)'); gr.addColorStop(1, 'rgba(120,190,240,.75)');
    g.fillStyle = gr; g.fill();
    g.lineWidth = s * 0.035; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke();
    g.lineWidth = s * 0.015; g.strokeStyle = 'rgba(60,130,190,.6)'; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = s * 0.03; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x + w * 0.15, y + w * 0.35); g.lineTo(x + w * 0.35, y + w * 0.15); g.stroke();
    g.beginPath(); g.moveTo(x + w * 0.15, y + w * 0.55); g.lineTo(x + w * 0.55, y + w * 0.15); g.stroke();
    g.strokeStyle = 'rgba(90,150,200,.5)'; g.lineWidth = s * 0.015;
    g.beginPath(); g.moveTo(x + w * 0.7, y + w * 0.95); g.lineTo(x + w * 0.78, y + w * 0.72); g.lineTo(x + w * 0.95, y + w * 0.66); g.stroke();
    g.restore();
  }

  function drawPiece(g, tier, s, blink) {
    closed = !!blink;
    if (tier === 99) return drawWild(g, s);
    if (tier === -4) return drawUrchin(g, s);
    if (tier > 20 && tier <= 30) { closed = true; drawIce(g, tier - 20, s); closed = false; return; }
    if (tier === -2) return drawRock(g, s, false);
    if (tier === -3) return drawRock(g, s, true);
    const f = DRAW[tier];
    if (f) { g.save(); f(g, s); g.restore(); }
    closed = false;
  }

  root.TideArt = { COLORS, NAMES, drawPiece, sparkle };
})(this);
