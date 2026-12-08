/* Versioned local run snapshots. Rendering caches are rebuilt on restore. */
(function (root) {
  'use strict';
  function encode(run) {
    const data = Object.assign({}, run, {
      bossIndex: run.boss ? run.enemies.indexOf(run.boss) : -1,
      boss: null, flow: undefined, flowDirty: true, flowT: 0, flowTile: -1,
      shots: (run.shots || []).map((s) => s.kind === 'pick' ? Object.assign({}, s, {
        hit: undefined, hitIndices: Array.from(s.hit instanceof Set ? s.hit : []).map((e) => run.enemies.indexOf(e)).filter((i) => i >= 0),
      }) : s),
    });
    return JSON.stringify({ version: 1, run: data }, (key, value) => {
      if (value instanceof Uint8Array) return { snapshotType: 'u8', data: Array.from(value) };
      if (value instanceof Float32Array) return { snapshotType: 'f32', data: Array.from(value) };
      if (typeof value === 'number' && !Number.isFinite(value)) return { snapshotType: 'number', data: String(value) };
      return value;
    });
  }
  function decode(raw, cells, depths) {
    try {
      const value = JSON.parse(raw, (key, v) => {
        if (!v || typeof v !== 'object') return v;
        if (v.snapshotType === 'number') return Number(v.data);
        if (v.snapshotType === 'u8' && Array.isArray(v.data)) return Uint8Array.from(v.data);
        if (v.snapshotType === 'f32' && Array.isArray(v.data)) return Float32Array.from(v.data);
        return v;
      });
      const r = value && value.run;
      if (value.version !== 1 || !r || r.over || r.ended || !r.player || !(r.player.hp > 0) ||
          !Number.isFinite(r.t) || !Number.isFinite(r.player.x) || !Number.isFinite(r.player.y) ||
          !Number.isInteger(r.depth) || r.depth < 1 || r.depth > depths ||
          !(r.tiles instanceof Uint8Array) || r.tiles.length !== cells ||
          !(r.hp instanceof Float32Array) || r.hp.length !== cells ||
          !Array.isArray(r.enemies) || !Array.isArray(r.weapons)) return null;
      r.flow = new Float32Array(cells); r.flowDirty = true; r.flowT = 0; r.flowTile = -1;
      r.boss = r.bossIndex >= 0 ? r.enemies[r.bossIndex] || null : null;
      delete r.bossIndex;
      for (const s of r.shots || []) if (s.kind === 'pick') {
        s.hit = new Set((s.hitIndices || []).filter((i) => Number.isInteger(i) && i >= 0 && i < r.enemies.length).map((i) => r.enemies[i]));
        delete s.hitIndices;
      }
      return r;
    } catch (e) { return null; }
  }
  const api = { encode, decode };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RunSnapshot = api;
})(this);
