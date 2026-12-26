import * as T from 'three';
import { departments, doorway } from '../academic';
import { painter, student } from './models';

// The same local frame positions walls, furniture, people and collision tests.
// These are illustrative ground floors within the existing campus footprints.
export const teaching = [];
export function prepareTeaching(data, local) {
  teaching.length = 0;
  for (const dept of departments) {
    const { east, north, nx, ny } = doorway(data.buildings[dept.id].r, dept.wall, dept.t);
    const [x, z] = local(east, north),
      [a, b] = local(east + nx, north + ny);
    const angle = Math.atan2(a - x, b - z),
      c = Math.cos(angle),
      s = Math.sin(angle);
    teaching.push({
      ...dept,
      x,
      z,
      angle,
      point: (u, v) => [x + u * c + v * s, z - u * s + v * c],
      uv: (a, b) => [(a - x) * c - (b - z) * s, (a - x) * s + (b - z) * c],
      desks: [],
    });
  }
}
export function classroomAt(x, z) {
  for (const r of teaching) {
    if (Math.abs(x - r.x) > 18 || Math.abs(z - r.z) > 18) continue;
    const [u, v] = r.uv(x, z);
    if (u > -6 && u < 11.6 && v > -12 && v < 0.25) return r;
  }
}
export function schoolCollision(r, x, z, cam) {
  const [u, v] = r.uv(x, z);
  if (u < -5.66 || u > 11.29 || v < -11.63 || (v > -0.39 && Math.abs(u) > 1.34)) return true;
  if (Math.abs(u - 5.48) < 0.37 && (v < -3.55 || v > -1.62)) return true;
  return (
    !cam && r.desks.some(([a, b, w, d]) => Math.abs(u - a) < w / 2 + 0.28 && Math.abs(v - b) < d / 2 + 0.28)
  );
}
export function fitTeaching(scene, sign) {
  const groups = [];
  for (const room of teaching) {
    const { point, angle, desks } = room;
    const group = new T.Group();
    scene.add(group);
    const p = painter(group, false, { box: 1152, soft: 64, ball: 8, rod: 192, cap: 1, disc: 1, shade: 1 });
    const { box, rod, soft, ball } = p;
    const people = [];
    groups.push({ group, room, people });
    const oak = '#b77b48',
      teal = '#1b645f',
      metal = '#303e45',
      ivory = '#f4efdf';
    function at(u, v, turn = 0) {
      p.place(...point(u, v), angle + turn);
    }
    function plaque(u, y, v, w, h, text, bg, fg = '#fcf5df') {
      const [x, z] = point(u, v);
      group.add(sign(x, y, z, w, h, angle, text, bg, fg));
    }
    at(0, 0);
    box('#e1d6bd', 2.8, 0.025, -6, 17.6, 0.095, 12);
    box('#f7f6ea', 2.8, 3.88, -6, 17.6, 0.16, 12);
    box(ivory, 2.8, 1.98, -11.99, 17.72, 3.92, 0.18);
    for (const a of [-5.99, 11.6]) {
      box(ivory, a, 1.94, -6, 0.19, 3.88, 12);
      box('#629085', a - Math.sign(a) * 0.12, 0.58, -6, 0.09, 1.02, 12);
    }
    for (const [x, w] of [
      [-3.7, 4.5],
      [6.53, 10.1],
    ])
      box(ivory, x, 1.87, -0.19, w, 3.7, 0.18);
    for (const [v, d] of [
      [-7.91, 8.18],
      [-0.68, 1.36],
    ])
      box('#dec9a5', 5.48, 1.97, v, 0.18, 3.94, d);
    box(oak, 5.48, 3.46, -2.6, 0.25, 0.8, 2.46);
    for (const v of [-3.83, -1.39]) box(oak, 5.48, 1.57, v, 0.26, 3.16, 0.12);
    for (let i = -5; i <= 11; i++) box('#b4a88e', i, 0.075, -6, 0.012, 0.004, 11.85);
    for (let i = 1; i < 12; i++) box('#b4a88e', 2.8, 0.075, -i, 17.54, 0.004, 0.012);
    for (const x of [-3, 2, 8.3])
      for (const v of [-2, -6, -10]) {
        box('#94a5a1', x, 3.74, v, 2.26, 0.11, 0.5);
        box('#fffdea', x, 3.66, v, 2.19, 0.055, 0.43);
      }
    // Projection board and chalk rail. The front aisle is open.
    box(oak, -0.29, 2.075, -11.81, 8.42, 2.37, 0.15);
    box(teal, -0.29, 2.075, -11.71, 8.21, 2.18, 0.1);
    plaque(-0.29, 2.57, -11.63, 7.57, 0.73, room.course, teal);
    plaque(-0.29, 1.82, -11.63, 7.83, 0.49, room.lesson, teal, '#f6da87');
    box('#e2b474', -0.29, 1.01, -11.56, 8.38, 0.075, 0.21);
    box('#805436', -3.89, 0.595, -9.82, 1.55, 1.03, 0.7);
    box(oak, -3.89, 1.14, -9.82, 1.7, 0.092, 0.84);
    desks.push([-3.89, -9.82, 1.64, 0.8], [-2, -10, 0.68, 0.62]);
    people.push([-2, -10, Math.PI, 8, 'lecture']);
    plaque(8.53, 3.05, -11.82, 4.6, 0.74, 'FACULTY OFFICE', '#143f5f');
    const [sx, sz] = point(5.34, -2.6);
    group.add(sign(sx, 3.44, sz, 2.09, 0.48, angle - Math.PI / 2, 'Office', '#165570'));
    // Bookshelves against the office wall.
    for (const u of [7.09, 9.94]) {
      box('#70503b', u, 1.32, -11.58, 2.48, 2.5, 0.15);
      for (let j = 0; j < 4; j++) {
        box(oak, u, 0.31 + j * 0.58, -11.32, 2.57, 0.06, 0.48);
        for (let i = 0; i < 13; i++)
          box(
            ['#a94437', '#829989', '#dcad5d', '#324c68', '#ebd6ac'][(j + i) % 5],
            u - 1.08 + i * 0.18,
            0.55 + j * 0.58,
            -11.36,
            0.155,
            0.43,
            0.32,
          );
      }
    }
    function desk(u, v, mode, id, turn = 0) {
      at(u, v, turn);
      const facing = turn === 0 ? 1 : -1;
      desks.push([u, v + 0.21 * facing, 1.53, 1.45]);
      box(oak, 0, 0.816, 0, 1.58, 0.095, 0.77);
      box('#865035', 0, 0.619, -0.31, 1.49, 0.32, 0.064);
      for (const s of [-1, 1])
        for (const a of [-1, 1]) {
          rod(metal, s * 0.68, 0.45, a * 0.293, 0.056, 0.79, 0.056);
          rod(metal, s * 0.199, 0.27, 0.69 + a * 0.18, 0.039, 0.44, 0.039);
        }
      soft(teal, 0, 0.5, 0.69, 0.55, 0.084, 0.53);
      soft(teal, 0, 0.8, 0.939, 0.55, 0.58, 0.082);
      if (mode === 'type') {
        box('#8c9da6', 0, 0.898, 0.064, 0.6, 0.045, 0.37);
        box('#223346', 0, 1.071, -0.112, 0.61, 0.366, 0.046, -0.15);
        box('#72b4cd', 0, 1.074, -0.084, 0.54, 0.311, 0.016, -0.15);
        for (let j = 0; j < 4; j++)
          box(ivory, -0.055, 1.156 - 0.042 * j, -0.083 + 0.006 * j, 0.336, 0.012, 0.012, -0.15);
      } else {
        for (const s of [-1, 1]) {
          box(ivory, s * 0.138, 0.897, 0.079, 0.267, 0.043, 0.36, 0, 0, s * 0.089);
          for (let j = 0; j < 6; j++)
            box('#6c798b', s * 0.138, 0.924, -0.035 + j * 0.043, 0.184, 0.005, 0.008, 0, 0, s * 0.089);
        }
      }
      for (let j = 0; j < 3; j++)
        box(
          ['#a34638', '#263e59', '#f5ca73'][j],
          -0.55,
          0.895 + j * 0.065,
          -0.056,
          0.34,
          0.062,
          0.45,
          0,
          0.071 * j,
        );
      rod('#468b97', 0.565, 1, 0.087, 0.11, 0.27, 0.11);
      people.push([u, v + 0.69 * facing, turn, id, mode]);
    }
    for (let j = 0; j < 3; j++)
      for (const [i, u] of [-4.38, -2.18, 1.88, 4.06].entries()) {
        desk(u, -4.13 - 2.12 * j, (i + j) % 3 === 0 ? 'type' : 'read', i + 4 * j + (room.id % 7) + 1);
      }
    desk(7.14, -8.4, 'type', 5, Math.PI);
    desk(10, -8.4, 'read', 17, Math.PI);
    desk(10, -4.57, 'type', 3, Math.PI);
    for (const v of [-3, -6, -9]) {
      at(-5.83, v);
      box('#588796', 0, 2.29, 0, 0.12, 1.82, 2.34);
      for (let j = -2; j <= 2; j++) box(ivory, 0.095, 2.29, j * 0.54, 0.07, 1.88, 0.052);
      box(ivory, 0.084, 2.64, 0, 0.064, 0.071, 2.32);
    }
    for (const u of [-5.18, 10.83]) {
      at(u, -1.14);
      rod('#af5940', 0, 0.41, 0, 0.66, 0.7, 0.66);
      ball('#467141', 0, 0.96, 0, 1.06, 0.94, 1.06);
    }
    p.finish();
    group.visible = false;
  }
  return function draw(p, t, x, z) {
    for (const { group, room, people } of groups) {
      group.visible = Math.hypot(room.x - x, room.z - z) < 39;
      if (!group.visible) continue;
      for (const [u, v, turn, id, mode] of people) {
        p.place(...room.point(u, v), room.angle + turn, 0.079);
        student(p, id, t * (mode === 'type' ? 6.7 : 1.9) + id, 0, mode);
      }
    }
  };
}
