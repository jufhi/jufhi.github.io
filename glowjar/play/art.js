/* Glowjar art: fireflies and jars drawn on canvas. No image files needed. */
(function (root) {
  'use strict';

  // 12 glow colors. Each also has its own mark, so colors can be told apart without color vision.
  const COLORS = [
    { glow: '#ffe14d', body: '#fff3a0', deep: '#c9a400', name: 'yellow' },
    { glow: '#7dff4f', body: '#d4ffb8', deep: '#3a9e1c', name: 'lime' },
    { glow: '#44e5ff', body: '#c2f7ff', deep: '#0f8fb0', name: 'cyan' },
    { glow: '#ff5fc8', body: '#ffc4ec', deep: '#b0207f', name: 'pink' },
    { glow: '#ff9636', body: '#ffd2a6', deep: '#b55a0c', name: 'orange' },
    { glow: '#a979ff', body: '#e0cfff', deep: '#6236c2', name: 'violet' },
    { glow: '#ff4a55', body: '#ffb8bd', deep: '#b01a26', name: 'red' },
    { glow: '#eef6ff', body: '#ffffff', deep: '#8a9bb5', name: 'white' },
    { glow: '#4f86ff', body: '#c3d6ff', deep: '#1d47b5', name: 'blue' },
    { glow: '#2ee6a6', body: '#b8ffe6', deep: '#0e9466', name: 'mint' },
    { glow: '#e2b45c', body: '#f7e2b5', deep: '#94661a', name: 'amber' },
    { glow: '#ff9bb8', body: '#ffe0ea', deep: '#c24f72', name: 'rose' },
  ];

  function symbol(ctx, k, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    switch (k % 12) {
      case 0: ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2); ctx.fill(); break;
      case 1: ctx.moveTo(0, -s * 0.55); ctx.lineTo(s * 0.5, s * 0.38); ctx.lineTo(-s * 0.5, s * 0.38); ctx.closePath(); ctx.fill(); break;
      case 2: ctx.rect(-s * 0.38, -s * 0.38, s * 0.76, s * 0.76); ctx.fill(); break;
      case 3: ctx.moveTo(0, -s * 0.55); ctx.lineTo(s * 0.42, 0); ctx.lineTo(0, s * 0.55); ctx.lineTo(-s * 0.42, 0); ctx.closePath(); ctx.fill(); break;
      case 4:
        for (let i = 0; i < 10; i++) {
          const r = i % 2 ? s * 0.24 : s * 0.58, a = -Math.PI / 2 + i * Math.PI / 5;
          ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath(); ctx.fill(); break;
      case 5: ctx.rect(-s * 0.14, -s * 0.5, s * 0.28, s); ctx.rect(-s * 0.5, -s * 0.14, s, s * 0.28); ctx.fill(); break;
      case 6: ctx.lineWidth = s * 0.26; ctx.lineCap = 'round'; ctx.moveTo(-s * 0.34, -s * 0.34); ctx.lineTo(s * 0.34, s * 0.34); ctx.moveTo(s * 0.34, -s * 0.34); ctx.lineTo(-s * 0.34, s * 0.34); ctx.stroke(); break;
      case 7: ctx.lineWidth = s * 0.2; ctx.arc(0, 0, s * 0.36, 0, Math.PI * 2); ctx.stroke(); break;
      case 8: ctx.arc(0, 0, s * 0.44, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.lineWidth = s * 0.12; ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2); ctx.stroke(); break;
      case 9: ctx.rect(-s * 0.46, -s * 0.4, s * 0.92, s * 0.2); ctx.rect(-s * 0.46, -s * 0.1, s * 0.92, s * 0.2); ctx.rect(-s * 0.46, s * 0.2, s * 0.92, s * 0.2); ctx.fill(); break;
      case 10:
        ctx.moveTo(0, s * 0.48);
        ctx.bezierCurveTo(-s * 0.7, -s * 0.05, -s * 0.3, -s * 0.6, 0, -s * 0.22);
        ctx.bezierCurveTo(s * 0.3, -s * 0.6, s * 0.7, -s * 0.05, 0, s * 0.48);
        ctx.fill(); break;
      default:
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * 2 / 5 - Math.PI / 2;
          ctx.moveTo(Math.cos(a) * s * 0.32 + s * 0.18, Math.sin(a) * s * 0.32);
          ctx.arc(Math.cos(a) * s * 0.32, Math.sin(a) * s * 0.32, s * 0.18, 0, Math.PI * 2);
        }
        ctx.fill(); break;
    }
    ctx.restore();
  }

  // Draws one firefly centered at (x, y). r = radius of its glowing body.
  // opts: { t: time in s, phase, sleeping, lifted, scale, flap, tilt, happy }
  function firefly(ctx, color, x, y, r, opts) {
    opts = opts || {};
    const t = opts.t || 0;
    const ph = opts.phase || 0;
    const sleeping = !!opts.sleeping;
    const C = sleeping ? { glow: '#6b7596', body: '#8d97b6', deep: '#465072' } : COLORS[color];
    const pulse = sleeping ? 0 : 0.78 + 0.22 * Math.sin(t * 2.4 + ph);
    ctx.save();
    ctx.translate(x, y);
    if (opts.scale) ctx.scale(opts.scale, opts.scale);
    if (opts.tilt) ctx.rotate(opts.tilt);

    // soft halo (additive light)
    if (!sleeping) {
      const hr = r * (opts.lifted ? 2.6 : 2.05) * (0.92 + 0.1 * pulse);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, r * 0.2, r * 0.3, 0, r * 0.2, hr);
      g.addColorStop(0, hexA(C.glow, 0.42 * pulse + (opts.lifted ? 0.2 : 0)));
      g.addColorStop(0.5, hexA(C.glow, 0.12 * pulse));
      g.addColorStop(1, hexA(C.glow, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, r * 0.2, hr, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }

    // wings: tinted, shimmering
    const flap = opts.flap ? Math.sin(t * 38 + ph) * 0.45 : Math.sin(t * 2.6 + ph) * 0.07;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * r * 0.32, -r * 0.42);
      ctx.rotate(side * (0.62 + flap));
      const wg = ctx.createLinearGradient(0, -r * 0.3, side * r * 0.95, r * 0.2);
      wg.addColorStop(0, sleeping ? 'rgba(190,200,230,0.45)' : 'rgba(255,255,255,0.75)');
      wg.addColorStop(1, sleeping ? 'rgba(150,160,200,0.15)' : hexA(C.glow, 0.28));
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(side * r * 0.46, -r * 0.08, r * 0.56, r * 0.3, side * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = sleeping ? 'rgba(210,218,240,0.45)' : 'rgba(255,255,255,0.85)';
      ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.stroke();
      // wing vein
      ctx.beginPath();
      ctx.moveTo(side * r * 0.05, -r * 0.05);
      ctx.quadraticCurveTo(side * r * 0.45, -r * 0.2, side * r * 0.88, -r * 0.12);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.stroke();
      ctx.restore();
    }

    // glowing body
    const by = r * 0.22;
    const bg = ctx.createRadialGradient(-r * 0.22, by - r * 0.25, r * 0.05, 0, by, r * 0.85);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.3, C.body);
    bg.addColorStop(0.78, C.glow);
    bg.addColorStop(1, C.deep);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(0, by, r * 0.74, r * 0.76, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hexA(C.deep, 0.9);
    ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.stroke();
    // belly stripes
    ctx.strokeStyle = hexA(C.deep, 0.22);
    ctx.lineWidth = Math.max(1, r * 0.07);
    for (const k of [0.42, 0.72]) {
      ctx.beginPath();
      ctx.ellipse(0, by + r * (k - 0.5), r * 0.6 * Math.sqrt(1 - (k - 0.5) * (k - 0.5) * 2.5), r * 0.12, 0, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    // mark
    if (!sleeping) {
      ctx.fillStyle = hexA(C.deep, 0.9);
      ctx.strokeStyle = hexA(C.deep, 0.9);
      symbol(ctx, color, 0, by + r * 0.14, r * 0.55);
    }
    // gloss
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, by - r * 0.3, r * 0.17, r * 0.1, -0.7, 0, Math.PI * 2);
    ctx.fill();

    // head
    const hy = -r * 0.58, hr = r * 0.46;
    const hg = ctx.createRadialGradient(-hr * 0.35, hy - hr * 0.4, hr * 0.1, 0, hy, hr);
    hg.addColorStop(0, sleeping ? '#5a6280' : '#5b4a8a');
    hg.addColorStop(1, sleeping ? '#2b3047' : '#241a40');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(0, hy, hr, 0, Math.PI * 2); ctx.fill();
    // antennae with glowing tips
    ctx.strokeStyle = sleeping ? '#2b3047' : '#241a40';
    ctx.lineWidth = Math.max(1, r * 0.07);
    ctx.lineCap = 'round';
    const wob = Math.sin(t * 3 + ph) * r * 0.05;
    for (const side of [-1, 1]) {
      const tx = side * r * 0.5 + wob, ty = -r * 1.32;
      ctx.beginPath();
      ctx.moveTo(side * r * 0.14, hy - hr * 0.85);
      ctx.quadraticCurveTo(side * r * 0.2, -r * 1.3, tx, ty);
      ctx.stroke();
      ctx.fillStyle = sleeping ? '#6b7596' : C.glow;
      ctx.beginPath(); ctx.arc(tx, ty, r * 0.1, 0, Math.PI * 2); ctx.fill();
    }
    // face
    const ey = hy - hr * 0.05, ex = hr * 0.4;
    if (sleeping) {
      ctx.strokeStyle = '#d6dcf0';
      ctx.lineWidth = Math.max(1, r * 0.065);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * ex, ey - hr * 0.05, hr * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    } else {
      const blink = (Math.sin(t * 0.9 + ph * 3) > 0.985) ? 0.15 : 1;
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(side * ex, ey, hr * 0.3, hr * 0.36 * blink, 0, 0, Math.PI * 2); ctx.fill();
        if (blink > 0.5) {
          ctx.fillStyle = '#1a1230';
          ctx.beginPath(); ctx.arc(side * ex + hr * 0.04, ey + hr * 0.07, hr * 0.19, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(side * ex - hr * 0.03, ey - hr * 0.03, hr * 0.07, 0, Math.PI * 2); ctx.fill();
        }
      }
      // cheeks
      ctx.fillStyle = 'rgba(255,120,170,0.55)';
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(side * hr * 0.66, ey + hr * 0.38, hr * 0.15, hr * 0.09, 0, 0, Math.PI * 2); ctx.fill(); }
      // smile
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.beginPath();
      if (opts.happy) ctx.arc(0, ey + hr * 0.3, hr * 0.2, 0.05 * Math.PI, 0.95 * Math.PI);
      else ctx.arc(0, ey + hr * 0.33, hr * 0.12, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();

    // little "z" for sleeping fireflies
    if (sleeping && opts.z !== false) {
      ctx.save();
      const zt = (t * 0.5 + ph * 0.37) % 1;
      ctx.globalAlpha = 0.9 * Math.sin(zt * Math.PI);
      ctx.fillStyle = '#dfe4f6';
      ctx.font = '900 ' + Math.round(r * (0.45 + zt * 0.25)) + 'px Nunito, system-ui, sans-serif';
      ctx.fillText('z', x + r * 0.5 + zt * r * 0.35, y - r * 0.7 - zt * r * 0.7);
      ctx.restore();
    }
  }

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // Jar shape: body rect (x, y, w, h) with a narrower neck on top.
  function jarPath(ctx, x, y, w, h) {
    const neck = w * 0.12, nh = w * 0.22, rr = w * 0.26;
    ctx.beginPath();
    ctx.moveTo(x + neck, y);
    ctx.lineTo(x + w - neck, y);
    ctx.lineTo(x + w - neck, y + nh * 0.6);
    ctx.quadraticCurveTo(x + w, y + nh * 0.8, x + w, y + nh * 1.6);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + nh * 1.6);
    ctx.quadraticCurveTo(x, y + nh * 0.8, x + neck, y + nh * 0.6);
    ctx.closePath();
  }

  function jarBack(ctx, x, y, w, h, glowColor, glowA) {
    ctx.save();
    if (glowColor != null && glowA > 0) {
      const C = COLORS[glowColor];
      const g = ctx.createRadialGradient(x + w / 2, y + h * 0.55, w * 0.2, x + w / 2, y + h * 0.55, h * 0.9);
      g.addColorStop(0, hexA(C.glow, 0.45 * glowA));
      g.addColorStop(1, hexA(C.glow, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - h, y - h * 0.4, w + h * 2, h * 1.9);
    }
    jarPath(ctx, x, y, w, h);
    const g2 = ctx.createLinearGradient(x, 0, x + w, 0);
    g2.addColorStop(0, 'rgba(160,200,255,0.10)');
    g2.addColorStop(0.5, 'rgba(160,200,255,0.04)');
    g2.addColorStop(1, 'rgba(160,200,255,0.12)');
    ctx.fillStyle = g2;
    ctx.fill();
    ctx.restore();
  }

  function jarFront(ctx, x, y, w, h, opts) {
    opts = opts || {};
    ctx.save();
    jarPath(ctx, x, y, w, h);
    ctx.lineWidth = Math.max(2, w * 0.05);
    ctx.strokeStyle = opts.selected ? 'rgba(255,240,170,0.95)' : opts.target ? 'rgba(170,255,200,0.9)' : 'rgba(200,225,255,0.55)';
    ctx.stroke();
    // shine
    ctx.beginPath();
    ctx.moveTo(x + w * 0.16, y + w * 0.5);
    ctx.quadraticCurveTo(x + w * 0.1, y + h * 0.5, x + w * 0.18, y + h - w * 0.3);
    ctx.lineWidth = Math.max(2, w * 0.07);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w * 0.82, y + w * 0.6);
    ctx.lineTo(x + w * 0.82, y + w * 0.85);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.stroke();
    // bottom curve highlight
    ctx.beginPath();
    ctx.moveTo(x + w * 0.25, y + h - w * 0.1);
    ctx.quadraticCurveTo(x + w * 0.5, y + h - w * 0.02, x + w * 0.75, y + h - w * 0.1);
    ctx.lineWidth = Math.max(1.5, w * 0.035);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.stroke();
    // glass rim band
    const rg = ctx.createLinearGradient(x, 0, x + w, 0);
    rg.addColorStop(0, 'rgba(170,200,240,0.75)');
    rg.addColorStop(0.3, 'rgba(255,255,255,0.9)');
    rg.addColorStop(0.6, 'rgba(180,205,240,0.7)');
    rg.addColorStop(1, 'rgba(120,150,200,0.75)');
    ctx.fillStyle = rg;
    roundRect(ctx, x + w * 0.05, y - w * 0.07, w * 0.9, w * 0.16, w * 0.07);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,80,130,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // Tinted jar: a colored glass band plus a badge with the color's mark. Only that color may enter.
  function tint(ctx, x, y, w, h, color, t) {
    const C = COLORS[color];
    const pulse = 0.75 + 0.25 * Math.sin((t || 0) * 2.4 + color);
    ctx.save();
    jarPath(ctx, x, y, w, h);
    ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, hexA(C.glow, 0));
    g.addColorStop(1, hexA(C.glow, 0.22 * pulse));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    ctx.save();
    jarPath(ctx, x, y, w, h);
    ctx.lineWidth = Math.max(2.5, w * 0.07);
    ctx.strokeStyle = hexA(C.glow, 0.8 * pulse);
    ctx.shadowColor = C.glow; ctx.shadowBlur = w * 0.25;
    ctx.stroke();
    ctx.shadowBlur = 0;
    // badge under the jar
    const r = Math.max(7, w * 0.2), bx = x + w / 2, by = y + h + r * 0.9;
    ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fillStyle = C.glow; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = C.deep; ctx.stroke();
    ctx.fillStyle = C.deep;
    symbol(ctx, color, bx, by, r * 1.1);
    ctx.restore();
  }

  // Cork lid. drop: 0 (above) .. 1 (in place)
  function lid(ctx, x, y, w, drop) {
    const off = (1 - drop) * -w * 0.9;
    ctx.save();
    ctx.globalAlpha = Math.min(1, drop * 1.5);
    const lx = x + w * 0.04, ly = y - w * 0.2 + off, lw = w * 0.92, lh = w * 0.3;
    const g = ctx.createLinearGradient(0, ly, 0, ly + lh);
    g.addColorStop(0, '#d9a066');
    g.addColorStop(1, '#9b6534');
    ctx.fillStyle = g;
    roundRect(ctx, lx, ly, lw, lh, w * 0.08);
    ctx.fill();
    ctx.fillStyle = 'rgba(80,45,20,0.35)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(lx + lw * (0.2 + i * 0.2), ly + lh * (i % 2 ? 0.35 : 0.62), w * 0.025, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Leaf cover over a locked jar, with the number of jars still to seal.
  function leaf(ctx, x, y, w, h, need, t, away) {
    away = away || 0;
    ctx.save();
    const cx = x + w / 2, cy = y + h / 2;
    ctx.translate(cx + away * w * 2.5, cy - away * h * 0.8);
    ctx.rotate(-0.25 + Math.sin(t * 1.3) * 0.03 + away * 2.2);
    ctx.globalAlpha = 1 - away;
    const L = h * 0.5, W = w * 0.72;
    ctx.beginPath();
    ctx.moveTo(0, -L);
    ctx.bezierCurveTo(W * 1.1, -L * 0.5, W * 0.9, L * 0.6, 0, L);
    ctx.bezierCurveTo(-W * 0.9, L * 0.6, -W * 1.1, -L * 0.5, 0, -L);
    const g = ctx.createLinearGradient(-W, -L, W, L);
    g.addColorStop(0, '#5fd36b');
    g.addColorStop(1, '#1f7a3b');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#155c2b';
    ctx.lineWidth = Math.max(2, w * 0.04);
    ctx.stroke();
    // veins
    ctx.strokeStyle = 'rgba(210,255,200,0.45)';
    ctx.lineWidth = Math.max(1, w * 0.03);
    ctx.beginPath(); ctx.moveTo(0, -L * 0.9); ctx.lineTo(0, L * 1.15); ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      const yy = i * L * 0.3;
      ctx.beginPath(); ctx.moveTo(0, yy); ctx.quadraticCurveTo(W * 0.35, yy - L * 0.12, W * 0.62, yy - L * 0.25); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, yy); ctx.quadraticCurveTo(-W * 0.35, yy - L * 0.12, -W * 0.62, yy - L * 0.25); ctx.stroke();
    }
    ctx.rotate(0.25);
    // badge
    if (need > 0 && away === 0) {
      const br = w * 0.3;
      ctx.fillStyle = '#fff7d6';
      ctx.beginPath(); ctx.arc(0, 0, br, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#155c2b'; ctx.lineWidth = Math.max(2, w * 0.04); ctx.stroke();
      ctx.fillStyle = '#155c2b';
      ctx.font = '900 ' + Math.round(br * 1.25) + 'px Nunito, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(need), 0, br * 0.08);
    }
    ctx.restore();
  }

  // App icon / logo: a jar full of fireflies at night.
  function drawIcon(ctx, S) {
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, '#1b1450');
    g.addColorStop(1, '#0b2a4a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    // stars
    const sr = [0.12, 0.2, 0.83, 0.15, 0.7, 0.08, 0.9, 0.35, 0.18, 0.4, 0.3, 0.07, 0.6, 0.18];
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < sr.length; i += 2) { ctx.beginPath(); ctx.arc(sr[i] * S, sr[i + 1] * S, S * 0.006, 0, Math.PI * 2); ctx.fill(); }
    // moon
    ctx.fillStyle = '#fff4c4';
    ctx.beginPath(); ctx.arc(S * 0.82, S * 0.17, S * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1450';
    ctx.beginPath(); ctx.arc(S * 0.795, S * 0.15, S * 0.06, 0, Math.PI * 2); ctx.fill();
    // grass
    ctx.fillStyle = '#071c2c';
    ctx.beginPath(); ctx.moveTo(0, S);
    for (let i = 0; i <= 20; i++) ctx.lineTo(i * S / 20, S * (0.86 + (i % 2 ? -0.05 : 0.02)));
    ctx.lineTo(S, S); ctx.fill();
    const w = S * 0.46, h = S * 0.6, x = (S - w) / 2, y = S * 0.24;
    jarBack(ctx, x, y, w, h, 0, 1);
    const r = w * 0.17;
    const pos = [[0.3, 0.8, 0], [0.7, 0.78, 3], [0.5, 0.58, 2], [0.28, 0.42, 1], [0.7, 0.4, 4]];
    pos.forEach((p, i) => firefly(ctx, p[2], x + w * p[0], y + h * p[1], r, { t: 1.2, phase: i }));
    jarFront(ctx, x, y, w, h);
    lid(ctx, x, y, w, 1);
    // a firefly outside
    firefly(ctx, 5, S * 0.17, S * 0.6, r * 0.8, { t: 0.3, tilt: -0.3 });
  }

  root.GlowArt = { COLORS, firefly, jarBack, jarFront, lid, leaf, tint, drawIcon, hexA, roundRect, symbol };
})(this);
