/* Hollowstrike 3D renderer: real-time WebGL scene (Three.js) seen from above.
   The game rules live in game.js; every frame it hands its state to R3D.frame(),
   which mirrors it into a lit 3D scene: rock that casts shadows, a flashlight on the gun,
   point lights for shots and blasts, PBR materials and bloom. All models and textures are
   built in code at start-up (no external assets). */
(function (root) {
  'use strict';
  const THREE = root.THREE;
  if (!THREE) return;
  const T = 32, WH = 46, MW = 64, MH = 64;
  const EMPTY = 0, CHEST = 7, EMBER = 8, BEDROCK = 6, GOLD = 4, CRYSTAL = 5;

  let renderer, scene, camera, composer, bloom, canvas, ok = false, W = 0, H = 0, PR = 1;
  try {
    canvas = document.getElementById('gl');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    ok = !!renderer.getContext();
  } catch (e) { ok = false; }
  if (!ok) { root.R3D = { ok: false }; return; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#030405');
  camera = new THREE.PerspectiveCamera(48, 1, 20, 3000);

  // ---------- small helpers ----------
  const V3 = THREE.Vector3, C = (c) => new THREE.Color(c);
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const colCache = {};
  function parseCol(str) { // css colour (incl. rgba) -> {c: Color, a}
    if (colCache[str]) return colCache[str];
    let a = 1, s = str;
    const m = /rgba?\(([^)]+)\)/.exec(str);
    if (m) { const p = m[1].split(',').map(Number); s = 'rgb(' + p[0] + ',' + p[1] + ',' + p[2] + ')'; if (p.length > 3) a = p[3]; }
    const c = new THREE.Color(); try { c.setStyle(s); } catch (e) { c.set('#fff'); }
    return (colCache[str] = { c, a });
  }

  // ---------- procedural PBR textures ----------
  function makeNoise(N, cells, seed) { // periodic value noise lattice, smooth interpolation
    const r = rng(seed), g = new Float32Array(cells * cells);
    for (let i = 0; i < g.length; i++) g[i] = r();
    return (x, y) => {
      const fx = x / N * cells, fy = y / N * cells, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const a = g[((iy % cells + cells) % cells) * cells + ((ix % cells + cells) % cells)], b = g[((iy % cells + cells) % cells) * cells + (((ix + 1) % cells + cells) % cells)];
      const c2 = g[(((iy + 1) % cells + cells) % cells) * cells + ((ix % cells + cells) % cells)], d = g[(((iy + 1) % cells + cells) % cells) * cells + (((ix + 1) % cells + cells) % cells)];
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      return a + (b - a) * sx + (c2 - a) * sy + (a - b - c2 + d) * sx * sy;
    };
  }
  function heightField(N, seed, o) {
    const oct = o.oct || 5, base = o.cells || 4, h = new Float32Array(N * N);
    const ns = []; for (let k = 0; k < oct; k++) ns.push(makeNoise(N, base << k, seed + k * 101));
    const ridge = makeNoise(N, (o.ridgeCells || base * 2), seed + 999);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let v = 0, amp = 1, tot = 0;
      for (let k = 0; k < oct; k++) { v += ns[k](x, y) * amp; tot += amp; amp *= o.rough || 0.5; }
      v /= tot;
      if (o.ridge) { const rr = 1 - Math.abs(ridge(x, y) * 2 - 1); v -= Math.pow(rr, 6) * o.ridge; }
      if (o.pebbles) { /* added below */ }
      h[y * N + x] = v;
    }
    if (o.pebbles) { // scattered stones raise the height locally
      const r = rng(seed + 7);
      for (let i = 0; i < o.pebbles; i++) {
        const cx = r() * N, cy = r() * N, rad = (o.pebR || 3) * (0.5 + r()), hh = 0.12 + r() * 0.15;
        for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
          const d = (x * x + y * y) / (rad * rad); if (d > 1) continue;
          const px = ((Math.floor(cx + x) % N) + N) % N, py = ((Math.floor(cy + y) % N) + N) % N;
          h[py * N + px] = Math.max(h[py * N + px], h[py * N + px] * 0.3 + hh * Math.sqrt(1 - d) + 0.45);
        }
      }
    }
    return h;
  }
  function pbr(N, seed, o) { // -> { map, normalMap, roughnessMap } periodic canvases
    const h = heightField(N, seed, o);
    let lo = 1e9, hi = -1e9; for (const v of h) { if (v < lo) lo = v; if (v > hi) hi = v; }
    const cA = C(o.dark), cB = C(o.light), cAlt = o.alt ? C(o.alt) : null, altN = o.alt ? makeNoise(N, o.altCells || 3, seed + 55) : null;
    const al = document.createElement('canvas'), nm = document.createElement('canvas'), rm = document.createElement('canvas');
    al.width = al.height = nm.width = nm.height = rm.width = rm.height = N;
    const ia = al.getContext('2d').createImageData(N, N), inn = nm.getContext('2d').createImageData(N, N), ir = rm.getContext('2d').createImageData(N, N);
    const r = rng(seed + 3), tmp = new THREE.Color(), s = o.bump || 3;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, v = (h[i] - lo) / (hi - lo || 1);
      tmp.copy(cA).lerp(cB, Math.min(1, Math.max(0, (v - 0.15) * (o.contrast || 1.3))));
      if (cAlt) { const k = altN(x, y); if (k > 0.55) tmp.lerp(cAlt, Math.min(1, (k - 0.55) * 3) * 0.7); }
      const gr = 1 + (r() - 0.5) * (o.grain || 0.12);
      ia.data[i * 4] = Math.min(255, Math.pow(tmp.r, 1 / 2.2) * 255 * gr); ia.data[i * 4 + 1] = Math.min(255, Math.pow(tmp.g, 1 / 2.2) * 255 * gr); ia.data[i * 4 + 2] = Math.min(255, Math.pow(tmp.b, 1 / 2.2) * 255 * gr); ia.data[i * 4 + 3] = 255;
      const hx = h[y * N + (x + 1) % N] - h[y * N + (x - 1 + N) % N], hy = h[((y + 1) % N) * N + x] - h[((y - 1 + N) % N) * N + x];
      const nx = -hx * s * N / 64, ny = -hy * s * N / 64, l = Math.hypot(nx, ny, 1);
      inn.data[i * 4] = (nx / l * 0.5 + 0.5) * 255; inn.data[i * 4 + 1] = (-ny / l * 0.5 + 0.5) * 255; inn.data[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; inn.data[i * 4 + 3] = 255;
      const ro = Math.min(1, Math.max(0, (o.rough0 || 0.85) - v * (o.wet || 0.25)));
      ir.data[i * 4] = ir.data[i * 4 + 1] = ir.data[i * 4 + 2] = ro * 255; ir.data[i * 4 + 3] = 255;
    }
    al.getContext('2d').putImageData(ia, 0, 0); nm.getContext('2d').putImageData(inn, 0, 0); rm.getContext('2d').putImageData(ir, 0, 0);
    const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
    return { map: tex(al, true), normalMap: tex(nm), roughnessMap: tex(rm) };
  }
  function shiftCol(hex, k) { const c = C(hex); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); }

  // ---------- geometry helpers (vertex coloured parts merged into one mesh) ----------
  function part(geo, col, mat4) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (mat4) g.applyMatrix4(mat4);
    const c = C(col), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    return g;
  }
  const M4 = (x, y, z, rx, ry, rz, sx, sy, sz) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new V3(sx || 1, sy || sx || 1, sz || sx || 1));
  function between(geoFn, a, b, r, col) { // a stretched cylinder/capsule from point a to point b
    const d = new V3().subVectors(b, a), len = d.length();
    const g = geoFn(r, len);
    const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize());
    const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new V3(1, 1, 1));
    return part(g, col, m);
  }
  const capG = (r, len) => new THREE.CapsuleGeometry(r, Math.max(0.01, len - r * 2), 4, 8);
  const cylG = (r, len) => new THREE.CylinderGeometry(r, r * 0.8, len, 8);
  const merge = (list) => THREE.mergeGeometries(list, false);
  function sph(x, y, z, rx, ry, rz, col, seg) { return part(new THREE.SphereGeometry(1, seg || 14, Math.max(6, (seg || 14) * 0.7 | 0)), col, M4(x, y, z, 0, 0, 0, rx, ry, rz)); }
  function bumpy(geo, amt, seed) { // roughen a geometry along its normals (organic surfaces)
    const p = geo.attributes.position, n = geo.attributes.normal, r = makeNoise(64, 8, seed);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (r((x * 9 + z * 5) & 63, (y * 9 + z * 3) & 63) - 0.5) * amt;
      p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k, z + n.getZ(i) * k);
    }
    geo.computeVertexNormals(); return geo;
  }

  // ---------- creatures (unit size ~1, facing +x, standing on y=0) ----------
  function legs(list, n, x0, dx, spread, f, col, w, h) {
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const ph = ((i + (s > 0 ? 1 : 0) + f) % 2) ? 0.18 : -0.18, x = x0 + i * dx;
      const hip = new V3(x, h, s * 0.18), knee = new V3(x + ph + 0.06, h + 0.35, s * spread * 0.7), foot = new V3(x + ph * 1.6 + 0.1 - i * 0.08, 0.02, s * spread * 1.15);
      list.push(between(capG, hip, knee, w, col), between(capG, knee, foot, w * 0.75, shiftCol(col, -0.05)));
    }
  }
  function eyes(glow, x, y, z, r, col) { glow.push(sph(x, y, z, r, r, r, col, 8), sph(x, y, -z, r, r, r, col, 8)); }
  const CREATURES = {
    mite(f) { const b = [], g = [];
      legs(b, 3, -0.35, 0.3, 0.75, f, '#2a1a14', 0.06, 0.22);
      b.push(bumpy(sph(-0.35, 0.3, 0, 0.55, 0.32, 0.45, '#4a2e24'), 0.06, 3), sph(0.3, 0.28, 0, 0.32, 0.24, 0.3, '#5a382a'));
      for (const s of [-1, 1]) b.push(between(capG, new V3(0.55, 0.25, s * 0.12), new V3(0.85, 0.22, s * (f ? 0.2 : 0.08)), 0.05, '#2a1a10'));
      eyes(g, 0.5, 0.38, 0.13, 0.05, '#ff4a1a'); return { b, g }; },
    bat(f) { const b = [], g = [];
      b.push(sph(-0.4, 0.9, 0, 0.5, 0.18, 0.2, '#3a3448'), sph(0.1, 0.9, 0, 0.3, 0.22, 0.24, '#4a4058'), sph(0.42, 0.92, 0, 0.18, 0.16, 0.16, '#5a4a68'));
      const wing = (s, a) => part(new THREE.CircleGeometry(1, 16), '#7a8090', M4(0.0, 0.95 + (f ? 0.1 : -0.05) * 0, s * 0.55, -Math.PI / 2 + s * (f ? 0.5 : -0.25), a, 0, 0.75, 0.22, 1));
      b.push(wing(1, 0.3), wing(-1, -0.3), wing(1, -0.4), wing(-1, 0.4));
      eyes(g, 0.55, 0.98, 0.08, 0.045, '#ffd23a'); return { b, g }; },
    spit(f) { const b = [], g = [], k = f ? 1.06 : 0.95;
      legs(b, 3, -0.2, 0.28, 0.7, f, '#2a3020', 0.06, 0.24);
      b.push(sph(0.35, 0.3, 0, 0.3, 0.24, 0.28, '#3a4a28'));
      g.push(sph(-0.35, 0.42, 0, 0.6 * k, 0.45 * k, 0.5 * k, '#7ae02a', 16));
      eyes(g, 0.6, 0.36, 0.12, 0.05, '#e8ff60'); return { b, g }; },
    puff(f) { const b = [], g = [], k = f ? 1.05 : 0.97;
      legs(b, 2, -0.1, 0.3, 0.6, f, '#3a2018', 0.06, 0.2);
      b.push(bumpy(sph(0, 0.5, 0, 0.62 * k, 0.55 * k, 0.6 * k, '#8a3a2a'), 0.08, 9));
      const r = rng(4); for (let i = 0; i < 6; i++) { const a = r() * 6.28, e = r() * 0.8; g.push(sph(Math.cos(a) * 0.45, 0.6 + Math.sin(e) * 0.35, Math.sin(a) * 0.45, 0.09, 0.09, 0.09, '#ffb040', 8)); }
      return { b, g }; },
    golem(f) { const b = [], g = [];
      legs(b, 3, -0.5, 0.42, 0.85, f, '#2c2a2a', 0.09, 0.3);
      b.push(bumpy(sph(-0.25, 0.45, 0, 0.7, 0.42, 0.6, '#4a4848'), 0.1, 5), bumpy(sph(0.4, 0.42, 0, 0.36, 0.32, 0.4, '#555252'), 0.08, 6));
      for (const s of [-1, 1]) { b.push(between(capG, new V3(0.4, 0.4, s * 0.35), new V3(0.9, 0.35, s * (0.6 + (f ? 0.05 : -0.05))), 0.13, '#3c3a3a')); b.push(part(new THREE.ConeGeometry(0.1, 0.35, 6), '#c8c0b0', M4(1.05, 0.35, s * 0.62, 0, 0, -Math.PI / 2))); }
      eyes(g, 0.72, 0.5, 0.15, 0.05, '#ff3a2a'); return { b, g }; },
    tusk(f) { const b = [], g = [];
      legs(b, 3, -0.45, 0.32, 0.7, f, '#3a2a1c', 0.07, 0.26);
      b.push(bumpy(sph(-0.25, 0.38, 0, 0.62, 0.35, 0.46, '#6a4a2a'), 0.07, 8), sph(0.38, 0.34, 0, 0.3, 0.26, 0.3, '#5a3e24'));
      b.push(part(new THREE.ConeGeometry(0.12, 0.6, 8), '#e0d6c0', M4(0.85, 0.36, 0, 0, 0, -Math.PI / 2)));
      eyes(g, 0.55, 0.44, 0.15, 0.045, '#ff6a2a'); return { b, g }; },
    worm(f) { const b = [], g = [];
      for (let i = 0; i < 6; i++) { const x = 0.55 - i * 0.24, z = Math.sin(i * 0.9 + f * 1.6) * 0.12, r = 0.26 - i * 0.02; b.push(sph(x, r, z, r, r, r, i % 2 ? '#7a4a34' : '#8a5a40')); }
      b.push(part(new THREE.TorusGeometry(0.16, 0.05, 6, 12), '#3a1a12', M4(0.78, 0.26, 0, 0, Math.PI / 2, 0)));
      g.push(sph(0.8, 0.26, 0, 0.09, 0.09, 0.09, '#ff5030', 8)); return { b, g }; },
    shroom(f) { const b = [], g = [];
      legs(b, 3, -0.3, 0.28, 0.65, f, '#2a2430', 0.06, 0.22);
      b.push(bumpy(sph(-0.15, 0.4, 0, 0.58, 0.38, 0.5, '#4a3a58'), 0.08, 12), sph(0.42, 0.3, 0, 0.24, 0.2, 0.22, '#5a4868'));
      const r = rng(9); for (let i = 0; i < 7; i++) { const a = r() * 6.28; g.push(sph(-0.15 + Math.cos(a) * 0.35, 0.62, Math.sin(a) * 0.3, 0.08, 0.08, 0.08, '#5affb0', 8)); }
      eyes(g, 0.6, 0.36, 0.1, 0.04, '#5affb0'); return { b, g }; },
    gloom(f) { const b = [], g = [], k = f ? 1.08 : 0.94;
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; b.push(between(capG, new V3(-0.1, 0.8, 0), new V3(-0.6 + Math.cos(a) * 0.1, 0.55 + (f ? 0.1 : 0), Math.sin(a) * 0.35), 0.04, '#5a4a8a')); }
      g.push(sph(0.05, 0.9, 0, 0.42 * k, 0.36 * k, 0.4 * k, '#7a5aff', 16)); return { b, g }; },
    boss(f) { const b = [], g = [];
      legs(b, 4, -0.55, 0.32, 0.85, f, '#2a1a24', 0.07, 0.28);
      for (let i = 0; i < 4; i++) b.push(bumpy(sph(-0.6 - i * 0.28, 0.42 - i * 0.03, 0, 0.32 - i * 0.02, 0.3, 0.32, i % 2 ? '#4a2a40' : '#583350'), 0.05, 20 + i));
      b.push(bumpy(sph(0.05, 0.45, 0, 0.55, 0.4, 0.5, '#5a3050'), 0.07, 30), sph(0.6, 0.42, 0, 0.3, 0.26, 0.3, '#6a3a5a'));
      for (const s of [-1, 1]) { b.push(between(capG, new V3(0.7, 0.4, s * 0.15), new V3(1.05, 0.36, s * (f ? 0.35 : 0.2)), 0.06, '#2a1420')); b.push(between(capG, new V3(-0.1, 0.75, s * 0.2), new V3(-0.35, 1.15, s * 0.45), 0.05, '#3a1a30')); }
      eyes(g, 0.82, 0.52, 0.12, 0.05, '#ff2a4a'); eyes(g, 0.78, 0.58, 0.05, 0.035, '#ff2a4a');
      for (let i = 0; i < 4; i++) g.push(sph(-0.6 - i * 0.28, 0.66, 0, 0.06, 0.06, 0.06, '#c84aff', 8));
      return { b, g }; },
  };
  const ENEMY_SCALE = { mite: 1.5, bat: 1.4, spit: 1.35, puff: 1.2, golem: 1.4, tusk: 1.45, worm: 1.4, shroom: 1.35, gloom: 1.4, boss: 1.55 };

  // ---------- shared materials ----------
  const creatureMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.0, clearcoat: 0.7, clearcoatRoughness: 0.35 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const addMat = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op == null ? 1 : op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const gearMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.25 });

  function instanced(geo, mat, max, shadow) {
    const m = new THREE.InstancedMesh(geo, mat, max);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false;
    if (shadow) { m.castShadow = true; m.receiveShadow = true; }
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    scene.add(m); return m;
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new V3(), _s = new V3(), _e = new THREE.Euler(), _c = new THREE.Color();
  function put(im, x, y, z, ry, sx, sy, sz, col, rx, rz) {
    if (im.count >= im.instanceMatrix.count) return;
    _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy == null ? sx : sy, sz == null ? sx : sz);
    _m.compose(_p, _q, _s); im.setMatrixAt(im.count, _m);
    if (col) im.instanceColor.setXYZ(im.count, col.r, col.g, col.b); else im.instanceColor.setXYZ(im.count, 1, 1, 1);
    im.count++;
  }
  function done(im) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }

  // enemy meshes: body (2 walk frames) + glow parts per type
  const EN = {};
  for (const k in CREATURES) {
    const max = k === 'boss' ? 2 : k === 'mite' ? 260 : 120;
    const f0 = CREATURES[k](0), f1 = CREATURES[k](1);
    EN[k] = { b: [instanced(merge(f0.b), creatureMat, max, true), instanced(merge(f1.b), creatureMat, max, true)], g: [instanced(merge(f0.g), glowMat, max), instanced(merge(f1.g), glowMat, max)] };
  }

  // ---------- soldier ----------
  let soldier = null, soldierId = '';
  function buildSoldier(d) {
    const grp = new THREE.Group();
    const fab = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r || 0.85, metalness: 0 });
    const metal = new THREE.MeshStandardMaterial({ color: '#2a2d31', roughness: 0.38, metalness: 0.8 });
    const mk = (geo, mat, x, y, z, rx, ry, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = true; m.receiveShadow = true; return m; };
    const legL = new THREE.Group(), legR = new THREE.Group();
    for (const [lg, s] of [[legL, -1], [legR, 1]]) {
      lg.position.set(0, 13, s * 3.2);
      lg.add(mk(new THREE.CapsuleGeometry(2.4, 7, 4, 8), fab(d.pants), 0, -5.5, 0));
      lg.add(mk(new THREE.BoxGeometry(5.6, 3, 3.6), fab(d.boots, 0.6), 1, -11.5, 0));
      grp.add(lg);
    }
    const body = new THREE.Group(); body.position.y = 13; grp.add(body);
    body.add(mk(new THREE.CapsuleGeometry(4.6, 5, 4, 10), fab(d.shirt), 0, 6, 0, Math.PI / 2, 0, 0));
    body.add(mk(new THREE.BoxGeometry(8.4, 9, 11), fab(d.vest, 0.7), 0.4, 6.5, 0));
    for (const z of [-3.2, 0, 3.2]) body.add(mk(new THREE.BoxGeometry(2, 3.4, 2.6), fab(shiftCol(d.vest, 0.04), 0.75), 4.8, 4.5, z));
    body.add(mk(new THREE.BoxGeometry(5, 9, 9), fab(d.pack, 0.8), -5.6, 7.5, 0));
    if (d.tool === 'flame') for (const z of [-2.4, 2.4]) body.add(mk(new THREE.CylinderGeometry(2, 2, 10, 10), new THREE.MeshStandardMaterial({ color: '#8a2a1a', roughness: 0.4, metalness: 0.5 }), -8.4, 8, z));
    body.add(mk(new THREE.SphereGeometry(3.4, 14, 10), fab('#c89a7a', 0.6), 0.6, 14.5, 0));
    body.add(mk(new THREE.SphereGeometry(4.3, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), fab(d.helmet, 0.65), 0.2, 14.8, 0));
    if (d.nvg) body.add(mk(new THREE.BoxGeometry(2, 1.6, 3), new THREE.MeshStandardMaterial({ color: '#111', emissive: d.accent, emissiveIntensity: 0.6, roughness: 0.3 }), 4.2, 16.5, 0));
    // arms reach forward to the weapon
    const arm = (s, hx, hz) => { const a = new V3(0.5, 10, s * 5.4), h2 = new V3(hx, 8.5, hz); const g = new THREE.Group(); const dv = h2.clone().sub(a); const m = mk(new THREE.CapsuleGeometry(1.7, Math.max(0.1, dv.length() - 3.4), 4, 8), fab(d.shirt), 0, 0, 0); m.position.copy(a.clone().add(h2).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), dv.normalize()); g.add(m); g.add(mk(new THREE.SphereGeometry(1.7, 8, 6), fab(d.glove, 0.7), h2.x, h2.y, h2.z)); return g; };
    body.add(arm(1, 8, 2.2), arm(-1, 13, 1.2));
    const gun = new THREE.Group(); gun.position.set(6, 9, 2); body.add(gun);
    if (d.tool === 'flame') { gun.add(mk(new THREE.CylinderGeometry(1.4, 1.6, 18, 10), metal, 8, 0, 0, 0, 0, Math.PI / 2)); gun.add(mk(new THREE.BoxGeometry(5, 3, 3), fab('#4a4f3a', 0.6), 2, -1, 0)); }
    else if (d.tool === 'launcher') { gun.add(mk(new THREE.CylinderGeometry(2.2, 2.2, 15, 12), fab('#3a4030', 0.6), 6, 0.5, 0, 0, 0, Math.PI / 2)); gun.add(mk(new THREE.BoxGeometry(4, 4, 2.4), metal, 2, -2.5, 0)); }
    else { const L = d.tool === 'drone' ? 0.8 : 1;
      gun.add(mk(new THREE.BoxGeometry(14 * L, 2.6, 2), metal, 4, 0, 0)); gun.add(mk(new THREE.CylinderGeometry(0.6, 0.6, 9 * L, 8), metal, 14 * L, 0.3, 0, 0, 0, Math.PI / 2));
      gun.add(mk(new THREE.BoxGeometry(2, 5, 1.6), metal, 5, -3, 0, 0, 0, 0.2)); gun.add(mk(new THREE.BoxGeometry(6, 2.4, 1.8), fab('#3a3226', 0.7), -5, -0.6, 0));
      gun.add(mk(new THREE.BoxGeometry(4, 1.8, 1.8), metal, 3, 2.2, 0)); }
    const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2, 8), new THREE.MeshBasicMaterial({ color: '#fff4d8', toneMapped: false })); torch.rotation.z = Math.PI / 2; torch.position.set(10, -1.6, 0); gun.add(torch);
    grp.userData = { legL, legR, body };
    return grp;
  }

  // ---------- props ----------
  function crateGeo() { const l = [part(new THREE.BoxGeometry(24, 15, 17), '#4a5a3a')]; for (const x of [-11, 11]) l.push(part(new THREE.BoxGeometry(2, 15.4, 17.4), '#3a4830', M4(x, 0, 0))); l.push(part(new THREE.BoxGeometry(8, 0.4, 5), '#e8d8a0', M4(0, 7.7, 0))); return merge(l); }
  const G = {
    chest: instanced(crateGeo(), gearMat, 40, true),
    cell: instanced(merge([part(new THREE.CylinderGeometry(1.8, 1.8, 6, 10), '#c0ccd8'), part(new THREE.CylinderGeometry(1.2, 1.2, 1, 8), '#c0ccd8', M4(0, 3.5, 0))]), gearMat, 400, true),
    cellGlow: instanced(new THREE.CylinderGeometry(1.95, 1.95, 3.6, 10), glowMat, 400),
    chip: instanced(merge([part(new THREE.BoxGeometry(7, 1.2, 5), '#c8a040'), part(new THREE.BoxGeometry(2.6, 1.4, 2), '#3a2a08', M4(-1.4, 0.2, 0))]), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.9, roughness: 0.3 }), 80, true),
    medkit: instanced(merge([part(new THREE.BoxGeometry(9, 4, 7), '#e8e8e4'), part(new THREE.BoxGeometry(1.6, 4.2, 5), '#c81e1e'), part(new THREE.BoxGeometry(5, 4.2, 1.6), '#c81e1e')]), gearMat, 30, true),
    mine: instanced(merge([part(new THREE.CylinderGeometry(4.6, 5, 2.4, 14), '#3e4236'), part(new THREE.CylinderGeometry(1.6, 1.6, 1, 8), '#22251e', M4(0, 1.6, 0))]), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.45 }), 60, true),
    mineLed: instanced(new THREE.SphereGeometry(0.9, 8, 6), glowMat, 60),
    grenade: instanced(merge([part(new THREE.SphereGeometry(2.6, 12, 8), '#4a5a3a', M4(0, 0, 0, 0, 0, 0, 1, 1.15, 1)), part(new THREE.BoxGeometry(1.6, 1.6, 1.6), '#8a8a7a', M4(0, 3, 0))]), gearMat, 20, true),
    drone: instanced(droneGeo(1), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.4 }), 40, true),
    droneLed: instanced(new THREE.SphereGeometry(0.9, 8, 6), glowMat, 40),
    tracer: instanced(new THREE.BoxGeometry(1, 1, 1), addMat('#ffc070'), 200),
    acid: instanced(new THREE.SphereGeometry(3.2, 10, 8), glowMat, 160),
    fire: instanced(new THREE.SphereGeometry(1, 16, 12), addMat('#ff8a30', 0.85), 24),
    flash: instanced(new THREE.ConeGeometry(3, 14, 8), addMat('#ffd090'), 12),
    ring: instanced(new THREE.RingGeometry(0.92, 1, 48), addMat('#ffffff'), 48),
    rubble: instanced(bumpy(new THREE.IcosahedronGeometry(1, 1), 0.3, 11), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 }), 900, true),
    rock: instanced(bumpy(new THREE.IcosahedronGeometry(8, 1), 2, 4), new THREE.MeshStandardMaterial({ color: '#6a6662', roughness: 0.9 }), 20, true),
    mound: instanced(bumpy(new THREE.SphereGeometry(9, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 2, 6), new THREE.MeshStandardMaterial({ color: '#4a3e30', roughness: 1 }), 40, true),
    flame: instanced(new THREE.ConeGeometry(1, 1, 20, 1, true), addMat('#ff7a20', 0.55), 2),
  };
  G.flame.geometry.translate(0, -0.5, 0); G.flame.geometry.rotateZ(Math.PI / 2);
  G.ring.geometry.rotateX(-Math.PI / 2);
  G.tracer.geometry.translate(-0.5, 0, 0);
  G.flash.geometry.rotateZ(-Math.PI / 2); G.flash.geometry.translate(7, 0, 0);
  function droneGeo(s) {
    const l = [part(new THREE.BoxGeometry(6, 2.2, 4.4), '#3a4048')];
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { l.push(between(cylG, new V3(0, 0.5, 0), new V3(x * 5, 1, z * 5), 0.5, '#2a2e34')); l.push(part(new THREE.CylinderGeometry(3.2, 3.2, 0.3, 14), '#9aa4ae', M4(x * 5, 1.6, z * 5))); }
    return merge(l);
  }

  // ---------- world: floor, rock, eggs ----------
  const floorGeo = new THREE.PlaneGeometry(MW * T + 4 * T, MH * T + 4 * T); floorGeo.rotateX(-Math.PI / 2); floorGeo.translate(MW * T / 2, 0, MH * T / 2);
  const floorMat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  const floor = new THREE.Mesh(floorGeo, floorMat); floor.receiveShadow = true; scene.add(floor);
  // rock is built as merged chunk meshes with displacement in world space, so neighbouring tiles join seamlessly
  function hash3(x, y, z) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, y, z) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), sz = fz * fz * (3 - 2 * fz);
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(hash3(ix, iy, iz), hash3(ix + 1, iy, iz), sx), l(hash3(ix, iy + 1, iz), hash3(ix + 1, iy + 1, iz), sx), sy),
      l(l(hash3(ix, iy, iz + 1), hash3(ix + 1, iy, iz + 1), sx), l(hash3(ix, iy + 1, iz + 1), hash3(ix + 1, iy + 1, iz + 1), sx), sy), sz);
  }
  const fbm3 = (x, y, z) => vnoise(x / 16, y / 16, z / 16) * 0.55 + vnoise(x / 7, y / 7, z / 7) * 0.3 + vnoise(x / 3, y / 3, z / 3) * 0.15;
  const CH = 8, NCH = MW / CH, SUB = 4, VSUB = 4;
  const MAT_OF = { 1: 0, 2: 1, 4: 1, 3: 2, 5: 2, 6: 3 };
  let chunks = [], rockMats = null;
  function disp(x, y, z, amp) { // same offset for the same world point, whichever face it belongs to
    return [x + (fbm3(x, y, z) - 0.5) * 2 * amp, y >= WH - 0.01 ? y + (fbm3(x + 5, y + 91, z + 3) - 0.5) * 2 * amp * 0.9 : y, z + (fbm3(x + 71, y + 13, z + 37) - 0.5) * 2 * amp];
  }
  function buildChunk(tiles, cx, cy) {
    const B = [0, 1, 2, 3].map(() => ({ p: [], uv: [], c: [], i: [] }));
    const wallAt = (tx, ty) => tx < 0 || ty < 0 || tx >= MW || ty >= MH || (tiles[ty * MW + tx] !== EMPTY && tiles[ty * MW + tx] !== CHEST && tiles[ty * MW + tx] !== EMBER);
    const quad = (b, nu, nv, f, amp) => { // f(u,v) -> [x,y,z, u, v, ao]
      const base = b.p.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const q = f(i / nu, j / nv), d = disp(q[0], q[1], q[2], amp);
        b.p.push(d[0], d[1], d[2]); b.uv.push(q[3], q[4]); b.c.push(q[5], q[5], q[5]);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b2 = a + 1, c2 = a + nu + 1, d2 = c2 + 1; b.i.push(a, c2, b2, b2, c2, d2); }
    };
    for (let ty = cy * CH; ty < cy * CH + CH; ty++) for (let tx = cx * CH; tx < cx * CH + CH; tx++) {
      const t = tiles[ty * MW + tx]; if (!wallAt(tx, ty)) continue;
      const b = B[MAT_OF[t] == null ? 1 : MAT_OF[t]], amp = t === 6 ? 0.5 : 4.2, x0 = tx * T, z0 = ty * T, U = 1 / 64;
      quad(b, SUB, SUB, (u, v) => [x0 + u * T, WH, z0 + v * T, (x0 + u * T) * U, (z0 + v * T) * U, 1], amp);
      const ao = (v) => 0.35 + 0.65 * v;
      if (!wallAt(tx, ty + 1)) quad(b, SUB, VSUB, (u, v) => [x0 + u * T, WH * (1 - v), z0 + T, (x0 + u * T) * U, WH * (1 - v) * U, ao(1 - v)], amp); // south face
      if (!wallAt(tx, ty - 1)) quad(b, SUB, VSUB, (u, v) => [x0 + T - u * T, WH * (1 - v), z0, (x0 + T - u * T) * U, WH * (1 - v) * U, ao(1 - v)], amp);
      if (!wallAt(tx + 1, ty)) quad(b, SUB, VSUB, (u, v) => [x0 + T, WH * (1 - v), z0 + T - u * T, (z0 + T - u * T) * U, WH * (1 - v) * U, ao(1 - v)], amp);
      if (!wallAt(tx - 1, ty)) quad(b, SUB, VSUB, (u, v) => [x0, WH * (1 - v), z0 + u * T, (z0 + u * T) * U, WH * (1 - v) * U, ao(1 - v)], amp);
    }
    const geo = new THREE.BufferGeometry(), P = [], UV = [], Cc = [], I = [];
    let off = 0, start = 0;
    B.forEach((b, mi) => {
      for (const v of b.p) P.push(v); for (const v of b.uv) UV.push(v); for (const v of b.c) Cc.push(v);
      for (const v of b.i) I.push(v + off);
      if (b.i.length) geo.addGroup(start, b.i.length, mi);
      start += b.i.length; off += b.p.length / 3;
    });
    if (!I.length) return null;
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
    geo.setIndex(I); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, rockMats); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    return m;
  }
  function chunkSig(tiles, cx, cy) {
    let h = 7;
    for (let ty = cy * CH - 1; ty <= cy * CH + CH; ty++) for (let tx = cx * CH - 1; tx <= cx * CH + CH; tx++) {
      const t = tx < 0 || ty < 0 || tx >= MW || ty >= MH ? 9 : tiles[ty * MW + tx];
      h = (Math.imul(h, 31) + t + 1) | 0;
    }
    return h;
  }
  function updateChunks(tiles, x0, x1, y0, y1) {
    for (let cy = Math.max(0, Math.floor(y0 / CH)); cy <= Math.min(NCH - 1, Math.floor(y1 / CH)); cy++) for (let cx = Math.max(0, Math.floor(x0 / CH)); cx <= Math.min(NCH - 1, Math.floor(x1 / CH)); cx++) {
      const k = cy * NCH + cx, sig = chunkSig(tiles, cx, cy), ch = chunks[k];
      if (ch && ch.sig === sig && ch.tiles === tiles) continue;
      if (ch && ch.mesh) { scene.remove(ch.mesh); ch.mesh.geometry.dispose(); }
      const mesh = buildChunk(tiles, cx, cy); if (mesh) scene.add(mesh);
      chunks[k] = { sig, mesh, tiles };
    }
  }
  function clearChunks() { for (const ch of chunks) if (ch && ch.mesh) { scene.remove(ch.mesh); ch.mesh.geometry.dispose(); } chunks = []; }
  const topY = (x, z) => disp(x, WH, z, 4.2)[1];
  let world = null, worldKey = '';
  function buildWorld(P, di) {
    clearChunks();
    if (world) { scene.remove(world.gold); scene.remove(world.crys); scene.remove(world.eggs); scene.remove(world.eggGlow); }
    const mk = (seed, o) => { const t = pbr(256, seed, o); return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, normalScale: new THREE.Vector2(1, 1), vertexColors: true }); };
    const sd = di * 1000 + 17;
    const mats = {
      1: mk(sd + 1, { dark: shiftCol(P.dirt, -0.18), light: shiftCol(P.dirt, 0.06), cells: 6, oct: 6, ridge: 0.2, bump: 2.6, rough0: 0.95 }),
      2: mk(sd + 2, { dark: shiftCol(P.stone, -0.2), light: shiftCol(P.stone, 0.08), cells: 3, oct: 7, rough: 0.6, ridge: 0.15, ridgeCells: 12, bump: 3, alt: shiftCol(P.stone, -0.08), rough0: 0.85 }),
      3: mk(sd + 3, { dark: shiftCol(P.hard, -0.16), light: shiftCol(P.hard, 0.08), cells: 4, oct: 7, rough: 0.6, ridge: 0.2, ridgeCells: 14, bump: 3.5, rough0: 0.75, wet: 0.35 }),
      6: mk(sd + 6, { dark: shiftCol(P.bed, -0.12), light: shiftCol(P.bed, 0.06), cells: 8, oct: 4, rough: 0.6, bump: 1.6, grain: 0.18, rough0: 0.92 }),
    };
    rockMats = [mats[1], mats[2], mats[3], mats[6]];
    const ft = pbr(512, sd + 9, { dark: shiftCol(P.floor, -0.12), light: shiftCol(P.floor, 0.06), cells: 6, oct: 7, rough: 0.62, bump: 2.6, alt: shiftCol(P.dirt, -0.08), altCells: 2, contrast: 1.1, rough0: 0.95, wet: 0.5 });
    for (const t of ['map', 'normalMap', 'roughnessMap']) { ft[t].repeat.set(MW / 3, MH / 3); floorMat[t] = ft[t]; }
    floorMat.normalScale = new THREE.Vector2(0.9, 0.9); floorMat.needsUpdate = true;
    const goldG = merge([0, 1, 2, 3, 4].map((i) => part(bumpy(new THREE.IcosahedronGeometry(2.2 + (i % 3), 0), 0.6, i), '#e0b030', M4(6 + (i * 7) % 20, 1, 6 + (i * 11) % 20))));
    const gold = instanced(goldG, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.28 }), 200, true);
    const crysG = merge([0, 1, 2, 3].map((i) => part(new THREE.ConeGeometry(2.2, 11 + i * 2, 5), '#ffffff', M4(9 + (i % 2) * 12, 4, 9 + (i >> 1) * 12, (i - 1.5) * 0.25, i, (i % 2 - 0.5) * 0.4))));
    const crys = instanced(crysG, new THREE.MeshStandardMaterial({ color: P.accent, emissive: P.accent, emissiveIntensity: 0.6, metalness: 0.1, roughness: 0.15, transparent: true, opacity: 0.9 }), 200, true);
    const eggL = [], eggGl = [];
    for (const [x, z, r] of [[10, 12, 5], [21, 12, 5], [16, 21, 6], [12, 22, 4.4], [22, 21, 4.6]]) { eggL.push(part(bumpy(new THREE.SphereGeometry(1, 14, 10), 0.08, x), '#8a7a58', M4(x, r * 0.9, z, 0, 0, 0, r * 0.85, r, r * 0.85))); eggGl.push(part(new THREE.SphereGeometry(1, 10, 8), '#5aff40', M4(x, r * 0.9, z, 0, 0, 0, r * 0.45, r * 0.6, r * 0.45))); }
    eggL.push(part(bumpy(new THREE.CylinderGeometry(15, 17, 4, 14), 1.2, 3), '#3a2a1a', M4(16, 1.5, 16)));
    const eggMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, transmission: 0, clearcoat: 1, clearcoatRoughness: 0.2, transparent: true, opacity: 0.88 });
    const eggs = instanced(merge(eggL), eggMat, 40, true), eggGlow = instanced(merge(eggGl), glowMat, 40);
    world = { gold, crys, eggs, eggGlow };
  }

  // decals (ichor / scorch) as instanced flat quads
  function splatTex(kind) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = rng(kind === 'scorch' ? 5 : 9);
    if (kind === 'scorch') {
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.92)'); gr.addColorStop(0.5, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { const a = r() * 6.28; g.beginPath(); g.moveTo(64 + Math.cos(a) * 20, 64 + Math.sin(a) * 20); g.lineTo(64 + Math.cos(a) * (40 + r() * 22), 64 + Math.sin(a) * (40 + r() * 22)); g.stroke(); }
    } else {
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(64, 64, 30, 22, 0, 0, 7); g.fill();
      for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 24 + r() * 34, s = 3 + r() * 9; g.beginPath(); g.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, s, s * 0.8, 0, 0, 7); g.fill(); }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const decalGeo = new THREE.PlaneGeometry(1, 1); decalGeo.rotateX(-Math.PI / 2);
  const DEC = {
    ichor: instanced(decalGeo, new THREE.MeshStandardMaterial({ map: splatTex('ichor'), transparent: true, roughness: 0.25, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, opacity: 0.9 }), 130),
    scorch: instanced(decalGeo, new THREE.MeshBasicMaterial({ map: splatTex('scorch'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, color: '#ffffff', opacity: 0.85 }), 130),
  };

  // particles
  function dotTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
  const DOT = dotTex();
  function pointsLayer(max, size, blend, opacity) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: DOT, vertexColors: true, transparent: true, opacity: opacity || 1, depthWrite: false, blending: blend, toneMapped: blend !== THREE.AdditiveBlending, sizeAttenuation: true }));
    m.frustumCulled = false; m.userData.max = max; scene.add(m); return m;
  }
  const PT = { spark: pointsLayer(500, 7, THREE.AdditiveBlending), smoke: pointsLayer(200, 34, THREE.NormalBlending, 0.32), chip: pointsLayer(300, 3.2, THREE.NormalBlending) };
  const zapGeo = new THREE.BufferGeometry(); zapGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(1200 * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const zapLines = new THREE.LineSegments(zapGeo, new THREE.LineBasicMaterial({ color: '#bfe4ff', toneMapped: false, transparent: true, blending: THREE.AdditiveBlending })); zapLines.frustumCulled = false; scene.add(zapLines);

  // lift and supply pod
  const lift = new THREE.Group(); scene.add(lift);
  (function () {
    const hz = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 16; const g = c.getContext('2d'); g.fillStyle = '#c8a028'; g.fillRect(0, 0, 128, 16); g.fillStyle = '#141414'; for (let x = -16; x < 140; x += 16) { g.beginPath(); g.moveTo(x, 16); g.lineTo(x + 8, 16); g.lineTo(x + 16, 0); g.lineTo(x + 8, 0); g.closePath(); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); return t; })();
    const steel = new THREE.MeshStandardMaterial({ color: '#4a5058', metalness: 0.85, roughness: 0.42 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(56, 4, 44), [new THREE.MeshStandardMaterial({ map: hz, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: hz, roughness: 0.6 }), steel, steel, new THREE.MeshStandardMaterial({ map: hz, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: hz, roughness: 0.6 })]);
    plate.castShadow = plate.receiveShadow = true; plate.position.y = 2; lift.add(plate);
    for (const [x, z] of [[-26, -20], [26, -20], [-26, 20], [26, 20]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(3, 34, 3), steel); p.position.set(x, 19, z); p.castShadow = true; lift.add(p); }
    for (const z of [-20, 20]) { const b = new THREE.Mesh(new THREE.BoxGeometry(55, 2.4, 2.4), steel); b.position.set(0, 35, z); b.castShadow = true; lift.add(b); }
    for (const x of [-26, 26]) { const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 900, 6), new THREE.MeshStandardMaterial({ color: '#202226', metalness: 0.9, roughness: 0.5 })); cable.position.set(x, 485, 0); lift.add(cable); }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), new THREE.MeshBasicMaterial({ color: '#3cff8a', toneMapped: false })); beacon.position.set(0, 38, 0); lift.add(beacon); lift.userData.beacon = beacon;
    const ring = new THREE.Mesh(new THREE.RingGeometry(36, 39, 64, 1, 0, 0.01), addMat('#3cff8a')); ring.rotation.x = -Math.PI / 2; ring.position.y = 5; lift.add(ring); lift.userData.ring = ring;
  })();
  const pod = new THREE.Group(); scene.add(pod);
  (function () {
    const crate = new THREE.Mesh(crateGeo(), gearMat); crate.castShadow = crate.receiveShadow = true; crate.position.y = 7.5; pod.add(crate);
    const chute = new THREE.Mesh(new THREE.SphereGeometry(30, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), new THREE.MeshStandardMaterial({ color: '#5a6048', roughness: 0.9, side: THREE.DoubleSide })); chute.position.y = 50; chute.castShadow = true; pod.add(chute); pod.userData.chute = chute;
    const led = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 6), new THREE.MeshBasicMaterial({ color: '#3cff8a', toneMapped: false })); led.position.set(0, 16, 0); pod.add(led); pod.userData.led = led;
  })();

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight('#7a90a8', '#1a1612', 0.35); scene.add(hemi);
  const moon = new THREE.DirectionalLight('#9ab4d0', 0.25); moon.position.set(-200, 600, -300); scene.add(moon); scene.add(moon.target);
  const spot = new THREE.SpotLight('#fff1d8', 9000, 520, 0.52, 0.55, 1.35); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 4; spot.shadow.camera.far = 560; spot.shadow.bias = -0.0008; spot.shadow.normalBias = 0.6;
  scene.add(spot); scene.add(spot.target);
  const fill = new THREE.PointLight('#d8e4ff', 1400, 120, 1.4); scene.add(fill);
  const POOL = []; for (let i = 0; i < 6; i++) { const l = new THREE.PointLight('#ffa040', 0, 200, 1.5); scene.add(l); POOL.push(l); }

  // ---------- post processing ----------
  composer = new THREE.EffectComposer(renderer);
  composer.addPass(new THREE.RenderPass(scene, camera));
  bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), 0.45, 0.35, 0.9);
  composer.addPass(bloom);
  composer.addPass(new THREE.OutputPass());

  function resize(cssW, cssH, dpr) {
    const pr = Math.min(dpr, 1.6);
    if (cssW === W && cssH === H && pr === PR) return;
    W = cssW; H = cssH; PR = pr;
    renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    composer.setPixelRatio(pr); composer.setSize(W, H);
    bloom.resolution.set(W * pr / 2, H * pr / 2);
    camera.aspect = W / H; camera.updateProjectionMatrix();
  }

  const _v = new V3();
  function project(wx, wy, h) { _v.set(wx, h || 0, wy).project(camera); return [(_v.x * 0.5 + 0.5) * W, (-_v.y * 0.5 + 0.5) * H, _v.z < 1]; }

  // ---------- per frame ----------
  const TILT = 0.28;
  function frame(R, o) {
    const P = o.P, time = o.time, p = R.player;
    resize(o.cssW, o.cssH, o.dpr);
    const key = o.di + ':' + P.id;
    if (key !== worldKey) { worldKey = key; buildWorld(P, o.di); }
    const did = R.dwarf; if (!soldier || soldierId !== did) { if (soldier) scene.remove(soldier); soldier = buildSoldier(o.hero); soldierId = did; scene.add(soldier); }

    // camera: high above, tilted a little so rock faces show depth
    const vh = o.vh, dist = vh / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const cx = o.cx, cz = o.cy;
    camera.position.set(cx, Math.cos(TILT) * dist, cz + Math.sin(TILT) * dist);
    camera.lookAt(cx, 0, cz);

    // rock: only the tiles around the camera
    const tiles = R.tiles, hp = R.hp, isWall = (t) => t !== EMPTY && t !== CHEST;
    world.gold.count = world.crys.count = world.eggs.count = world.eggGlow.count = 0; G.chest.count = 0; G.rubble.count = 0;
    const span = vh * o.aspect / 2 / T + 3, spanY = vh / 2 / T + 3;
    const tx0 = Math.max(0, Math.floor(cx / T - span)), tx1 = Math.min(MW - 1, Math.ceil(cx / T + span));
    const ty0 = Math.max(0, Math.floor(cz / T - spanY - 1)), ty1 = Math.min(MH - 1, Math.ceil(cz / T + spanY + 2));
    const eggs = [];
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const i = ty * MW + tx, t = tiles[i];
      if (t === EMPTY) { // loose stones on the floor, the same every visit
        const n = (hash3(tx, ty, 3) * 4) | 0;
        for (let k = 0; k < n; k++) { const r1 = hash3(tx, ty, k * 7 + 1), r2 = hash3(tx, ty, k * 7 + 2), r3 = hash3(tx, ty, k * 7 + 3), sz = 1 + r3 * r3 * 3.5; put(G.rubble, tx * T + r1 * T, sz * 0.3, ty * T + r2 * T, r3 * 6, sz, sz * 0.6, sz * (0.8 + r1 * 0.4), _c.set(o.P.stone).multiplyScalar(0.7 + r2 * 0.5), r1, r2); }
        continue;
      }
      if (t === CHEST) { put(G.chest, tx * T + 16, 7.5, ty * T + 16, (tx * 7 + ty) % 3 * 0.3, 1); continue; }
      if (t === EMBER) { put(world.eggs, tx * T, 0, ty * T, 0, 1); put(world.eggGlow, tx * T, 0, ty * T, 0, 1, 1, 1, _c.setScalar(0.4 + 0.15 * Math.sin(time * 3 + tx))); eggs.push([tx * T + 16, ty * T + 16]); continue; }
      if (t === GOLD) put(world.gold, tx * T, topY(tx * T + 16, ty * T + 16) - 1, ty * T, 0, 1);
      if (t === CRYSTAL) put(world.crys, tx * T, topY(tx * T + 16, ty * T + 16) - 2, ty * T, 0, 1);
    }
    updateChunks(tiles, tx0 - 1, tx1 + 1, ty0 - 1, ty1 + 1);
    done(world.gold); done(world.crys); done(world.eggs); done(world.eggGlow); done(G.chest); done(G.rubble);

    // soldier
    const ud = soldier.userData, walk = p.moving ? Math.sin(p.walkT * 1.6) : 0;
    soldier.position.set(p.x, 0, p.y); soldier.rotation.y = -(p.look || 0); soldier.scale.setScalar(1.4);
    ud.legL.rotation.z = walk * 0.55; ud.legR.rotation.z = -walk * 0.55; ud.body.position.y = 13 + Math.abs(walk) * 0.8;
    soldier.visible = !(p.inv > 0 && ((time * 20) | 0) % 2 === 0);

    // enemies
    for (const k in EN) for (const m of [...EN[k].b, ...EN[k].g]) m.count = 0;
    G.mound.count = 0;
    if (R.enemies) for (const e of R.enemies) {
      if (e.under) { put(G.mound, e.x, 0, e.y, e.seed, 0.9 + Math.sin(time * 9 + e.seed) * 0.1, 0.6, 0.9); continue; }
      const E = EN[e.type]; if (!E) continue;
      const fly = e.type === 'bat' || e.type === 'gloom';
      const f = ((time * (fly ? 16 : 9) + e.seed) | 0) % 2;
      const s = e.r * ENEMY_SCALE[e.type] * (e.small ? 0.75 : 1) * (e.elite ? 1.15 : 1);
      const fl = Math.max(Math.min(0.85, e.pop * 8), (e.fuse >= 0 || e.tele > 0) && ((time * 14) | 0) % 2 ? 0.7 : 0);
      let col = null;
      if (fl > 0) col = _c.setScalar(1 + fl * 3); else if (e.elite) col = _c.setRGB(1.35, 0.55, 0.5);
      const y = fly ? 6 + Math.sin(time * 5 + e.seed) * 2 : 0;
      put(E.b[f], e.x, y, e.y, -(e.look || 0), s, s, s, col);
      put(E.g[f], e.x, y, e.y, -(e.look || 0), s, s, s, e.elite ? _c.setRGB(1.6, 0.6, 0.6) : null);
    }
    for (const k in EN) for (const m of [...EN[k].b, ...EN[k].g]) done(m);
    done(G.mound);

    // pickups, shots, drones
    for (const k of ['cell', 'cellGlow', 'chip', 'medkit', 'mine', 'mineLed', 'grenade', 'drone', 'droneLed', 'tracer', 'acid', 'fire', 'flash', 'ring', 'rock', 'flame']) G[k].count = 0;
    if (R.pickups) for (const k of R.pickups) {
      const bob = 3 + Math.sin(time * 4 + k.x) * 1.2, rot = time * 1.5 + k.x;
      if (k.kind === 'gem' || k.kind === 'big') { const s = k.kind === 'big' ? 1.5 : 1; put(G.cell, k.x, bob, k.y, rot, s, s, s, null, 0.3, 0); put(G.cellGlow, k.x, bob, k.y, rot, s, s, s, k.kind === 'big' ? _c.set('#d070ff') : _c.set('#40d8ff'), 0.3, 0); }
      else if (k.kind === 'gold') put(G.chip, k.x, bob, k.y, rot, 1);
      else put(G.medkit, k.x, bob, k.y, rot * 0.3, 1);
    }
    if (R.shots) for (const s of R.shots) {
      if (s.kind === 'spike') { put(G.mine, s.x, 1.2, s.y, s.seed, 1); if (((time * 3 + s.seed) | 0) % 2) put(G.mineLed, s.x, 3, s.y, 0, 1, 1, 1, _c.set('#ff2a1a')); }
      else if (s.kind === 'pick') { const a = s.px !== undefined && (s.x !== s.px || s.y !== s.py) ? Math.atan2(s.y - s.py, s.x - s.px) : (s.da || 0); s.da = a; s.px = s.x; s.py = s.y; put(G.drone, s.x, 18, s.y, -a, 1.3); put(G.droneLed, s.x + Math.cos(a) * 4, 18.5, s.y + Math.sin(a) * 4, 0, 1.2, 1.2, 1.2, _c.set('#3cff8a')); }
      else if (s.kind === 'rivet') put(G.tracer, s.x, 16, s.y, -s.ang, 30, 1.1, 1.1);
      else if (s.kind === 'dyna') { const k2 = s.t < s.dur ? s.t / s.dur : 1; put(G.grenade, s.x, 4 + Math.sin(k2 * Math.PI) * 40, s.y, time * 8, 1, 1, 1, null, time * 6, 0); }
      else if (s.kind === 'ring') { const a = Math.min(1, s.life / 0.35); put(G.ring, s.x, 3, s.y, 0, s.r, 1, s.r, _c.setRGB(0.6 * a, 0.85 * a, 1 * a)); }
    }
    if (R.foes) for (const f of R.foes) put(G.acid, f.x, 12, f.y, 0, 1, 1, 1, _c.set('#8af030'));
    if (R.weapons) for (const w of R.weapons) {
      if (w.id === 'wisp' && w.pos) for (const [x, y] of w.pos) { put(G.drone, x, 26 + Math.sin(time * 6 + x) * 1.5, y, time * 2 + x, 0.8); put(G.droneLed, x, 27, y, 0, 1, 1, 1, _c.set('#5bd1ff')); }
      if (w.id === 'flame' && w.on) { const lv = o.flameLv(w.lvl); put(G.flame, p.x + Math.cos(w.aim) * 12, 15, p.y + Math.sin(w.aim) * 12, -w.aim, lv.range, lv.range * Math.tan(lv.arc) * 0.8, lv.range * Math.tan(lv.arc) * 0.8, _c.setScalar(0.7 + Math.random() * 0.3)); }
    }
    if (R.rocks) for (const r of R.rocks) if (r.t < 0.45) put(G.rock, r.x, 8 + r.t / 0.45 * 260, r.y, time * 3, 1);
    if (R.booms) for (const q of R.booms) { const k = 1 - q.life / q.max, a = Math.min(1, (1 - k) * 1.5); put(G.fire, q.x, 10 + k * 14, q.y, 0, q.r * (0.35 + k * 0.6), q.r * (0.3 + k * 0.5), q.r * (0.35 + k * 0.6), _c.setRGB(a, a * 0.75, a * 0.5)); }
    if (R.muzz) for (const m of R.muzz) put(G.flash, m.x, 16, m.y, -m.a, 1, 1, 1, _c.setScalar(m.life / 0.06));
    if (R.rings) for (const q of R.rings) { const k = 1 - q.life / q.max, pc = parseCol(q.color), a = (1 - k) * pc.a; put(G.ring, q.x, 3, q.y, 0, Math.max(0.1, q.r * k), 1, Math.max(0.1, q.r * k), _c.copy(pc.c).multiplyScalar(a)); }
    for (const k in G) done(G[k]);

    // decals
    DEC.ichor.count = DEC.scorch.count = 0;
    if (R.decals) for (const d of R.decals) {
      if (d.kind === 'scorch') put(DEC.scorch, d.x, 0.15, d.y, d.rot, d.r * 2.8, 1, d.r * 2.8);
      else put(DEC.ichor, d.x, 0.2, d.y, d.rot, d.r * 2.4, 1, d.r * 2.4, parseCol(d.col).c);
    }
    done(DEC.ichor); done(DEC.scorch);

    // particles
    const L = { spark: [], smoke: [], chip: [] };
    if (R.parts) for (const q of R.parts) { const k = q.add ? 'spark' : q.size >= 6 ? 'smoke' : 'chip'; L[k].push(q); }
    for (const k in PT) {
      const pts = PT[k], pa = pts.geometry.attributes.position.array, ca = pts.geometry.attributes.color.array, list = L[k], n = Math.min(list.length, pts.userData.max);
      for (let i = 0; i < n; i++) {
        const q = list[i], al = Math.min(1, q.life / q.max * 1.5), pc = parseCol(q.color).c;
        pa[i * 3] = q.x; pa[i * 3 + 1] = k === 'smoke' ? 18 + (1 - q.life / q.max) * 20 : 10; pa[i * 3 + 2] = q.y;
        const m = k === 'spark' ? al * 1.6 : 1;
        ca[i * 3] = pc.r * m; ca[i * 3 + 1] = pc.g * m; ca[i * 3 + 2] = pc.b * m;
      }
      pts.geometry.setDrawRange(0, n); pts.geometry.attributes.position.needsUpdate = true; pts.geometry.attributes.color.needsUpdate = true;
    }
    // electric arcs
    { const za = zapGeo.attributes.position.array; let n = 0;
      if (R.zaps) for (const z of R.zaps) for (let q = 0; q < z.pts.length - 1; q++) {
        const [x0, y0] = z.pts[q], [x1, y1] = z.pts[q + 1], segs = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 10));
        let px = x0, py = y0;
        for (let j = 1; j <= segs && n < 1190; j++) { const jit = j < segs ? (Math.random() - 0.5) * 12 : 0; const nx = x0 + (x1 - x0) * j / segs + jit, ny = y0 + (y1 - y0) * j / segs + jit; za.set([px, 14, py, nx, 14, ny], n * 3); n += 2; px = nx; py = ny; }
      }
      zapGeo.setDrawRange(0, n); zapGeo.attributes.position.needsUpdate = true; }

    // lift and pod
    lift.visible = !!R.lift;
    if (R.lift) { const q = R.lift; lift.position.set(q.x, Math.max(0, q.arrive) * 260, q.y); lift.userData.beacon.material.color.set((time * 3 | 0) % 2 ? '#3cff8a' : '#0a3a1a');
      const rg = lift.userData.ring; rg.visible = q.board > 0; if (q.board > 0) { rg.geometry.dispose(); rg.geometry = new THREE.RingGeometry(36, 39, 64, 1, Math.PI / 2, -(q.board / 1.4) * Math.PI * 2); } }
    pod.visible = !!R.pod;
    if (R.pod) { const q = R.pod, hh = Math.max(0, q.fall) * 320; pod.position.set(q.x, hh, q.y); pod.userData.chute.visible = q.fall > 0; pod.userData.led.visible = q.fall <= 0 && (time * 4 | 0) % 2 === 0; }

    // lighting
    const dark = R.dark || 0, menu = o.mode === 'menu';
    hemi.intensity = menu ? 1.3 : 1.1 * (1 - dark * 0.6);
    moon.intensity = menu ? 1.1 : 0.9 * (1 - dark * 0.8);
    const la = p.look || 0;
    spot.position.set(p.x + Math.cos(la) * 14, 22, p.y + Math.sin(la) * 14);
    spot.target.position.set(p.x + Math.cos(la) * 220, 0, p.y + Math.sin(la) * 220);
    spot.intensity = 9000 * (1 - dark * 0.15); spot.distance = 520 - 140 * dark;
    fill.position.set(p.x - 10, 55, p.y + 14);
    const cand = [];
    if (R.lights) for (const q of R.lights) cand.push([q.x, q.y, 30, '#ff9a40', 9000 * (q.life / q.max), q.r * 2.2, 10]);
    if (R.booms) for (const q of R.booms) cand.push([q.x, q.y, 24, '#ff8030', 7000 * (q.life / q.max), q.r * 3, 9]);
    if (R.muzz) for (const m of R.muzz) cand.push([m.x, m.y, 18, '#ffb060', 3500, 160, 8]);
    if (R.weapons) for (const w of R.weapons) if (w.id === 'flame' && w.on) cand.push([p.x + Math.cos(w.aim) * 40, p.y + Math.sin(w.aim) * 40, 20, '#ff7a20', 7000, 240, 9]);
    if (R.lift) cand.push([R.lift.x, R.lift.y, 50 + Math.max(0, R.lift.arrive) * 260, '#3cff8a', 9000, 220, 5]);
    for (const [x, y] of eggs) cand.push([x, y, 14, '#60ff40', 1200 * (0.8 + 0.2 * Math.sin(time * 3 + x)), 120, 3 - Math.hypot(x - cx, y - cz) / 1000]);
    if (R.zaps && R.zaps.length) { const z = R.zaps[0].pts[R.zaps[0].pts.length - 1]; cand.push([z[0], z[1], 14, '#80c0ff', 5000, 200, 7]); }
    if (R.foes && R.foes.length) for (let i = 0; i < Math.min(2, R.foes.length); i++) cand.push([R.foes[i].x, R.foes[i].y, 12, '#9cf03a', 2500, 80, 2]);
    cand.sort((a, b) => b[6] - a[6]);
    for (let i = 0; i < POOL.length; i++) {
      const l = POOL[i], c2 = cand[i];
      if (!c2) { l.intensity = 0; continue; }
      l.position.set(c2[0], c2[2], c2[1]); l.color.set(c2[3]); l.intensity = c2[4]; l.distance = c2[5];
    }

    composer.render();
  }

  root.R3D = { ok: true, frame, project, resize, get size() { return [W, H]; } };
})(this);
