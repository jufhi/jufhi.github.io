/* Grimdelve: tiny synthesized sound effects (WebAudio, no files). */
(function (root) {
  'use strict';
  let ctx = null, master = null, enabled = true, noiseBuf = null;
  const last = {};

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  function tone(freq, dur, type, vol, slide) {
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, q) {
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 800; f.Q.value = q || 1;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur);
  }

  const SFX = {
    dig: () => { noise(0.08, 0.25, 500 + Math.random() * 300, 2); tone(140 + Math.random() * 40, 0.06, 'triangle', 0.12); },
    crumble: () => { noise(0.22, 0.35, 300, 0.8); },
    hit: () => { tone(320 + Math.random() * 80, 0.05, 'square', 0.05, 0.6); },
    kill: () => { noise(0.07, 0.12, 1400, 3); },
    gem: () => { tone(900 + Math.random() * 200, 0.07, 'sine', 0.08, 1.4); },
    gold: () => { tone(1300, 0.05, 'square', 0.04); tone(1750, 0.08, 'square', 0.03); },
    hurt: () => { tone(180, 0.18, 'sawtooth', 0.14, 0.5); },
    boom: () => { noise(0.5, 0.6, 160, 0.6); tone(70, 0.4, 'sine', 0.35, 0.4); },
    shoot: () => { tone(700, 0.04, 'square', 0.025, 0.5); },
    throw: () => { noise(0.1, 0.08, 2000, 4); },
    stomp: () => { tone(90, 0.25, 'sine', 0.3, 0.5); noise(0.15, 0.2, 200, 1); },
    level: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.12), i * 70)); },
    chest: () => { [392, 523, 659, 784, 988].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'square', 0.05), i * 60)); },
    roar: () => { tone(110, 0.9, 'sawtooth', 0.2, 0.45); noise(0.8, 0.3, 240, 0.7); },
    win: () => { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.12), i * 110)); },
    lose: () => { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.12), i * 180)); },
    click: () => { tone(600, 0.04, 'triangle', 0.08); },
  };

  function play(name, minGap) {
    if (!enabled) return;
    const now = performance.now();
    if (minGap && last[name] && now - last[name] < minGap) return;
    last[name] = now;
    if (!ensure()) return;
    try { SFX[name] && SFX[name](); } catch (e) { /* ignore */ }
  }

  root.GD_AUDIO = {
    play,
    unlock: () => { if (enabled) ensure(); },
    set enabled(v) { enabled = v; },
    get enabled() { return enabled; },
  };
})(this);
