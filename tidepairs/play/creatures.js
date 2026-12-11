/* Tide Pairs: local collectible atlas with a canvas-path fallback.
   TideArt.draw(g, kind, cx, cy, s) draws creature `kind` (0..19) centred at cx,cy in a box of size s. */
(function (root) {
  'use strict';

  const KINDS = [
    { id: 'fish', color: '#ff8a2b' },
    { id: 'crab', color: '#ef3b3b' },
    { id: 'octopus', color: '#9b5de5' },
    { id: 'star', color: '#ffc928' },
    { id: 'turtle', color: '#3fbf6a' },
    { id: 'jelly', color: '#ff7eb6' },
    { id: 'whale', color: '#3a86ff' },
    { id: 'puffer', color: '#f6d860' },
    { id: 'seahorse', color: '#16c2b5' },
    { id: 'squid', color: '#ffa07a' },
    { id: 'shrimp', color: '#ff6f61' },
    { id: 'dolphin', color: '#7aa6c8' },
    { id: 'pearl', color: '#c9b6ff' },
    { id: 'anchor', color: '#2d3a6b' },
    { id: 'coral', color: '#e83f9a' },
    { id: 'urchin', color: '#5b2a86' },
    { id: 'nautilus', color: '#d9822b' },
    { id: 'ray', color: '#58708c' },
    { id: 'chest', color: '#a0612d' },
    { id: 'kelp', color: '#2e9e4f' },
  ];

  function shade(hex, k) { // k<0 darker, k>0 lighter
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = k < 0 ? 0 : 255, a = Math.abs(k);
    r = Math.round(r + (t - r) * a); g = Math.round(g + (t - g) * a); b = Math.round(b + (t - b) * a);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function grad(g, x, y, r, col) {
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.1);
    gr.addColorStop(0, shade(col, 0.35));
    gr.addColorStop(0.6, col);
    gr.addColorStop(1, shade(col, -0.25));
    return gr;
  }
  function eye(g, x, y, r, look) {
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1d1b2e';
    g.beginPath(); g.arc(x + (look || 0) * r * 0.25, y + r * 0.1, r * 0.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(x + (look || 0) * r * 0.25 - r * 0.22, y - r * 0.15, r * 0.22, 0, Math.PI * 2); g.fill();
  }
  function smile(g, x, y, w, lw) {
    g.strokeStyle = '#1d1b2e'; g.lineWidth = lw; g.lineCap = 'round';
    g.beginPath(); g.arc(x, y - w * 0.4, w, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
  }
  function blush(g, x, y, r) {
    g.fillStyle = 'rgba(255,90,120,0.35)';
    g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, Math.PI * 2); g.fill();
  }
  function outline(g, s) { g.strokeStyle = 'rgba(30,20,50,0.35)'; g.lineWidth = s * 0.025; g.stroke(); }

  const D = {
    fish(g, s, c) {
      g.fillStyle = shade(c, -0.1);
      g.beginPath(); g.moveTo(s * 0.18, 0); g.lineTo(s * 0.42, -s * 0.2); g.lineTo(s * 0.42, s * 0.2); g.closePath(); g.fill(); outline(g, s);
      g.fillStyle = grad(g, -s * 0.05, 0, s * 0.3, c);
      g.beginPath(); g.ellipse(-s * 0.05, 0, s * 0.3, s * 0.22, 0, 0, Math.PI * 2); g.fill(); outline(g, s);
      g.save(); g.clip();
      g.fillStyle = '#fff';
      g.fillRect(-s * 0.1, -s * 0.3, s * 0.08, s * 0.6);
      g.fillRect(s * 0.1, -s * 0.3, s * 0.06, s * 0.6);
      g.restore();
      g.fillStyle = shade(c, -0.15);
      g.beginPath(); g.moveTo(-s * 0.1, -s * 0.2); g.quadraticCurveTo(0, -s * 0.36, s * 0.12, -s * 0.18); g.fill();
      eye(g, -s * 0.2, -s * 0.04, s * 0.07, -1);
      smile(g, -s * 0.27, s * 0.12, s * 0.04, s * 0.02);
    },
    crab(g, s, c) {
      g.strokeStyle = shade(c, -0.25); g.lineWidth = s * 0.04; g.lineCap = 'round';
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) {
        g.beginPath(); g.moveTo(k * s * 0.18, s * 0.05 + i * s * 0.06); g.lineTo(k * s * 0.36, s * 0.12 + i * s * 0.08); g.stroke();
      }
      for (const k of [-1, 1]) {
        g.beginPath(); g.moveTo(k * s * 0.15, -s * 0.05); g.lineTo(k * s * 0.3, -s * 0.2); g.stroke();
        g.fillStyle = grad(g, k * s * 0.32, -s * 0.27, s * 0.1, c);
        g.beginPath(); g.arc(k * s * 0.32, -s * 0.27, s * 0.1, 0, Math.PI * 2); g.fill(); outline(g, s);
        g.fillStyle = 'rgba(255,255,255,0.9)';
        g.beginPath(); g.moveTo(k * s * 0.32, -s * 0.27); g.lineTo(k * s * 0.45, -s * 0.38); g.lineTo(k * s * 0.38, -s * 0.22); g.fill();
      }
      g.fillStyle = grad(g, 0, s * 0.05, s * 0.24, c);
      g.beginPath(); g.ellipse(0, s * 0.06, s * 0.25, s * 0.18, 0, 0, Math.PI * 2); g.fill(); outline(g, s);
      g.strokeStyle = shade(c, -0.25); g.lineWidth = s * 0.03;
      for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * s * 0.08, -s * 0.06); g.lineTo(k * s * 0.08, -s * 0.16); g.stroke(); }
      eye(g, -s * 0.08, -s * 0.17, s * 0.055); eye(g, s * 0.08, -s * 0.17, s * 0.055);
      smile(g, 0, s * 0.12, s * 0.06, s * 0.022);
    },
    octopus(g, s, c) {
      g.fillStyle = shade(c, -0.1);
      for (let i = 0; i < 5; i++) {
        const x = -s * 0.24 + i * s * 0.12;
        g.beginPath(); g.ellipse(x, s * 0.22, s * 0.055, s * 0.16, (i - 2) * 0.2, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = grad(g, 0, -s * 0.05, s * 0.28, c);
      g.beginPath(); g.ellipse(0, -s * 0.04, s * 0.27, s * 0.27, 0, Math.PI, 0); g.lineTo(s * 0.27, s * 0.12); g.quadraticCurveTo(0, s * 0.2, -s * 0.27, s * 0.12); g.closePath(); g.fill(); outline(g, s);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      for (const [x, y, r] of [[s * 0.12, -s * 0.18, 0.04], [s * 0.18, -s * 0.06, 0.03], [-s * 0.16, -s * 0.2, 0.03]]) { g.beginPath(); g.arc(x, y, s * r, 0, Math.PI * 2); g.fill(); }
      eye(g, -s * 0.1, s * 0.0, s * 0.07); eye(g, s * 0.1, s * 0.0, s * 0.07);
      blush(g, -s * 0.18, s * 0.09, s * 0.04); blush(g, s * 0.18, s * 0.09, s * 0.04);
      smile(g, 0, s * 0.12, s * 0.05, s * 0.022);
    },
    star(g, s, c) {
      g.fillStyle = grad(g, 0, 0, s * 0.4, c);
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.17 : s * 0.4;
        const x = Math.cos(a) * r, y = Math.sin(a) * r + s * 0.03;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath(); g.lineJoin = 'round'; g.fill(); outline(g, s);
      g.fillStyle = shade(c, 0.5);
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; g.beginPath(); g.arc(Math.cos(a) * s * 0.26, Math.sin(a) * s * 0.26 + s * 0.03, s * 0.025, 0, Math.PI * 2); g.fill(); }
      eye(g, -s * 0.07, 0, s * 0.055); eye(g, s * 0.07, 0, s * 0.055);
      smile(g, 0, s * 0.11, s * 0.045, s * 0.02);
    },
    turtle(g, s, c) {
      g.fillStyle = '#9be38f';
      g.beginPath(); g.arc(s * 0.3, -s * 0.02, s * 0.11, 0, Math.PI * 2); g.fill(); outline(g, s);
      for (const [x, y] of [[-s * 0.2, -s * 0.2], [s * 0.15, -s * 0.2], [-s * 0.2, s * 0.18], [s * 0.15, s * 0.18]]) { g.beginPath(); g.ellipse(x, y, s * 0.08, s * 0.05, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = grad(g, -s * 0.03, 0, s * 0.25, c);
      g.beginPath(); g.ellipse(-s * 0.03, 0, s * 0.25, s * 0.2, 0, 0, Math.PI * 2); g.fill(); outline(g, s);
      g.strokeStyle = shade(c, -0.3); g.lineWidth = s * 0.02;
      g.beginPath();
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const x = -s * 0.03 + Math.cos(a) * s * 0.09, y = Math.sin(a) * s * 0.08; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.closePath(); g.stroke();
      eye(g, s * 0.33, -s * 0.05, s * 0.045, 1);
      smile(g, s * 0.33, s * 0.05, s * 0.03, s * 0.016);
    },
    jelly(g, s, c) {
      g.strokeStyle = shade(c, -0.05); g.lineWidth = s * 0.035; g.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const x = -s * 0.15 + i * s * 0.1;
        g.beginPath(); g.moveTo(x, s * 0.05); g.bezierCurveTo(x - s * 0.06, s * 0.17, x + s * 0.06, s * 0.27, x, s * 0.38); g.stroke();
      }
      g.fillStyle = grad(g, 0, -s * 0.08, s * 0.28, c);
      g.beginPath(); g.arc(0, s * 0.02, s * 0.27, Math.PI, 0);
      for (let i = 0; i < 5; i++) { const x = s * 0.27 - i * s * 0.108; g.quadraticCurveTo(x - s * 0.054, s * 0.12, x - s * 0.108, s * 0.03); }
      g.closePath(); g.fill(); outline(g, s);
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.beginPath(); g.ellipse(-s * 0.1, -s * 0.13, s * 0.07, s * 0.04, -0.5, 0, Math.PI * 2); g.fill();
      eye(g, -s * 0.08, -s * 0.03, s * 0.05); eye(g, s * 0.08, -s * 0.03, s * 0.05);
      smile(g, 0, s * 0.05, s * 0.035, s * 0.018);
    },
    whale(g, s, c) {
      g.fillStyle = shade(c, -0.1);
      g.beginPath(); g.moveTo(s * 0.22, 0); g.quadraticCurveTo(s * 0.33, -s * 0.05, s * 0.42, -s * 0.18); g.quadraticCurveTo(s * 0.38, -s * 0.02, s * 0.44, s * 0.06); g.quadraticCurveTo(s * 0.32, s * 0.02, s * 0.22, s * 0.1); g.fill(); outline(g, s);
      g.fillStyle = grad(g, -s * 0.06, s * 0.03, s * 0.3, c);
      g.beginPath(); g.ellipse(-s * 0.05, s * 0.05, s * 0.32, s * 0.22, 0, 0, Math.PI * 2); g.fill(); outline(g, s);
      g.fillStyle = '#dbeaff';
      g.beginPath(); g.ellipse(-s * 0.08, s * 0.16, s * 0.24, s * 0.09, 0, 0, Math.PI); g.fill();
      g.strokeStyle = '#8fd3ff'; g.lineWidth = s * 0.035; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-s * 0.08, -s * 0.18); g.lineTo(-s * 0.08, -s * 0.3); g.moveTo(-s * 0.08, -s * 0.28); g.lineTo(-s * 0.16, -s * 0.36); g.moveTo(-s * 0.08, -s * 0.28); g.lineTo(0, -s * 0.36); g.stroke();
      eye(g, -s * 0.2, s * 0.02, s * 0.05, -1);
      smile(g, -s * 0.24, s * 0.13, s * 0.05, s * 0.02);
    },
    puffer(g, s, c) {
      g.strokeStyle = shade(c, -0.35); g.lineWidth = s * 0.025; g.lineCap = 'round';
      for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; g.beginPath(); g.moveTo(Math.cos(a) * s * 0.26, Math.sin(a) * s * 0.26); g.lineTo(Math.cos(a) * s * 0.36, Math.sin(a) * s * 0.36); g.stroke(); }
      g.fillStyle = grad(g, 0, 0, s * 0.28, c);
      g.beginPath(); g.arc(0, 0, s * 0.28, 0, Math.PI * 2); g.fill(); outline(g, s);
      g.fillStyle = '#fff8dc';
      g.beginPath(); g.ellipse(0, s * 0.13, s * 0.18, s * 0.11, 0, 0, Math.PI * 2); g.fill();
      eye(g, -s * 0.1, -s * 0.06, s * 0.065); eye(g, s * 0.1, -s * 0.06, s * 0.065);
      g.fillStyle = '#e8566b'; g.beginPath(); g.ellipse(0, s * 0.08, s * 0.04, s * 0.03, 0, 0, Math.PI * 2); g.fill();
      blush(g, -s * 0.19, s * 0.04, s * 0.04); blush(g, s * 0.19, s * 0.04, s * 0.04);
    },
    seahorse(g, s, c) {
      g.fillStyle = grad(g, 0, 0, s * 0.3, c);
      g.beginPath();
      g.moveTo(-s * 0.05, -s * 0.36);
      g.quadraticCurveTo(s * 0.2, -s * 0.38, s * 0.16, -s * 0.18); // head top
      g.lineTo(s * 0.34, -s * 0.16); g.lineTo(s * 0.34, -s * 0.08); g.lineTo(s * 0.12, -s * 0.08); // snout
      g.quadraticCurveTo(s * 0.2, s * 0.08, s * 0.08, s * 0.2);
      g.quadraticCurveTo(-s * 0.02, s * 0.32, s * 0.06, s * 0.38);
      g.quadraticCurveTo(-s * 0.16, s * 0.38, -s * 0.1, s * 0.22);
      g.quadraticCurveTo(-s * 0.18, 0, -s * 0.1, -s * 0.16);
      g.quadraticCurveTo(-s * 0.16, -s * 0.28, -s * 0.05, -s * 0.36);
      g.fill(); outline(g, s);
      g.fillStyle = shade(c, -0.2);
      g.beginPath(); g.moveTo(-s * 0.13, -s * 0.1); g.lineTo(-s * 0.26, -s * 0.04); g.lineTo(-s * 0.15, s * 0.04); g.fill();
      g.strokeStyle = shade(c, 0.4); g.lineWidth = s * 0.02;
      for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-s * 0.06 + i * 0.01 * s, -s * 0.02 + i * s * 0.07); g.lineTo(s * 0.08, -s * 0.04 + i * s * 0.07); g.stroke(); }
      eye(g, s * 0.06, -s * 0.22, s * 0.055, 1);
    },
    squid(g, s, c) {
      g.strokeStyle = shade(c, -0.1); g.lineWidth = s * 0.045; g.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const x = -s * 0.12 + i * s * 0.06;
        g.beginPath(); g.moveTo(x, s * 0.12); g.quadraticCurveTo(x + (i - 2) * s * 0.03, s * 0.26, x + (i - 2) * s * 0.05, s * 0.36); g.stroke();
      }
      g.lineWidth = s * 0.03;
      for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * s * 0.1, s * 0.14); g.quadraticCurveTo(k * s * 0.26, s * 0.3, k * s * 0.2, s * 0.42); g.stroke(); }
      g.fillStyle = shade(c, -0.08);
      g.beginPath(); g.moveTo(0, -s * 0.44); g.lineTo(-s * 0.26, -s * 0.2); g.lineTo(s * 0.26, -s * 0.2); g.closePath(); g.fill(); outline(g, s);
      g.fillStyle = grad(g, 0, -s * 0.05, s * 0.22, c);
      g.beginPath(); g.ellipse(0, -s * 0.04, s * 0.16, s * 0.24, 0, 0, Math.PI * 2); g.fill(); outline(g, s);
      g.fillStyle = shade(c, 0.45);
      for (const [x, y] of [[-s * 0.06, -s * 0.2], [s * 0.07, -s * 0.15], [0, -s * 0.28]]) { g.beginPath(); g.arc(x, y, s * 0.02, 0, Math.PI * 2); g.fill(); }
      eye(g, -s * 0.07, s * 0.02, s * 0.055); eye(g, s * 0.07, s * 0.02, s * 0.055);
      smile(g, 0, s * 0.13, s * 0.035, s * 0.018);
    },
    shrimp(g, s, c) {
      g.fillStyle = grad(g, 0, 0, s * 0.3, c);
      g.beginPath();
      g.arc(0, s * 0.02, s * 0.28, Math.PI * 1.05, Math.PI * 0.45, false);
      g.arc(-s * 0.02, s * 0.03, s * 0.12, Math.PI * 0.45, Math.PI * 1.05, true);
      g.closePath(); g.fill(); outline(g, s);
      g.strokeStyle = shade(c, 0.45); g.lineWidth = s * 0.02;
      for (let i = 0; i < 4; i++) { const a = Math.PI * (1.25 + i * 0.25); g.beginPath(); g.moveTo(Math.cos(a) * s * 0.13, s * 0.03 + Math.sin(a) * s * 0.13); g.lineTo(Math.cos(a) * s * 0.27, s * 0.02 + Math.sin(a) * s * 0.27); g.stroke(); }
      g.fillStyle = shade(c, -0.1);
      g.beginPath(); g.moveTo(s * 0.06, s * 0.28); g.lineTo(-s * 0.08, s * 0.4); g.lineTo(s * 0.14, s * 0.38); g.closePath(); g.fill();
      g.strokeStyle = shade(c, -0.3); g.lineWidth = s * 0.015;
      g.beginPath(); g.moveTo(-s * 0.26, -s * 0.06); g.quadraticCurveTo(-s * 0.3, -s * 0.3, -s * 0.05, -s * 0.38); g.stroke();
      g.beginPath(); g.moveTo(-s * 0.24, -s * 0.08); g.quadraticCurveTo(-s * 0.15, -s * 0.3, s * 0.1, -s * 0.34); g.stroke();
      eye(g, -s * 0.18, -s * 0.04, s * 0.05, -1);
    },
    dolphin(g, s, c) {
      g.fillStyle = grad(g, 0, 0, s * 0.35, c);
      g.beginPath();
      g.moveTo(-s * 0.4, s * 0.02);
      g.quadraticCurveTo(-s * 0.32, -s * 0.06, -s * 0.24, -s * 0.06);
      g.quadraticCurveTo(-s * 0.05, -s * 0.24, s * 0.22, -s * 0.12);
      g.lineTo(s * 0.4, -s * 0.24); g.lineTo(s * 0.34, -s * 0.06); g.lineTo(s * 0.42, s * 0.08);
      g.lineTo(s * 0.22, 0);
      g.quadraticCurveTo(0, s * 0.18, -s * 0.24, s * 0.06);
      g.quadraticCurveTo(-s * 0.34, s * 0.06, -s * 0.4, s * 0.02);
      g.fill(); outline(g, s);
      g.fillStyle = shade(c, -0.15);
      g.beginPath(); g.moveTo(-s * 0.04, -s * 0.17); g.quadraticCurveTo(s * 0.02, -s * 0.34, s * 0.1, -s * 0.34); g.quadraticCurveTo(s * 0.06, -s * 0.24, s * 0.08, -s * 0.15); g.fill();
      g.beginPath(); g.moveTo(-s * 0.05, s * 0.08); g.lineTo(s * 0.02, s * 0.22); g.lineTo(s * 0.06, s * 0.08); g.fill();
      g.fillStyle = '#eaf4fb';
      g.beginPath(); g.moveTo(-s * 0.36, s * 0.03); g.quadraticCurveTo(-s * 0.1, s * 0.16, s * 0.16, s * 0.02); g.quadraticCurveTo(-s * 0.1, s * 0.08, -s * 0.36, s * 0.03); g.fill();
      eye(g, -s * 0.18, -s * 0.06, s * 0.045, -1);
    },
    pearl(g, s, c) {
      const d = shade(c, -0.2);
      g.fillStyle = d;
      g.beginPath(); g.ellipse(0, s * 0.12, s * 0.36, s * 0.16, 0, 0, Math.PI * 2); g.fill(); outline(g, s);
      g.fillStyle = grad(g, 0, -s * 0.12, s * 0.34, c);
      g.beginPath(); g.ellipse(0, -s * 0.02, s * 0.34, s * 0.26, 0, Math.PI, 0); g.lineTo(s * 0.34, s * 0.08); g.lineTo(-s * 0.34, s * 0.08); g.closePath(); g.fill(); outline(g, s);
      g.strokeStyle = shade(c, -0.3); g.lineWidth = s * 0.02;
      for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * s * 0.05, s * 0.06); g.lineTo(i * s * 0.14, -s * 0.24 + Math.abs(i) * s * 0.04); g.stroke(); }
      const pg = g.createRadialGradient(-s * 0.04, s * 0.06, s * 0.01, 0, s * 0.1, s * 0.12);
      pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.7, '#f1ecff'); pg.addColorStop(1, '#c7bde8');
      g.fillStyle = pg; g.beginPath(); g.arc(0, s * 0.12, s * 0.11, 0, Math.PI * 2); g.fill(); outline(g, s);
    },
    anchor(g, s, c) {
      g.strokeStyle = c; g.lineWidth = s * 0.075; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, -s * 0.24); g.lineTo(0, s * 0.32); g.stroke();
      g.beginPath(); g.moveTo(-s * 0.16, -s * 0.12); g.lineTo(s * 0.16, -s * 0.12); g.stroke();
      g.beginPath(); g.arc(0, s * 0.02, s * 0.3, Math.PI * 0.18, Math.PI * 0.82); g.stroke();
      g.fillStyle = c;
      for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * s * 0.33, s * 0.06); g.lineTo(k * s * 0.38, s * 0.22); g.lineTo(k * s * 0.22, s * 0.18); g.fill(); }
      g.lineWidth = s * 0.055;
      g.beginPath(); g.arc(0, -s * 0.31, s * 0.08, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#f6c344'; g.lineWidth = s * 0.03;
      g.beginPath(); g.moveTo(s * 0.06, -s * 0.36); g.bezierCurveTo(s * 0.35, -s * 0.3, -s * 0.3, -s * 0.05, s * 0.2, s * 0.05); g.stroke();
    },
    coral(g, s, c) {
      g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round';
      const br = (x, y, a, len, w, depth) => {
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
        if (depth > 0) { br(x2, y2, a - 0.5, len * 0.72, w * 0.75, depth - 1); br(x2, y2, a + 0.45, len * 0.7, w * 0.75, depth - 1); }
        else { g.fillStyle = shade(c, 0.4); g.beginPath(); g.arc(x2, y2, w * 0.6, 0, Math.PI * 2); g.fill(); }
      };
      br(0, s * 0.36, -Math.PI / 2, s * 0.22, s * 0.1, 3);
      g.fillStyle = '#c99a6b'; g.beginPath(); g.ellipse(0, s * 0.38, s * 0.2, s * 0.05, 0, 0, Math.PI * 2); g.fill();
    },
    urchin(g, s, c) {
      g.strokeStyle = c; g.lineCap = 'round';
      for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9; g.lineWidth = s * 0.03; g.beginPath(); g.moveTo(Math.cos(a) * s * 0.18, s * 0.04 + Math.sin(a) * s * 0.18); g.lineTo(Math.cos(a) * s * 0.4, s * 0.04 + Math.sin(a) * s * 0.4); g.stroke(); }
      g.fillStyle = grad(g, 0, s * 0.04, s * 0.22, '#7a45a8');
      g.beginPath(); g.arc(0, s * 0.04, s * 0.22, 0, Math.PI * 2); g.fill(); outline(g, s);
      eye(g, -s * 0.08, 0, s * 0.055); eye(g, s * 0.08, 0, s * 0.055);
      g.strokeStyle = '#fff'; g.lineWidth = s * 0.02;
      g.beginPath(); g.arc(0, s * 0.06, s * 0.05, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
    },
    nautilus(g, s, c) {
      g.fillStyle = grad(g, s * 0.04, 0, s * 0.32, c);
      g.beginPath(); g.arc(s * 0.04, 0, s * 0.3, 0, Math.PI * 2); g.fill(); outline(g, s);
      g.strokeStyle = '#fff3e0'; g.lineWidth = s * 0.035; g.lineCap = 'round';
      g.beginPath();
      for (let t = 0; t < 4.2 * Math.PI; t += 0.15) { const r = s * 0.02 + t * s * 0.02; const x = s * 0.06 + Math.cos(t) * r, y = Math.sin(t) * r; if (t === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
      g.strokeStyle = shade(c, -0.3); g.lineWidth = s * 0.03;
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-s * 0.24, s * 0.08 + i * s * 0.05); g.quadraticCurveTo(-s * 0.36, s * 0.14 + i * s * 0.06, -s * 0.4, s * 0.06 + i * s * 0.09); g.stroke(); }
      eye(g, -s * 0.2, -s * 0.04, s * 0.05, -1);
    },
    ray(g, s, c) {
      g.strokeStyle = shade(c, -0.2); g.lineWidth = s * 0.03; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, s * 0.14); g.quadraticCurveTo(s * 0.06, s * 0.3, -s * 0.04, s * 0.42); g.stroke();
      g.fillStyle = grad(g, 0, -s * 0.02, s * 0.36, c);
      g.beginPath();
      g.moveTo(0, -s * 0.22);
      g.quadraticCurveTo(s * 0.18, -s * 0.2, s * 0.42, -s * 0.02);
      g.quadraticCurveTo(s * 0.2, s * 0.04, 0, s * 0.18);
      g.quadraticCurveTo(-s * 0.2, s * 0.04, -s * 0.42, -s * 0.02);
      g.quadraticCurveTo(-s * 0.18, -s * 0.2, 0, -s * 0.22);
      g.fill(); outline(g, s);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      for (const [x, y] of [[-s * 0.2, -s * 0.06], [s * 0.2, -s * 0.06], [-s * 0.12, s * 0.02], [s * 0.12, s * 0.02]]) { g.beginPath(); g.arc(x, y, s * 0.022, 0, Math.PI * 2); g.fill(); }
      eye(g, -s * 0.07, -s * 0.1, s * 0.045); eye(g, s * 0.07, -s * 0.1, s * 0.045);
      smile(g, 0, -s * 0.0, s * 0.035, s * 0.016);
    },
    chest(g, s, c) {
      g.fillStyle = grad(g, 0, s * 0.08, s * 0.3, c);
      g.fillRect(-s * 0.3, -s * 0.04, s * 0.6, s * 0.32);
      g.strokeStyle = 'rgba(30,20,50,0.35)'; g.lineWidth = s * 0.025; g.strokeRect(-s * 0.3, -s * 0.04, s * 0.6, s * 0.32);
      g.fillStyle = shade(c, 0.15);
      g.beginPath(); g.moveTo(-s * 0.3, -s * 0.04); g.lineTo(-s * 0.3, -s * 0.16); g.quadraticCurveTo(0, -s * 0.36, s * 0.3, -s * 0.16); g.lineTo(s * 0.3, -s * 0.04); g.closePath(); g.fill(); outline(g, s);
      g.fillStyle = '#ffd34d';
      for (const x of [-s * 0.22, s * 0.18]) g.fillRect(x, -s * 0.24, s * 0.05, s * 0.52);
      g.fillRect(-s * 0.06, -s * 0.08, s * 0.12, s * 0.12);
      g.fillStyle = '#7a4a1f'; g.beginPath(); g.arc(0, -s * 0.02, s * 0.022, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff6b0';
      for (const [x, y] of [[-s * 0.1, -s * 0.3], [s * 0.12, -s * 0.33], [s * 0.02, -s * 0.38]]) { g.beginPath(); g.moveTo(x, y - s * 0.05); g.lineTo(x + s * 0.015, y - s * 0.015); g.lineTo(x + s * 0.05, y); g.lineTo(x + s * 0.015, y + s * 0.015); g.lineTo(x, y + s * 0.05); g.lineTo(x - s * 0.015, y + s * 0.015); g.lineTo(x - s * 0.05, y); g.lineTo(x - s * 0.015, y - s * 0.015); g.fill(); }
    },
    kelp(g, s, c) {
      const leaf = (x, h, bend, col) => {
        g.fillStyle = col;
        g.beginPath(); g.moveTo(x - s * 0.05, s * 0.36);
        g.bezierCurveTo(x - s * 0.12 + bend, s * 0.1, x + bend * 1.6 - s * 0.06, -h * 0.5, x + bend, -h);
        g.bezierCurveTo(x + bend * 1.6 + s * 0.08, -h * 0.5, x + s * 0.12 + bend, s * 0.1, x + s * 0.05, s * 0.36);
        g.fill(); outline(g, s);
      };
      leaf(-s * 0.16, s * 0.22, -s * 0.06, shade(c, -0.15));
      leaf(s * 0.16, s * 0.26, s * 0.06, shade(c, -0.05));
      leaf(0, s * 0.38, s * 0.03, c);
      g.fillStyle = 'rgba(255,255,255,0.7)';
      for (const [x, y, r] of [[s * 0.24, -s * 0.24, 0.035], [s * 0.3, -s * 0.34, 0.022], [-s * 0.26, -s * 0.14, 0.025]]) { g.beginPath(); g.arc(x, y, s * r, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#c99a6b'; g.beginPath(); g.ellipse(0, s * 0.37, s * 0.26, s * 0.05, 0, 0, Math.PI * 2); g.fill();
    },
  };

  // One local atlas keeps all twenty collectibles consistent and needs one decode.
  // The path artwork above remains a usable fallback if the asset cannot load.
  const atlas = new Image();
  let atlasReady = false;
  const ready = new Promise(resolve => {
    atlas.onload = () => { atlasReady = true; resolve(); };
    atlas.onerror = () => resolve();
    atlas.src = 'art/collectibles.webp';
  });
  function draw(g, kind, cx, cy, s) {
    if (atlasReady) {
      const k = kind % KINDS.length, w = atlas.naturalWidth / 4;
      // Actual row gutters, rather than equal fifths: the final row starts slightly high.
      // This keeps the kelp tip out of the urchin and neighbouring coral out of the shrimp.
      const rows = [0, 285, 562, 834, 1103, 1402], row = Math.floor(k / 4);
      const sy = rows[row] / 1402 * atlas.naturalHeight;
      const h = (rows[row + 1] - rows[row]) / 1402 * atlas.naturalHeight;
      g.drawImage(atlas, (k % 4) * w + 2, sy + 2, w - 4, h - 4, cx - s / 2, cy - s / 2, s, s);
      return;
    }
    const k = KINDS[kind % KINDS.length];
    g.save();
    g.translate(cx, cy);
    D[k.id](g, s, k.color);
    g.restore();
  }

  root.TideArt = { KINDS, draw, shade, ready };
})(this);
