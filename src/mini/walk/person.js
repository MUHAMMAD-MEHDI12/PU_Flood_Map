// Campus people with adult proportions. A stable id picks gender, age, build,
// clothing and hair, so the same passer-by looks the same on every frame.
// All are invented figures. Students are 18 to 35, teachers and staff 40 to 60.
const skins = ['#c68a5f', '#a96f49', '#d9a27a', '#8f5a3a', '#b97c55', '#e0b08a'];
const cloth = ['#34506f', '#8e3b36', '#d9d4c6', '#2f6a5b', '#6a5a86', '#b9905a', '#7b8f9c', '#a6606c', '#39424d', '#c7b8a0', '#4f6b3f', '#e9e6dd'];
const kameez = ['#e7e2d4', '#8c9aa5', '#5b6670', '#c9bfa6', '#3f4a57', '#a79f8b', '#6d7f78'];
const lawn = ['#b5566b', '#3d7f86', '#d79a4b', '#74558c', '#4c7d55', '#c97f78', '#e3cfae', '#35577f'];
const hash = (n) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
const cache = new Map();
export function look(i, mode) {
  const elder = mode === 'staff' || mode === 'lecture' || mode === 'umpire';
  const key = i * 4 + (elder ? 1 : mode === 'guard' ? 2 : 0);
  let s = cache.get(key);
  if (s) return s;
  const sport = mode === 'sport';
  const age = elder || mode === 'guard' ? 40 + hash(i + 3) * 19 : hash(i + 5) < 0.66 ? 18 + hash(i) * 6 : hash(i + 9) < 0.5 ? 27 + hash(i) * 8 : 40 + hash(i) * 20;
  const woman = mode !== 'guard' && mode !== 'umpire' && !sport && i > 0 && hash(i * 3 + 1) < 0.42;
  const senior = age >= 40;
  const pick = (a, n) => a[Math.floor(hash(i * 7 + n) * a.length)];
  const grey = age > 52 ? '#a5a19a' : age > 44 ? '#5d5752' : hash(i) < 0.5 ? '#1f1917' : '#2b201b';
  s = {
    age, woman, senior,
    skin: pick(skins, 1),
    hair: grey,
    // dress: shirt and trousers, kameez, lawn suit, abaya or formal coat
    dress: woman ? (hash(i + 21) < 0.24 ? 'abaya' : 'suit') : senior ? (hash(i + 2) < 0.45 ? 'coat' : 'kameez') : hash(i + 2) < 0.28 ? 'kameez' : 'shirt',
    top: woman ? pick(lawn, 2) : pick(cloth, 2),
    trousers: pick(['#2b3443', '#22262d', '#57503f', '#3c4b60', '#6b6455'], 4),
    scarf: woman ? (hash(i + 13) < 0.62 ? 'hijab' : 'dupatta') : '',
    scarfTone: pick(['#efe7dc', '#2d2f3a', '#8d5b6a', '#4a6d78', '#c8a88a'], 5),
    beard: !woman && hash(i + 31) < (senior ? 0.55 : 0.38),
    moustache: !woman && senior && hash(i + 33) < 0.6,
    glasses: hash(i + 41) < (senior ? 0.55 : 0.2),
    wide: (senior ? 1.1 : 0.96) + hash(i + 51) * 0.1,
    tall: (woman ? 0.925 : 0.985) + hash(i + 61) * 0.06,
    bag: !senior && hash(i + 71) < 0.7,
    shoe: woman ? '#5b4238' : hash(i) < 0.5 ? '#e4e0d6' : '#2b2622',
  };
  if (s.dress === 'kameez') s.top = pick(kameez, 2);
  if (s.dress === 'abaya') s.top = pick(['#23242b', '#2e3440', '#3c3038'], 2);
  cache.set(key, s);
  return s;
}
const SEATED = new Set(['read', 'eat', 'type', 'sit', 'lawn', 'wuzu', 'unlace']);
// Prayer postures: height of the hips, forward bend, knees, ankles and hands.
const PRAYER = {
  qiyam: [0.89, 0], ruku: [0.87, 1.45], sajda: [0.45, 2.02, [0.1, 0.075, -0.17], [0.09, 0.07, 0.25]], jalsa: [0.25, 0.12, [0.13, 0.1, -0.36], [0.1, 0.08, 0.06]],
};
// The nearest identity at or after i that is a man.
export function man(i) {
  while (look(i).woman) i++;
  return i;
}
const BARE = new Set(['staff', 'lecture', 'stand', 'bat', 'bowl', 'field', 'keeper', 'hockey', 'run', 'umpire', 'cheer', 'sit', 'lawn', 'selfie', 'shelve', 'wuzu', 'unlace', 'qiyam', 'ruku', 'sajda', 'jalsa']);
// Faces local -Z. Hips, knees, ankles, shoulders and hands stay joined.
export function person(p, i, phase, pace, mode, rain, scooter, umbrella, kit) {
  const { box, ball, limb, orb, torso, skirt, dome, link, rod, shade } = p;
  const hero = i === 0,
    guard = mode === 'guard',
    sport = !!kit,
    who = hero ? { ...look(0), skin: '#c78254', hair: '#1f1917', dress: 'shirt', top: '#1f5a8c', trousers: '#263244', beard: false, glasses: false, wide: 1, tall: 1, bag: true, woman: false, senior: false, scarf: '', shoe: '#e9e5dc' } : look(i, sport ? 'sport' : mode);
  const pray = PRAYER[mode], M0 = p.base.matrix.clone(), M1 = M0.clone(), shoe = p.bare ? who.skin : who.shoe;
  const seated = SEATED.has(mode), ride = mode === 'ride', joy = mode === 'dance',
    cover = rain && !joy && !seated && !ride && !sport;
  const dress = sport || guard ? 'shirt' : who.dress;
  const top = kit?.top || (guard ? '#3c5a46' : who.top),
    legs = kit?.legs || (guard ? '#2c4034' : dress === 'kameez' || dress === 'suit' ? (who.woman ? who.scarfTone : top) : dress === 'abaya' ? top : who.trousers),
    skin = who.skin;
  if (!seated && !ride) {
    p.base.scale.multiplyScalar(who.tall);
    p.base.updateMatrix();
  }
  const walking = mode === 'walk' || mode === 'run';
  const c = Math.sin(phase),
    crouch = mode === 'keeper' ? 0.36 : mode === 'bat' ? 0.1 : mode === 'hockey' ? 0.17 : mode === 'field' ? 0.12 : 0;
  const lift = ride ? 0.2 : mode === 'lawn' ? -0.74 : seated ? -0.36 : joy ? 0.1 * Math.abs(c) : walking ? 0.03 * pace * Math.cos(phase) ** 2 - (mode === 'run' ? 0.03 : 0) : -crouch;
  const h = pray ? pray[0] : 0.89 + lift, w = who.wide, lean = mode === 'run' ? 0.1 : crouch * 0.75;
  const sh = h + 0.5, chest = -lean * 0.55;
  shade('#162232', 0, 0.115, 0, ride ? 0.64 : 0.72, ride ? 1.52 : 0.56, 1, -Math.PI / 2);
  if (ride) scooter(p);
  const bend = pray ? pray[1] : mode === 'unlace' ? 0.75 : mode === 'wuzu' ? 0.3 : 0;
  if (!seated && !ride) M0.copy(p.base.matrix);
  if (bend) {
    const c1 = Math.cos(bend), s1 = Math.sin(bend);
    M1.copy(M0).multiply(M0.clone().set(1, 0, 0, 0, 0, c1, s1, h - h * c1, 0, -s1, c1, h * s1, 0, 0, 0, 1));
  } else M1.copy(M0);
  const L = 0.415;
  for (const s of [-1, 1]) {
    const swing = s * Math.cos(phase),
      k = (walking && swing < 0 ? (2 / Math.PI) * Math.asin(c) : c) * s * (walking || joy ? pace : 0),
      spread = crouch ? 0.17 : 0.095;
    const hip = [s * 0.088 * w, h, 0],
      ankle = [s * spread, 0.1 + (ride ? 0.24 : 0) + Math.max(0, swing) * (mode === 'run' ? 0.3 : 0.12) * (walking ? pace : 0), -0.33 * k * (mode === 'run' ? 1.25 : 1)],
      knee = [s * (spread + 0.012), 0, 0];
    p.base.matrix.copy(M0);
    if (pray?.[2]) {
      knee.splice(0, 3, s * pray[2][0], pray[2][1], pray[2][2]);
      ankle.splice(0, 3, s * pray[3][0], pray[3][1], pray[3][2]);
    } else if (mode === 'lawn') {
      // Cross-legged on the grass.
      knee.splice(0, 3, s * 0.34, 0.17, -0.27);
      ankle.splice(0, 3, -s * 0.1, 0.1, -0.36 - s * 0.05);
    } else if (seated) {
      knee.splice(1, 2, 0.5, -0.4);
      ankle.splice(1, 2, 0.1, -0.41);
    } else if (ride) {
      knee.splice(1, 2, 0.72, s * 0.085 - 0.06);
      ankle.splice(0, 3, s * 0.054, 0.35, s * 0.19);
    } else {
      const dz = ankle[2], dy = h - ankle[1], span = Math.hypot(dz, dy),
        bend = Math.sqrt(Math.max(0, L * L - (span * span) / 4));
      knee[1] = (h + ankle[1]) / 2 - (bend * dz) / span;
      knee[2] = dz / 2 - (bend * dy) / span;
    }
    const bareLeg = kit?.shorts, loose = dress === 'kameez' || dress === 'suit';
    link(legs, hip, knee, (loose ? 0.2 : 0.165) * w);
    link(bareLeg ? skin : legs, knee, ankle, loose ? 0.155 : 0.115);
    if (bareLeg) link(kit.socks || '#f3f1ea', [(knee[0] + ankle[0]) / 2, (knee[1] + ankle[1]) / 2, (knee[2] + ankle[2]) / 2], ankle, 0.124);
    if (kit?.pads) box('#f4f2ea', ankle[0], (ankle[1] + knee[1]) / 2 + 0.06, (ankle[2] + knee[2]) / 2 - 0.075, 0.17, 0.56, 0.06, Math.atan2(knee[2] - ankle[2], knee[1] - ankle[1]));
    limb(shoe, ankle[0], ankle[1] - 0.05, ankle[2] - 0.055, 0.098, 0.27, 0.088, Math.PI / 2);
    p.base.matrix.copy(M1);
    // Arms: a natural swing unless the activity places the hands.
    const shoulder = [s * 0.185 * w, sh - 0.035, chest],
      elbow = [s * 0.25 * w, sh - 0.3, chest + 0.1 * k + 0.02],
      hand = [s * 0.245 * w, sh - 0.545, chest + 0.25 * k - 0.05];
    if (mode === 'run') {
      elbow.splice(1, 2, sh - 0.27, chest + 0.2 * k + 0.1);
      hand.splice(0, 3, s * 0.17, sh - 0.25 - 0.12 * k, chest + 0.24 * k - 0.17);
    }
    if (ride) { elbow.splice(1, 2, sh - 0.25, -0.16); hand.splice(0, 3, s * 0.235, 1.31, -0.39); }
    if (seated) {
      elbow.splice(1, 2, sh - 0.27, -0.17);
      if (mode === 'lawn') hand.splice(0, 3, s * 0.15, h + 0.13 + 0.02 * s * c, -0.37);
      else if (mode === 'sit') hand.splice(0, 3, s * 0.12, h + 0.1, -0.36);
      else hand.splice(0, 3, s * 0.147, 0.845 + 0.016 * s * c, -0.49);
      if (mode === 'eat' && s === 1) {
        const bite = (1 + c) * 0.5;
        hand[1] += 0.28 * bite; hand[2] += 0.25 * bite; hand[0] *= 1 - 0.72 * bite; elbow[1] += 0.1 * bite;
        ball('#d99a45', hand[0], hand[1] + 0.05, hand[2] - 0.015, 0.08, 0.06, 0.08);
      }
    }
    if (mode === 'read' && s === 1) {
      hand.splice(0, 3, 0.105 + 0.054 * c, 0.872, -0.53 + 0.02 * Math.cos(phase * 3));
      rod('#214466', hand[0], hand[1] + 0.04, hand[2], 0.012, 0.16, 0.012, 0.39);
    }
    if (mode === 'lecture' && s === 1) {
      elbow.splice(0, 3, 0.33, 1.2, -0.17); hand.splice(0, 3, 0.45 + 0.07 * c, 1.4 + 0.18 * c, -0.36);
    }
    if (mode === 'qiyam') { elbow.splice(0, 3, s * 0.26, sh - 0.27, -0.05); hand.splice(0, 3, s * 0.03, h + 0.17 + (s > 0 ? 0.04 : 0), -0.19); }
    if (mode === 'ruku') { elbow.splice(0, 3, s * 0.24, sh - 0.2, -0.24); hand.splice(0, 3, s * 0.13, sh - 0.42, -0.42); }
    if (mode === 'sajda') { elbow.splice(0, 3, s * 0.31, sh + 0.02, -0.17); hand.splice(0, 3, s * 0.23, sh + 0.2, -0.08); }
    if (mode === 'jalsa') { elbow.splice(0, 3, s * 0.25, sh - 0.25, -0.1); hand.splice(0, 3, s * 0.13, h + 0.03, -0.3); }
    if (mode === 'unlace') { elbow.splice(0, 3, s * 0.2, sh - 0.25, -0.24); hand.splice(0, 3, s * 0.1 - 0.05, sh - 0.44 + 0.02 * c, -0.3); }
    if (mode === 'wuzu') { const k = 0.5 + 0.5 * c; elbow.splice(0, 3, s * 0.22, sh - 0.25, -0.2); hand.splice(0, 3, s * 0.065, sh - 0.22 + 0.36 * k, -0.42 + 0.22 * k); }
    if (mode === 'selfie' && s === 1) {
      elbow.splice(0, 3, 0.3, sh - 0.02, -0.2); hand.splice(0, 3, 0.2, sh + 0.24, -0.5);
      box('#17191d', hand[0] - 0.02, hand[1] + 0.05, hand[2] - 0.03, 0.155, 0.078, 0.01, 0.25); box('#8ec3dc', hand[0] - 0.02, hand[1] + 0.05, hand[2] - 0.023, 0.14, 0.066, 0.004, 0.25);
    }
    if (mode === 'shelve') { elbow.splice(0, 3, s * 0.27, sh - 0.12, -0.2); hand.splice(0, 3, s * 0.15, sh + 0.06 + 0.12 * c, -0.44); }
    if (guard && s === 1) { elbow.splice(0, 3, 0.28, 1.1, -0.1); hand.splice(0, 3, 0.2, 1.0, -0.32); }
    if (joy || mode === 'cheer') { elbow.splice(0, 3, s * 0.36, sh + 0.1, 0); hand.splice(0, 3, s * 0.42, sh + 0.34 + 0.07 * c * s, -0.05); }
    if (mode === 'bowl') {
      const a = phase + (s < 0 ? Math.PI * 0.75 : 0);
      elbow.splice(0, 3, s * 0.21, sh - 0.27 * Math.cos(a), chest - 0.27 * Math.sin(a));
      hand.splice(0, 3, s * 0.2, sh - 0.53 * Math.cos(a), chest - 0.53 * Math.sin(a));
    }
    if (mode === 'bat') { const a = phase; hand.splice(0, 3, 0.05 + 0.34 * Math.sin(a), sh - 0.42 + 0.16 * (1 - Math.cos(a)), -0.3 + s * 0.03); elbow.splice(0, 3, s * 0.24, sh - 0.24, -0.16); }
    if (mode === 'hockey') { hand.splice(0, 3, 0.16 + s * 0.02, h - 0.02 + s * 0.12, -0.34); elbow.splice(0, 3, s * 0.25, sh - 0.25, -0.18); }
    if (mode === 'keeper') { hand.splice(0, 3, s * 0.09, h + 0.02, -0.4); elbow.splice(0, 3, s * 0.26, h + 0.2, -0.22); }
    if (mode === 'field') { hand.splice(0, 3, s * 0.16, h - 0.14, -0.28); elbow.splice(0, 3, s * 0.27, h + 0.14, -0.14); }
    if (mode === 'umpire') { hand.splice(0, 3, s * 0.09, h + 0.02, 0.17); elbow.splice(0, 3, s * 0.27, sh - 0.3, 0.1); }
    if (s === 1 && cover) { hand.splice(0, 3, 0.29, 1.155, -0.28); elbow.splice(0, 3, 0.31, 1.12, -0.06); }
    const short = kit || (dress === 'shirt' && !guard && !hero && i % 2);
    link(top, shoulder, elbow, (dress === 'kameez' || dress === 'abaya' ? 0.135 : 0.118) * w);
    link(short ? skin : top, elbow, hand, short ? 0.082 : dress === 'kameez' || dress === 'abaya' ? 0.118 : 0.096);
    orb(kit?.gloves || skin, hand[0], hand[1] - 0.025, hand[2] - 0.01, kit?.gloves ? 0.13 : 0.085, kit?.gloves ? 0.14 : 0.115, kit?.gloves ? 0.12 : 0.085);
  }
  // Ribcage, waist and clothes.
  const ty = h + 0.225;
  orb(legs, 0, h + 0.02, 0.005, 0.315 * w, 0.24, 0.235 * w);
  torso(top, 0, ty + 0.01, chest * 0.5, 0.43 * w, 0.6, 0.245 * w, -lean);
  p.base.matrix.copy(M0);
  const low = seated || pray?.[2];
  if (dress === 'kameez' || dress === 'suit') skirt(top, 0, low ? h + 0.02 : h - 0.19, low ? -0.1 : 0, 0.45 * w, low ? 0.3 : 0.54, 0.42 * w);
  p.base.matrix.copy(M1);
  if (dress === 'abaya') skirt(top, 0, seated ? h - 0.05 : h / 2 + 0.06, seated ? -0.14 : 0, 0.48 * w, seated ? 0.5 : h, seated ? 0.62 : 0.42);
  if (dress === 'coat') {
    skirt(top, 0, h - 0.01, 0, 0.4 * w, 0.22, 0.285 * w);
    box('#f1eee6', 0, sh - 0.17, chest - 0.118 * w, 0.085, 0.29, 0.02, 0.06);
    box(who.trousers, 0, sh - 0.19, chest - 0.13 * w, 0.032, 0.25, 0.012, 0.06);
  } else if (!who.woman && !sport) box('#f0ede4', 0, sh + 0.005, chest - 0.062, 0.12, 0.045, 0.05, 0.3);
  // Neck and a head of about one seventh of the height.
  const hz = chest - lean * 0.35, hy = sh + 0.195;
  limb(skin, 0, sh + 0.045, hz + 0.012, 0.1, 0.19, 0.105);
  orb(skin, 0, hy + 0.02, hz, 0.162, 0.205, 0.192);
  orb(skin, 0, hy - 0.055, hz - 0.018, 0.122, 0.118, 0.148);
  orb(skin, 0, hy - 0.012, hz - 0.1, 0.026, 0.05, 0.034);
  for (const s of [-1, 1]) {
    orb('#f2eee6', s * 0.034, hy + 0.022, hz - 0.083, 0.03, 0.017, 0.016);
    orb('#1a1311', s * 0.034, hy + 0.022, hz - 0.0905, 0.013, 0.015, 0.006);
    box(who.hair, s * 0.035, hy + 0.048, hz - 0.088, 0.041, 0.008, 0.01, 0, 0, -s * 0.1);
    if (who.scarf !== 'hijab') orb(skin, s * 0.083, hy + 0.01, hz + 0.008, 0.022, 0.052, 0.034);
    if (who.glasses) {
      box('#22252b', s * 0.035, hy + 0.038, hz - 0.1, 0.05, 0.005, 0.005);
      box('#22252b', s * 0.035, hy + 0.006, hz - 0.1, 0.05, 0.005, 0.005);
      box('#22252b', s * 0.061, hy + 0.022, hz - 0.098, 0.005, 0.036, 0.006);
      box('#22252b', s * 0.01, hy + 0.022, hz - 0.1, 0.005, 0.034, 0.005);
    }
  }
  box(who.woman ? '#a8504e' : '#8c4b3d', 0, hy - 0.056, hz - 0.089, 0.046, 0.009, 0.012);
  if (who.beard) { orb(who.hair, 0, hy - 0.078, hz - 0.03, 0.13, 0.088, 0.142); box(who.woman ? skin : '#8c4b3d', 0, hy - 0.056, hz - 0.099, 0.04, 0.008, 0.01); }
  if (who.moustache || who.beard) box(who.hair, 0, hy - 0.04, hz - 0.094, 0.06, 0.012, 0.014);
  const helmet = kit?.helmet, cap = kit?.cap || (guard && '#2c4034');
  if (who.scarf === 'hijab') {
    orb(who.scarfTone, 0, hy + 0.028, hz + 0.027, 0.197, 0.235, 0.2);
    orb(who.scarfTone, 0, hy - 0.115, hz + 0.008, 0.19, 0.16, 0.19);
    torso(who.scarfTone, 0, sh - 0.045, hz, 0.34, 0.26, 0.262);
  } else if (helmet) {
    dome(helmet, 0, hy + 0.045, hz + 0.008, 0.215, 0.235, 0.25);
    box(helmet, 0, hy + 0.05, hz - 0.13, 0.17, 0.014, 0.07);
    for (let j = 0; j < 3; j++) box('#4c5158', 0, hy - 0.005 - j * 0.032, hz - 0.122, 0.15, 0.007, 0.008);
  } else {
    dome(who.hair, 0, hy + 0.035, hz + 0.014, 0.178, 0.2, 0.208, 0.16);
    orb(who.hair, 0, hy - 0.005, hz + 0.05, 0.168, 0.17, 0.125);
    if (who.woman) {
      limb(who.hair, 0, hy - 0.13, hz + 0.088, 0.13, 0.36, 0.075);
      link(who.scarfTone, [-0.13, sh + 0.01, chest - 0.1], [0.16, sh - 0.3, chest - 0.14], 0.085, limb);
      link(who.scarfTone, [0.13, sh + 0.03, chest + 0.05], [0.17, h - 0.12, 0.11], 0.1, limb);
    }
    if (cap) { dome(cap, 0, hy + 0.05, hz + 0.004, 0.188, 0.17, 0.216); box(cap, 0, hy + 0.056, hz - 0.125, 0.15, 0.011, 0.1, 0.13); }
    if (mode === 'umpire') { rod('#f3efe4', 0, hy + 0.075, hz, 0.36, 0.014, 0.36); dome('#f3efe4', 0, hy + 0.08, hz, 0.19, 0.2, 0.2); }
  }
  if (guard) {
    box('#1b201c', 0, h + 0.05, 0, 0.345 * w, 0.055, 0.265 * w);
    box('#d5a748', 0, h + 0.05, -0.135 * w, 0.06, 0.045, 0.012);
    box('#d9b655', -0.09, sh - 0.14, -0.127 * w, 0.05, 0.035, 0.01);
  }
  if (!seated && !guard && !sport && !BARE.has(mode) && who.bag) {
    const bag = hero ? '#33465c' : ['#2b3442', '#5a3b33', '#3d4f46', '#6b6f78'][i % 4];
    p.soft(bag, 0, sh - 0.2, chest + 0.19, 0.3, 0.42, 0.16);
    p.soft(bag, 0, sh - 0.28, chest + 0.275, 0.24, 0.2, 0.06);
    for (const s of [-1, 1]) link(bag, [s * 0.11, sh + 0.02, chest - 0.05], [s * 0.125, sh - 0.26, chest - 0.1], 0.03, limb);
  } else if (!seated && !sport && who.woman && !BARE.has(mode)) {
    p.soft('#6e4a3c', 0.26, h - 0.02, 0.03, 0.09, 0.2, 0.26);
    link('#6e4a3c', [-0.1, sh, 0], [0.25, h + 0.07, 0.02], 0.016, rod);
  }
  if (mode === 'bat') {
    const a = phase, x = 0.05 + 0.34 * Math.sin(a), y = sh - 0.42 + 0.16 * (1 - Math.cos(a));
    box('#2c2420', x + 0.07 * Math.sin(a), y - 0.07 * Math.cos(a), -0.3, 0.035, 0.3, 0.035, 0, 0, a);
    box('#dcb781', x + 0.46 * Math.sin(a), y - 0.46 * Math.cos(a), -0.3, 0.108, 0.56, 0.045, 0, 0, a);
  }
  if (mode === 'hockey') {
    link(i % 2 ? '#c8352c' : '#1e2a3a', [0.16, h + 0.14, -0.33], [0.22, 0.06, -0.62], 0.034, rod);
    link('#e0c084', [0.22, 0.05, -0.62], [0.12, 0.06, -0.68], 0.045, rod);
  }
  p.base.matrix.copy(M0);
  if (cover) umbrella(p, ['#2b3b55', '#7a2f35', '#22262d', '#3d6256'][i % 4]);
}
