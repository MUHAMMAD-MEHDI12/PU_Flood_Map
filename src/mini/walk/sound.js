
// Campus sound: birds only, at the owner's request. The calls are generated here.
export function campusSound() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx(), out = ctx.createGain(), limiter = ctx.createDynamicsCompressor();
  out.gain.value = 0;
  out.connect(limiter);
  limiter.connect(ctx.destination);
  let on = false, dead = false;
  // Four calls: sparrow chirps, a bulbul phrase, a mynah trill and a far koel.
  let birds = 0;
  function sing(kind, near, pan) {
    birds++;
    const o = ctx.createOscillator(), h = ctx.createOscillator(), hg = ctx.createGain(), g = ctx.createGain(), p = ctx.createStereoPanner?.(), t0 = ctx.currentTime + 0.02;
    h.type = 'sine'; hg.gain.value = 0.16; o.connect(g); h.connect(hg); hg.connect(g); g.gain.value = 0;
    if (p) { p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out);
    const r = () => Math.random(), base = [3900, 2300, 3100, 1050][kind] * (0.92 + 0.16 * r()), loud = [0.02, 0.026, 0.016, 0.012][kind] * near;
    let t = t0;
    const note = (a, b, length, gap, level = 1) => {
      for (const [osc, m] of [[o, 1], [h, 2]]) { osc.frequency.setValueAtTime(a * m, t); osc.frequency.exponentialRampToValueAtTime(b * m, t + length); }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * level, t + length * 0.22); g.gain.linearRampToValueAtTime(loud * level * 0.7, t + length * 0.7); g.gain.linearRampToValueAtTime(0, t + length);
      t += length + gap;
    };
    if (kind === 0) for (let k = 0, n = 2 + Math.floor(r() * 5); k < n; k++) note(base * 1.16, base * (0.84 + 0.1 * r()), 0.055 + 0.02 * r(), 0.13 + 0.1 * r());
    if (kind === 1) for (const q of [[1, 1.22], [1.3, 1.06], [1.1, 1.42], [0.95, 1.1]].slice(0, 2 + Math.floor(r() * 3))) note(base * q[0], base * q[1], 0.12 + 0.05 * r(), 0.035);
    if (kind === 2) for (let k = 0, n = 7 + Math.floor(r() * 8); k < n; k++) note(base * (1 + 0.012 * k), base * (1.15 + 0.012 * k), 0.034, 0.02, Math.sin(((k + 1) / (n + 1)) * Math.PI));
    if (kind === 3) for (let k = 0; k < 3; k++) note(base * (1 + 0.05 * k), base * (1.42 + 0.06 * k), 0.34, 0.34);
    o.start(t0); h.start(t0); o.stop(t + 0.05); h.stop(t + 0.05);
  }
  let bird = 1;
  return {
    ctx, out, debug: () => ({ birds }),
    get on() { return on; },
    set(value) {
      if (dead) return;
      on = value;
      if (on) ctx.resume();
      out.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.08);
    },
    update({ dt, indoor }) {
      if (!on || ctx.state !== 'running') return;
      bird -= dt;
      if (bird <= 0) {
        bird = (indoor ? 5 : 0.7) + Math.random() * 3.2;
        sing(Math.floor(Math.random() * 4), (indoor ? 0.25 : 1) * (0.35 + 0.65 * Math.random()), Math.random() * 1.7 - 0.85);
      }
    },
    hush() {},
    dispose() { if (!dead) { dead = true; ctx.close(); } },
  };
}
