
// Campus sound: quiet footsteps, a bicycle, a breeze and birds. Everything is
// generated here, so it always matches what is moving on screen.
export function campusSound() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx(), out = ctx.createGain(), limiter = ctx.createDynamicsCompressor();
  out.gain.value = 0;
  out.connect(limiter);
  limiter.connect(ctx.destination);
  const rate = ctx.sampleRate;
  const make = (seconds, fn) => {
    const b = ctx.createBuffer(1, Math.ceil(seconds * rate), rate), d = b.getChannelData(0);
    fn(d);
    return b;
  };
  const noise = make(2, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  // Heel then sole: a low thud and a short scrape, duller on grass.
  const step = (soft) => make(0.24, (d) => {
    let low = 0, mid = 0;
    const heel = 62 + Math.random() * 22, gap = 0.055 + Math.random() * 0.02;
    for (let i = 0; i < d.length; i++) {
      const t = i / rate, n = Math.random() * 2 - 1, u = t - gap;
      low += (n - low) * 0.06; mid += (n - mid) * (soft ? 0.16 : 0.42);
      d[i] = Math.sin(6.283 * heel * t * (1 - t)) * Math.exp(-t * 48) * 0.75 + low * Math.exp(-t * 38) * 1.5
        + (mid - low) * (Math.exp(-t * (soft ? 42 : 90)) * 0.55 + (u > 0 ? Math.exp(-u * (soft ? 24 : 46)) * (soft ? 0.5 : 0.34) : 0));
    }
  });
  const steps = { hard: [0, 1, 2, 3, 4].map(() => step(false)), soft: [0, 1, 2, 3, 4].map(() => step(true)) };
  const click = make(0.03, (d) => { for (let i = 0; i < d.length; i++) { const t = i / rate; d[i] = (Math.sin(6.283 * 3100 * t) * 0.6 + Math.random() * 0.5) * Math.exp(-t * 330); } });
  const link = make(0.05, (d) => { for (let i = 0; i < d.length; i++) { const t = i / rate; d[i] = (Math.sin(6.283 * 1450 * t) * 0.35 + (Math.random() * 2 - 1) * 0.5) * Math.exp(-t * 130); } });
  const knock = make(0.12, (d) => { for (let i = 0; i < d.length; i++) { const t = i / rate; d[i] = (Math.sin(6.283 * 620 * t) + 0.5 * Math.sin(6.283 * 1370 * t)) * Math.exp(-t * 62); } });
  let on = false, dead = false;
  function play(buffer, gain, pan = 0, speed = 1, offset = 0, length) {
    if (ctx.state !== 'running' || gain < 0.003) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buffer; s.playbackRate.value = speed; g.gain.value = gain;
    s.connect(g);
    const p = ctx.createStereoPanner?.();
    if (p) { p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out);
    s.start(0, offset, length);
    return { g, p, s };
  }
  // Tyre hum and wind follow the speed of the bicycle.
  const hum = ctx.createBufferSource(), band = ctx.createBiquadFilter(), tyre = ctx.createGain();
  hum.buffer = noise; hum.loop = true; band.type = 'bandpass'; band.frequency.value = 300; band.Q.value = 0.7; tyre.gain.value = 0;
  hum.connect(band); band.connect(tyre); tyre.connect(out); hum.start();
  const wind = ctx.createBufferSource(), leafy = ctx.createBiquadFilter(), air = ctx.createGain();
  wind.buffer = noise; wind.loop = true; wind.playbackRate.value = 0.7; leafy.type = 'bandpass'; leafy.frequency.value = 900; leafy.Q.value = 0.4; air.gain.value = 0;
  wind.connect(leafy); leafy.connect(air); air.connect(out); wind.start();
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
  const side = (x, z, u, v, yaw) => {
    const dx = u - x, dz = v - z, d = Math.hypot(dx, dz) || 1;
    return [d, (0.85 * (dx * Math.cos(yaw) - dz * Math.sin(yaw))) / d];
  };
  let stride = 0, ticks = 0, chain = 0, bird = 1, breeze = 0, lastBall = 0;
  const walkers = new Map();
  return {
    ctx, out, debug: () => ({ birds }),
    get on() { return on; },
    set(value) {
      if (dead) return;
      on = value;
      if (on) ctx.resume();
      out.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.08);
    },
    // crowd: people drawn this frame, as { key, id, u, v, stride }.
    update({ x, z, yaw, dt, speed, ride, pedalling, soft, indoor, crowd, ball }) {
      if (!on || ctx.state !== 'running') return;
      const bike = ride === 'cycle', pick = soft ? steps.soft : steps.hard;
      if (!ride && speed > 0.25) {
        stride += speed * dt;
        const length = speed > 3 ? 1.15 : 0.66;
        if (stride > length) { stride %= length; play(pick[Math.floor(Math.random() * 5)], speed > 3 ? 0.2 : 0.13, Math.random() * 0.2 - 0.1, 0.92 + Math.random() * 0.16); }
      }
      tyre.gain.setTargetAtTime(ride ? Math.min(0.12, speed * 0.01) : 0, ctx.currentTime, 0.12);
      band.frequency.setTargetAtTime(220 + speed * 58, ctx.currentTime, 0.15);
      if (bike && speed > 0.5) {
        if (pedalling) { chain += speed * dt; if (chain > 0.42) { chain %= 0.42; play(link, 0.045 + Math.random() * 0.02, 0, 0.9 + Math.random() * 0.2); } }
        else { ticks += speed * dt; if (ticks > 0.11) { ticks %= 0.11; play(click, 0.06, 0, 0.98 + Math.random() * 0.05); } }
      }
      // Footsteps of the closest passers-by.
      const close = crowd.map((p) => ({ ...p, d: Math.hypot(p.u - x, p.v - z) })).filter((p) => p.d < 20).sort((a, b) => a.d - b.d);
      for (const p of close.slice(0, 5)) {
        if (p.stride === undefined) continue;
        const beat = Math.floor(p.stride / Math.PI), old = walkers.get(p.key);
        walkers.set(p.key, beat);
        if (old !== undefined && old !== beat) { const [d, pan] = side(x, z, p.u, p.v, yaw); play(pick[(beat + p.id) % 5], 0.06 * Math.min(1, 2.4 / d), pan, 0.9 + ((p.id * 3) % 7) * 0.03); }
      }
      if (walkers.size > 220) walkers.clear();
      if (ball && ball.k !== lastBall) { lastBall = ball.k; if (ball.d < 120) play(knock, Math.min(0.2, 6 / ball.d), side(x, z, ball.u, ball.v, yaw)[1]); }
      // Leaves stirring, quieter indoors.
      breeze += dt;
      air.gain.setTargetAtTime((indoor ? 0.002 : 0.011) * (1 + 0.6 * Math.sin(breeze * 0.37) * Math.sin(breeze * 0.11)), ctx.currentTime, 0.5);
      bird -= dt;
      if (bird <= 0) {
        bird = (indoor ? 5 : 0.7) + Math.random() * 3.2;
        sing(Math.floor(Math.random() * 4), (indoor ? 0.25 : 1) * (0.35 + 0.65 * Math.random()), Math.random() * 1.7 - 0.85);
      }
    },
    hush() { tyre.gain.value = 0; },
    dispose() { if (!dead) { dead = true; ctx.close(); } },
  };
}
