import * as T from 'three';
import directory from './directory.json';
import { painter } from './models';

// Local -Z is the front. The parked vehicle and the traffic pool share one design.
function coach(parent) {
  const body = new T.Group();
  parent.add(body);
  const p = painter(body, false, { box: 350, rod: 60, soft: 16, ball: 4, cap: 1, disc: 1, shade: 1 });
  const { box, soft, rod, link } = p;
  const teal = '#2c5a40',
    white = '#3c6b4e',
    glass = '#213e48',
    silver = '#b4bebe',
    black = '#172528';
  function decal(text, x, y, z, angle, w, h, fg, bg) {
    const el = document.createElement('canvas');
    el.width = 768;
    el.height = Math.round((768 * h) / w);
    const g = el.getContext('2d');
    if (bg) {
      g.fillStyle = bg;
      g.fillRect(0, 0, 768, el.height);
    }
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold ' + Math.floor(el.height * 0.69) + 'px Georgia, serif';
    g.fillText(text, 384, el.height * 0.51, 744);
    const map = new T.CanvasTexture(el);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true }));
    mesh.position.set(x, y, z);
    mesh.rotation.y = angle;
    body.add(mesh);
  }
  soft(teal, 0, 0.93, 0, 2.48, 1.02, 11.38);
  box(white, 0, 1.54, 0, 2.48, 0.59, 11.36);
  soft(teal, 0, 2.41, 0, 2.46, 1.37, 11.36);
  soft('#234733', 0, 3.125, 0, 2.48, 0.19, 11.42);
  box(black, 0, 1.21, 0, 2.495, 0.065, 11.38);
  box(black, 0, 0.45, 0, 1.98, 0.36, 10.76);
  for (const side of [-1, 1]) {
    for (const z of [-3.48, 3.57]) {
      rod('#142328', side * 1.14, 0.523, z, 1.046, 0.34, 1.046, 0, 0, Math.PI / 2);
      rod('#495b61', side * 1.32, 0.523, z, 0.61, 0.052, 0.61, 0, 0, Math.PI / 2);
      rod('#253338', side * 1.355, 0.523, z, 0.344, 0.062, 0.344, 0, 0, Math.PI / 2);
      for (let k = 0; k < 8; k++)
        rod(
          silver,
          side * 1.369,
          0.523 + 0.217 * Math.cos(k * 0.785),
          z + 0.217 * Math.sin(k * 0.785),
          0.042,
          0.057,
          0.042,
          0,
          0,
          Math.PI / 2,
        );
    }
    box('#a9cdb4', side * 1.238, 2.992, 0.35, 0.034, 0.092, 10.44);
    box(silver, side * 1.24, 1.83, 0, 0.05, 0.068, 11.1);
    for (let j = 0; j < 10; j++) {
      const z = -4.96 + 1.1 * j;
      box(black, side * 1.23, 2.36, z, 0.046, 1.058, 1.086);
      box(j % 3 ? '#395766' : glass, side * 1.257, 2.36, z, 0.021, 0.984, 1.008);
      box(silver, side * 1.27, 2.36, z + 0.532, 0.059, 1.04, 0.041);
      box('#8ea4a7', side * 1.27, 2.68, z, 0.034, 0.039, 1.042);
      if (j > 1 && j < 9) box('#55717a', side * 1.27, 2.055, z, 0.032, 0.28, 0.54);
    }
    decal('University of the Punjab', side * 1.251, 1.541, 0, (side * Math.PI) / 2, 4.56, 0.45, '#ffffff');
    box(black, side * 0.593, 2.207, -5.684, 1.178, 1.037, 0.072);
    box('#34525b', side * 0.593, 2.207, -5.726, 1.088, 0.959, 0.034);
    link(black, [side * 0.59, 1.684, -5.77], [side * 0.289, 2.315, -5.77], 0.028, rod);
    link(black, [side * 1.16, 2.68, -5.45], [side * 1.51, 2.69, -5.6], 0.042, rod);
    soft(black, side * 1.51, 2.41, -5.63, 0.18, 0.59, 0.133);
    box(black, side * 0.874, 0.963, -5.69, 0.447, 0.244, 0.11);
    for (const t of [-1, 1]) box('#fff6c4', side * 0.874 + t * 0.099, 0.963, -5.755, 0.155, 0.13, 0.052);
    box('#fc982d', side * 1.164, 0.957, -5.69, 0.093, 0.22, 0.089);
    box('#d33428', side * 1.108, 0.91, 5.702, 0.157, 0.49, 0.079);
    box(glass, side * 0.55, 2.34, 5.689, 1.01, 0.82, 0.053);
  }
  box(white, 0, 1.471, -5.692, 2.35, 0.209, 0.075);
  box(silver, 0, 1.027, -5.713, 1.03, 0.583, 0.089);
  for (let j = 0; j < 5; j++)
    for (let i = -3; i <= 3; i++) box(black, i * 0.137, 0.821 + j * 0.103, -5.769, 0.105, 0.058, 0.041);
  for (let i = 0; i < 3; i++) box(black, 0, 0.451 + i * 0.097, -5.816, 2.61, 0.066, 0.156);
  decal('پنجاب یونیورسٹی', 0, 2.928, -5.718, Math.PI, 2.18, 0.335, '#ffffff', '#234733');
  decal('19', 0, 2.553, -5.763, Math.PI, 0.38, 0.262, '#ffffff');
  decal('P U   1 9', 0, 0.581, -5.914, Math.PI, 0.46, 0.178, '#ffffff', '#234733');
  p.finish();
  return body;
}
export function transport(scene, local) {
  const point = (x, y, dx, dy) => {
    const [u, v] = local(x, y),
      [a, b] = local(x + dx, y + dy);
    return [u, v, Math.atan2(a - u, b - v)];
  };
  const fleet = [],
    bay = coach(scene);
  const [x, z, yaw] = point(4347.53, -2162.62, -0.677, -0.736);
  bay.position.set(x, 0.084, z);
  bay.rotation.y = yaw;
  const pad = new T.Mesh(new T.BoxGeometry(6.9, 0.08, 17.2), new T.MeshLambertMaterial({ color: '#777b76' }));
  pad.position.set(x, 0.038, z);
  pad.rotation.y = yaw;
  pad.receiveShadow = true;
  scene.add(pad);
  const signs = directory
    .filter((d) => d.post)
    .map(({ name, post }) => {
      const [a, b, r] = point(...post),
        g = new T.Group();
      scene.add(g);
      g.position.set(a, 0.04, b);
      g.rotation.y = r;
      const plane = document.createElement('canvas');
      plane.width = 640;
      plane.height = 296;
      const c = plane.getContext('2d');
      c.fillStyle = '#124a86';
      c.fillRect(0, 0, 640, 296);
      c.strokeStyle = '#fff9de';
      c.lineWidth = 7;
      c.strokeRect(10, 10, 620, 276);
      c.textAlign = 'center';
      c.fillStyle = '#ffe4a1';
      c.font = 'bold 48px Arial';
      c.fillText('PU   •   BUS STOP', 320, 97);
      c.fillStyle = 'white';
      c.font = 'bold 54px Arial';
      c.fillText(name.replace(' Bus Stop', ''), 320, 211, 578);
      const tex = new T.CanvasTexture(plane);
      tex.colorSpace = T.SRGBColorSpace;
      const board = new T.Mesh(new T.PlaneGeometry(2.55, 1.18), new T.MeshBasicMaterial({ map: tex }));
      board.position.set(0, 2.82, 0.04);
      g.add(board);
      const back = board.clone();
      back.rotation.y = Math.PI;
      back.position.z = -0.04;
      g.add(back);
      const pole = new T.Mesh(
        new T.CylinderGeometry(0.065, 0.081, 2.4, 10),
        new T.MeshLambertMaterial({ color: '#435960' }),
      );
      pole.position.y = 1.2;
      g.add(pole);
      return g;
    });
  let next = 0;
  return {
    blocked(u, v) {
      const dx = u - x,
        dz = v - z;
      return (
        Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < 1.53 &&
        Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) < 5.98
      );
    },
    begin(u, v) {
      const near = Math.hypot(x - u, z - v) < 185;
      pad.visible = bay.visible = near;
      for (const g of signs) g.visible = Math.hypot(u - g.position.x, v - g.position.z) < 145;
      next = 0;
      for (const bus of fleet) bus.visible = false;
    },
    draw(matrix) {
      if (!fleet[next]) fleet.push(coach(scene));
      const bus = fleet[next++];
      bus.visible = true;
      bus.matrixAutoUpdate = false;
      bus.matrix.copy(matrix);
      bus.matrixWorldNeedsUpdate = true;
    },
  };
}
