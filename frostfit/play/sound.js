/* Small sound effects made with WebAudio (no audio files). */
(function (root) {
  'use strict';
  let ctx = null, on = true;
  function ac() {
    if (!ctx) { try { ctx = new (root.AudioContext || root.webkitAudioContext)(); } catch (e) { ctx = null; } }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, start, dur, type, vol, slide) {
    const a = ac(); if (!a || !on) return;
    const t = a.currentTime + start;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  // A short, bright "ice" chime: sine plus a quiet triangle an octave up.
  function chime(freq, start, vol) { tone(freq, start, 0.35, 'sine', vol || 0.14); tone(freq * 2, start, 0.18, 'triangle', (vol || 0.14) * 0.35); }
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568];

  root.FrostSound = {
    set enabled(v) { on = v; },
    get enabled() { return on; },
    unlock: ac,
    pick() { tone(660, 0, 0.06, 'triangle', 0.08); },
    place() { tone(220, 0, 0.09, 'triangle', 0.16, 140); tone(880, 0, 0.04, 'sine', 0.05); },
    bad() { tone(180, 0, 0.12, 'sawtooth', 0.05, 120); },
    clear(lines, streak) {
      const base = Math.min(streak - 1, 4);
      for (let i = 0; i < 2 + lines; i++) chime(SCALE[Math.min(base + i, SCALE.length - 1)], i * 0.06, 0.12);
    },
    fish() { tone(500, 0, 0.18, 'sine', 0.12, 900); tone(750, 0.08, 0.16, 'sine', 0.08, 1300); },
    crack() { tone(1400, 0, 0.05, 'square', 0.03, 600); },
    coin() { chime(1318.5, 0, 0.08); chime(1760, 0.07, 0.08); },
    win() { [0, 2, 4, 5, 7].forEach((k, i) => chime(SCALE[k], i * 0.11, 0.13)); },
    lose() { tone(392, 0, 0.25, 'triangle', 0.12, 330); tone(330, 0.22, 0.4, 'triangle', 0.12, 247); },
    smash() { tone(140, 0, 0.18, 'square', 0.08, 60); tone(1200, 0, 0.08, 'triangle', 0.05, 500); },
    whoosh() { tone(300, 0, 0.2, 'sine', 0.06, 900); },
  };
})(this);
