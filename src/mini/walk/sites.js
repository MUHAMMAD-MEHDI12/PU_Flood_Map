import * as T from 'three';
import { painter } from './models';

// A metre frame at a mapped position. +v points along the given normal and
// +u is to the right when looking back along -v (facing an entrance).
export function frame(local, e, n, ne, nn) {
  const [x, z] = local(e, n), [a, b] = local(e + ne, n + nn),
    angle = Math.atan2(a - x, b - z), c = Math.cos(angle), s = Math.sin(angle);
  return {
    x, z, angle,
    point: (u, v) => [x + u * c + v * s, z - u * s + v * c],
    uv: (p, q) => [(p - x) * c - (q - z) * s, (p - x) * s + (q - z) * c],
  };
}
// Oriented collision boxes in a 24 m hash.
export function colliders() {
  const cells = new Map(), key = (a, b) => a * 4096 + b;
  return {
    add(f, u, v, w, d, turn = 0) {
      const [x, z] = f.point(u, v), a = f.angle + turn, c = Math.cos(a), s = Math.sin(a), r = Math.hypot(w, d) / 2 + 0.4;
      const item = { x, z, c, s, w: w / 2, d: d / 2 };
      for (let i = Math.floor((x - r) / 24); i <= Math.floor((x + r) / 24); i++)
        for (let j = Math.floor((z - r) / 24); j <= Math.floor((z + r) / 24); j++) {
          const k = key(i, j);
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k).push(item);
        }
    },
    hit(x, z, pad = 0.28, cam = false) {
      const list = cells.get(key(Math.floor(x / 24), Math.floor(z / 24)));
      if (!list) return false;
      for (const b of list) {
        if (cam && b.w < 0.9 && b.d < 0.9) continue;
        const dx = x - b.x, dz = z - b.z;
        if (Math.abs(dx * b.c - dz * b.s) < b.w + pad && Math.abs(dx * b.s + dz * b.c) < b.d + pad) return true;
      }
      return false;
    },
  };
}
export function board(text, w, h, { bg = '#12385f', fg = '#ffffff', font = 'Arial', border = '' } = {}) {
  const el = document.createElement('canvas');
  el.width = w / h > 5 ? 1024 : 768;
  el.height = Math.max(32, Math.round((el.width * h) / w));
  const g = el.getContext('2d'), rows = text.split('|');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, el.width, el.height); }
  if (border) { g.strokeStyle = border; g.lineWidth = el.height * 0.04; g.strokeRect(g.lineWidth, g.lineWidth, el.width - 2 * g.lineWidth, el.height - 2 * g.lineWidth); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  rows.forEach((row, i) => {
    g.font = `bold ${Math.floor((el.height * 0.66) / rows.length)}px ${font}`;
    g.fillText(row, el.width / 2, el.height * (0.52 + (i - (rows.length - 1) / 2) / rows.length * 0.88), el.width * 0.92);
  });
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: !bg }));
}
// One culled group of static pieces. Call done() once its parts are placed.
export function site(scene, f, reach, capacities) {
  const group = new T.Group();
  scene.add(group);
  const p = painter(group, false, { box: 1400, soft: 40, ball: 200, rod: 300, cap: 20, disc: 4, shade: 4, ...capacities });
  return {
    ...p, group, f, reach,
    at: (u, v, turn = 0, y = 0) => p.place(...f.point(u, v), f.angle + turn, y),
    sign(text, u, y, v, w, h, turn = 0, style) {
      const m = board(text, w, h, style), [x, z] = f.point(u, v);
      m.position.set(x, y, z);
      m.rotation.y = f.angle + turn;
      group.add(m);
      return m;
    },
    done() { p.finish(); group.visible = false; return this; },
    near(x, z) { return (group.visible = Math.hypot(f.x - x, f.z - z) < reach); },
  };
}

// A plain PU roundel for walls and gates. It is drawn here and is not the
// official crest, which can replace it as an image file.
let roundel;
export function puBadge(size) {
  if (!roundel) {
    const el = document.createElement('canvas'); el.width = el.height = 512;
    const g = el.getContext('2d'); g.translate(256, 256); g.textAlign = 'center'; g.textBaseline = 'middle';
    const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
    disc(252, '#ffffff'); disc(240, '#123f7a'); disc(172, '#ffffff'); disc(162, '#1b62ad');
    g.fillStyle = '#ffffff'; g.font = 'bold 42px Arial';
    const arc = (t, from, turn) => [...t].forEach((c, i) => { const a = from + (i - (t.length - 1) / 2) * 0.172 * turn; g.save(); g.rotate(a); g.translate(0, -206 * turn); g.fillText(c, 0, 0); g.restore(); });
    arc('UNIVERSITY OF THE PUNJAB', 0, 1);
    g.font = 'bold 44px Arial'; g.save(); g.fillText('LAHORE', 0, 206); g.restore();
    g.font = 'bold 178px Georgia'; g.fillText('PU', 0, -14); g.fillStyle = '#f2c14e'; g.font = 'bold 40px Arial'; g.fillText('1882', 0, 104);
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(0, -96); g.lineTo(k * 74, -112); g.lineTo(k * 74, -92); g.lineTo(0, -76); g.fill(); }
    const map = new T.CanvasTexture(el); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
    roundel = new T.MeshBasicMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  }
  return new T.Mesh(new T.PlaneGeometry(size, size), roundel);
}
