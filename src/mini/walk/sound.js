import { asset } from '../asset';
import lines from './speech.json';
import { look } from './person';

// Campus sound: footsteps, a bicycle, birds and short Urdu exchanges. The
// voices are synthetic (Piper, ur_PK "fasih", MIT licence) saying invented
// lines. Steps, tyres, chain and birds are generated here, so they always
// match what is moving on screen.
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
  let speech = null, on = false, dead = false;
  fetch(asset('data/mini/urdu.mp3')).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((b) => (speech = b)).catch(() => {});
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
  const side = (x, z, u, v, yaw) => {
    const dx = u - x, dz = v - z, d = Math.hypot(dx, dz) || 1;
    return [d, (0.85 * (dx * Math.cos(yaw) - dz * Math.sin(yaw))) / d];
  };
  let stride = 0, ticks = 0, chain = 0, bird = 2, pause = 1.5, talks = [], recent = [], lastBall = 0;
  const walkers = new Map();
  const voices = { man: ['m1', 'm2', 'm3'], woman: ['w1', 'w2'], elder: ['s1'] };
  // Pairs of lines that follow on from each other.
  const replies = new Map(lines.map(([v], i) => [i, i + 1 < lines.length && i % 2 === 0 && v[0] === lines[i + 1][0][0] && v !== 's1' ? i + 1 : -1]));
  function say(person, i, x, z, yaw, answer) {
    const [, at, len] = lines[i], [d, pan] = side(x, z, person.u, person.v, yaw);
    const node = play(speech, 0.001 + loud(d), pan, 0.97 + ((person.id * 7) % 5) * 0.015, at, len);
    if (node) talks.push({ ...node, key: person.key, left: len + 0.35, next: answer, near: person });
  }
  const loud = (d) => 1.5 * Math.min(1, (4.6 / Math.max(3, d)) ** 1.15);
  return {
    ctx, out, debug: () => ({ speech: !!speech, talks: talks.length, said: recent }),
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
        if (stride > length) { stride %= length; play(pick[Math.floor(Math.random() * 5)], speed > 3 ? 0.7 : 0.5, Math.random() * 0.2 - 0.1, 0.92 + Math.random() * 0.16); }
      }
      tyre.gain.setTargetAtTime(ride ? Math.min(0.4, speed * 0.034) : 0, ctx.currentTime, 0.12);
      band.frequency.setTargetAtTime(220 + speed * 58, ctx.currentTime, 0.15);
      if (bike && speed > 0.5) {
        if (pedalling) { chain += speed * dt; if (chain > 0.42) { chain %= 0.42; play(link, 0.13 + Math.random() * 0.05, 0, 0.9 + Math.random() * 0.2); } }
        else { ticks += speed * dt; if (ticks > 0.11) { ticks %= 0.11; play(click, 0.2, 0, 0.98 + Math.random() * 0.05); } }
      }
      // Footsteps of the closest passers-by.
      const close = crowd.map((p) => ({ ...p, d: Math.hypot(p.u - x, p.v - z) })).filter((p) => p.d < 20).sort((a, b) => a.d - b.d);
      for (const p of close.slice(0, 5)) {
        if (p.stride === undefined) continue;
        const beat = Math.floor(p.stride / Math.PI), old = walkers.get(p.key);
        walkers.set(p.key, beat);
        if (old !== undefined && old !== beat) { const [d, pan] = side(x, z, p.u, p.v, yaw); play(pick[(beat + p.id) % 5], 0.3 * Math.min(1, 2.4 / d), pan, 0.9 + ((p.id * 3) % 7) * 0.03); }
      }
      if (walkers.size > 220) walkers.clear();
      // Conversations stay attached to the person who is speaking.
      for (const t of talks) {
        t.left -= dt;
        const p = close.find((q) => q.key === t.key) || t.near, [d, pan] = side(x, z, p.u, p.v, yaw);
        t.near = p;
        t.g.gain.setTargetAtTime(loud(d), ctx.currentTime, 0.1);
        t.p?.pan.setTargetAtTime(pan, ctx.currentTime, 0.1);
        if (t.left <= 0 && t.next) { const [who, i] = t.next; t.next = null; say(close.find((q) => q.key === who.key) || who, i, x, z, yaw); }
      }
      talks = talks.filter((t) => t.left > 0);
      pause -= dt;
      if (speech && pause <= 0 && talks.length < (indoor ? 1 : 2)) {
        pause = 0.5;
        const free = close.filter((p) => p.d < 18 && p.id > 0 && !talks.some((t) => t.key === p.key));
        if (free.length) {
          const a = free[Math.floor(Math.random() * Math.min(5, free.length))], la = look(a.id), kind = (l) => (l.woman ? 'woman' : l.age >= 42 ? 'elder' : 'man');
          const b = free.filter((p) => p.key !== a.key && Math.hypot(p.u - a.u, p.v - a.v) < 7 && kind(look(p.id)) === kind(la))[0];
          const fits = lines.map((l, i) => i).filter((i) => voices[kind(la)].includes(lines[i][0]) && !recent.includes(i) && (!b || replies.get(i) >= 0 || kind(la) === 'elder'));
          const i = fits[Math.floor(Math.random() * fits.length)];
          if (i !== undefined) {
            const r = replies.get(i);
            say(a, i, x, z, yaw, b && r >= 0 ? [b, r] : null);
            recent = [...recent, i].slice(-7);
            pause = (indoor ? 9 : 2.2) + Math.random() * 4;
          }
        }
      }
      if (ball && ball.k !== lastBall) { lastBall = ball.k; if (ball.d < 120) play(knock, Math.min(0.5, 14 / ball.d), side(x, z, ball.u, ball.v, yaw)[1]); }
      // Sparrows and bulbuls in the trees.
      bird -= dt;
      if (bird <= 0 && !indoor) {
        bird = 1.4 + Math.random() * 5;
        const o = ctx.createOscillator(), g = ctx.createGain(), base = 2500 + Math.random() * 1900, n = 2 + Math.floor(Math.random() * 4), t0 = ctx.currentTime;
        g.gain.value = 0; o.connect(g); g.connect(out);
        for (let k = 0; k < n; k++) { const t = t0 + k * 0.13; o.frequency.setValueAtTime(base * (1 + 0.1 * Math.random()), t); o.frequency.exponentialRampToValueAtTime(base * (1.25 - 0.35 * Math.random()), t + 0.08); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.016 + 0.016 * Math.random(), t + 0.015); g.gain.linearRampToValueAtTime(0, t + 0.09); }
        o.start(t0); o.stop(t0 + n * 0.13 + 0.1);
      }
    },
    hush() { tyre.gain.value = 0; for (const t of talks) try { t.s.stop(); } catch { /* ended */ } talks = []; },
    dispose() { if (!dead) { dead = true; ctx.close(); } },
  };
}
