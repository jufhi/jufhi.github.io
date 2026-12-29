/* Continuous collision queries shared by projectiles and area attacks. */
(function (root) {
  'use strict';
  function boxHit(x, y, dx, dy, left, top, right, bottom) {
    let lo = 0, hi = 1;
    for (const [p, d, a, b] of [[x, dx, left, right], [y, dy, top, bottom]]) {
      if (Math.abs(d) < 1e-10) { if (p < a || p > b) return null; }
      else {
        const t1 = (a - p) / d, t2 = (b - p) / d;
        lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2));
        if (lo > hi) return null;
      }
    }
    return lo;
  }
  function trace(tiles, width, height, size, x0, y0, x1, y1, radius = 0) {
    const dx = x1 - x0, dy = y1 - y0;
    const minX = Math.max(-1, Math.floor((Math.min(x0, x1) - radius - 1e-7) / size));
    const maxX = Math.min(width, Math.floor((Math.max(x0, x1) + radius) / size));
    const minY = Math.max(-1, Math.floor((Math.min(y0, y1) - radius - 1e-7) / size));
    const maxY = Math.min(height, Math.floor((Math.max(y0, y1) + radius) / size));
    let hit = null;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const i = x < 0 || y < 0 || x >= width || y >= height ? -1 : y * width + x;
      if (i >= 0 && tiles[i] === 0) continue;
      const t = boxHit(x0, y0, dx, dy, x * size - radius, y * size - radius, (x + 1) * size + radius, (y + 1) * size + radius);
      if (t !== null && (!hit || t < hit.t)) hit = { i, t };
    }
    if (!hit) return null;
    // Stop just outside the surface, so a returning shot does not start inside rock.
    const t = Math.max(0, hit.t - 0.01 / (Math.hypot(dx, dy) || 1));
    return Object.assign(hit, { x: x0 + dx * t, y: y0 + dy * t });
  }
  function circleHit(x0, y0, x1, y1, x, y, radius) {
    const dx = x1 - x0, dy = y1 - y0, ox = x0 - x, oy = y0 - y;
    const c = ox * ox + oy * oy - radius * radius;
    if (c <= 0) return 0;
    const a = dx * dx + dy * dy, b = ox * dx + oy * dy, disc = b * b - a * c;
    if (!a || disc < 0) return null;
    const t = (-b - Math.sqrt(disc)) / a;
    return t >= 0 && t <= 1 ? t : null;
  }
  const api = { trace, circleHit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GD_COLLISION = api;
})(this);
