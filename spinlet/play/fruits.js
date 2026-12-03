/* Fruit tile art, drawn with canvas paths (no image files).
   drawFruit(ctx, colorIndex, size) paints one tile into a size x size box. */
(function (root) {
  'use strict';

  function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mix(hex, to, k) {
    const a = hexToRgb(hex);
    const b = to === 'w' ? [255, 255, 255] : [0, 0, 0];
    return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',') + ')';
  }

  // Body fill with outline, radial light from the top left.
  function body(g, path, base, lx, ly, r) {
    g.lineJoin = 'round';
    g.strokeStyle = mix(base, 'b', 0.55);
    g.lineWidth = 7;
    g.stroke(path);
    const rg = g.createRadialGradient(lx, ly, 2, lx + 10, ly + 14, r);
    rg.addColorStop(0, mix(base, 'w', 0.5));
    rg.addColorStop(0.45, base);
    rg.addColorStop(1, mix(base, 'b', 0.28));
    g.fillStyle = rg;
    g.fill(path);
  }
  function gloss(g, x, y, rx, ry, rot, a) {
    g.save();
    g.translate(x, y); g.rotate(rot || -0.5);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, 'rgba(255,255,255,' + (a || 0.85) + ')');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.scale(1, ry / rx);
    g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  function leaf(g, x, y, len, rot, col) {
    g.save();
    g.translate(x, y); g.rotate(rot);
    const p = new Path2D('M0 0 C' + len * 0.3 + ' ' + -len * 0.38 + ' ' + len * 0.75 + ' ' + -len * 0.38 + ' ' + len + ' 0 C' + len * 0.75 + ' ' + len * 0.38 + ' ' + len * 0.3 + ' ' + len * 0.38 + ' 0 0 Z');
    g.lineJoin = 'round';
    g.strokeStyle = '#1d5b1f'; g.lineWidth = 5; g.stroke(p);
    const lg = g.createLinearGradient(0, -len * 0.3, 0, len * 0.3);
    lg.addColorStop(0, col || '#7ee05a'); lg.addColorStop(1, '#2f9b34');
    g.fillStyle = lg; g.fill(p);
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(len * 0.12, 0); g.lineTo(len * 0.8, 0); g.stroke();
    g.restore();
  }
  function stem(g, x1, y1, x2, y2) {
    g.lineCap = 'round';
    g.strokeStyle = '#4a2a10'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x1 + x2) / 2 + 4, (y1 + y2) / 2, x2, y2); g.stroke();
    g.strokeStyle = '#8a5a2b'; g.lineWidth = 4.5;
    g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x1 + x2) / 2 + 4, (y1 + y2) / 2, x2, y2); g.stroke();
  }
  function shadow(g, path) {
    g.save(); g.translate(0, 4);
    g.fillStyle = 'rgba(60,30,0,.28)'; g.strokeStyle = 'rgba(60,30,0,.28)'; g.lineWidth = 8;
    g.fill(path); g.stroke(path);
    g.restore();
  }

  const DRAW = [
    // 0 strawberry
    function (g) {
      const p = new Path2D('M50 93 C30 89 12 68 13 47 C14 31 31 26 50 31 C69 26 86 31 87 47 C88 68 70 89 50 93 Z');
      shadow(g, p);
      body(g, p, '#f2304f', 34, 40, 64);
      g.fillStyle = '#ffe58a';
      const seeds = [[32, 46], [50, 44], [68, 46], [24, 60], [41, 58], [59, 58], [76, 60], [33, 72], [50, 71], [67, 72], [42, 83], [58, 83]];
      for (const [x, y] of seeds) {
        g.save(); g.translate(x, y); g.rotate((x - 50) / 60);
        g.beginPath(); g.ellipse(0, 0, 2.2, 3.4, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      }
      gloss(g, 34, 44, 14, 8);
      for (let i = 0; i < 5; i++) leaf(g, 50, 30, 20, -Math.PI / 2 + (i - 2) * 0.62, '#6fdc4c');
      stem(g, 50, 26, 53, 10);
    },
    // 1 lemon: slightly smaller body so the leaf can stick out of the stem end
    function (g) {
      g.save();
      g.translate(4, 12); g.scale(0.84, 0.84);
      const p = new Path2D('M7 53 Q4 47 11 45 C17 27 39 18 58 20 C77 22 89 33 91 45 Q97 48 93 55 C87 74 64 85 44 83 C25 81 13 70 11 59 Q5 58 7 53 Z');
      shadow(g, p);
      body(g, p, '#ffd21f', 34, 34, 66);
      g.fillStyle = 'rgba(190,140,0,.25)';
      for (const [x, y] of [[30, 50], [44, 62], [60, 44], [70, 60], [52, 72], [36, 70]]) { g.beginPath(); g.arc(x, y, 1.6, 0, Math.PI * 2); g.fill(); }
      gloss(g, 36, 36, 18, 9, -0.35);
      g.restore();
      stem(g, 83, 52, 89, 44);
      leaf(g, 88, 45, 27, -1.25);
    },
    // 2 green apple
    function (g) {
      const p = new Path2D('M50 31 C40 21 15 22 13 47 C11 71 29 93 45 91 C47 90 53 90 55 91 C71 93 89 71 87 47 C85 22 60 21 50 31 Z');
      shadow(g, p);
      body(g, p, '#5ccf2e', 32, 40, 66);
      gloss(g, 32, 44, 15, 9, -0.6);
      g.fillStyle = 'rgba(255,255,140,.18)';
      g.beginPath(); g.ellipse(64, 68, 14, 10, 0.4, 0, Math.PI * 2); g.fill();
      stem(g, 50, 32, 47, 10);
      leaf(g, 52, 18, 24, -0.35);
    },
    // 3 blueberries
    function (g) {
      const berry = (x, y, r) => {
        const p = new Path2D(); p.arc(x, y, r, 0, Math.PI * 2);
        shadow(g, p);
        body(g, p, '#3b6cf2', x - r * 0.4, y - r * 0.5, r * 1.5);
        gloss(g, x - r * 0.35, y - r * 0.4, r * 0.5, r * 0.3, -0.6, 0.75);
        g.fillStyle = '#1a2f80';
        g.save(); g.translate(x + r * 0.15, y - r * 0.55);
        g.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
          g.lineTo(Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22);
          g.lineTo(Math.cos(a + Math.PI / 5) * r * 0.09, Math.sin(a + Math.PI / 5) * r * 0.09);
        }
        g.closePath(); g.fill();
        g.restore();
      };
      berry(50, 34, 21);
      berry(31, 64, 23);
      berry(69, 64, 23);
    },
    // 4 grapes
    function (g) {
      stem(g, 50, 26, 54, 8);
      leaf(g, 54, 16, 24, -0.25);
      const pos = [[34, 36], [52, 34], [70, 38], [42, 53], [60, 53], [33, 66], [51, 70], [68, 66], [44, 85], [60, 85]];
      const order = pos.slice().sort((a, b) => a[1] - b[1]);
      for (const [x, y] of order) {
        const p = new Path2D(); p.arc(x, y, 12.5, 0, Math.PI * 2);
        if (y > 60) shadow(g, p);
        body(g, p, '#9b45e6', x - 5, y - 6, 18);
        gloss(g, x - 4, y - 5, 6, 3.5, -0.6, 0.85);
      }
    },
    // 5 orange
    function (g) {
      const p = new Path2D(); p.arc(50, 54, 38, 0, Math.PI * 2);
      shadow(g, p);
      body(g, p, '#ff8a14', 34, 38, 64);
      g.fillStyle = 'rgba(170,70,0,.22)';
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4, rr = 8 + (i * 13) % 27;
        g.beginPath(); g.arc(50 + Math.cos(a) * rr, 56 + Math.sin(a) * rr, 1.5, 0, Math.PI * 2); g.fill();
      }
      gloss(g, 36, 40, 16, 10, -0.6);
      g.fillStyle = '#3d7a1e';
      g.beginPath(); g.arc(50, 17, 4, 0, Math.PI * 2); g.fill();
      leaf(g, 51, 17, 22, -0.4);
    },
  ];

  function drawFruit(g, color, S) {
    g.save();
    g.scale(S / 100, S / 100);
    DRAW[color](g);
    g.restore();
  }

  root.SpinletArt = { drawFruit: drawFruit, COLORS: ['#f2304f', '#ffd21f', '#5ccf2e', '#3b6cf2', '#9b45e6', '#ff8a14'] };
})(this);
