// Gate 1 approach, in metres in the existing walk frame. Details follow the
// entrance footage. Lane spacing is scaled to the mapped carriageway.
export function entrance(p, panel, sign, block) {
  const { box, rod, cap, ball, link } = p;
  const blue = '#10538a',
    ink = '#132c42',
    ivory = '#f5f2df',
    brass = '#dcad5e';
  function shield(x, y, z, a) {
    panel(x, y, z, 0.66, 0.81, a, (g, w, h) => {
      g.scale(w / 100, h / 120);
      g.beginPath();
      g.moveTo(50, 3);
      g.lineTo(95, 19);
      g.quadraticCurveTo(99, 91, 50, 116);
      g.quadraticCurveTo(1, 91, 5, 19);
      g.closePath();
      g.fillStyle = ink;
      g.fill();
      g.strokeStyle = brass;
      g.lineWidth = 5;
      g.stroke();
      g.fillStyle = ivory;
      g.font = 'bold 36px Georgia';
      g.textAlign = 'center';
      g.fillText('PU', 50, 59);
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(23 + i * 5, 69 + i * 9);
        g.quadraticCurveTo(50, 83 + i * 9, 77 - i * 5, 69 + i * 9);
        g.stroke();
      }
    });
  }
  for (const side of [-1, 1]) {
    const x = side * 15;
    box(blue, x, 1.9, 0.45, 11.8, 3.7, 0.2);
    box('#236da1', x, 3.78, 0.47, 12, 0.14, 0.26);
    shield(x, 2.98, 0.58, 0);
    sign(x, 2.02, 0.58, 10.9, 1.0, 0, 'UNIVERSITY OF THE PUNJAB', null, ivory);
    sign(x, 1.19, 0.58, 4.8, 0.72, 0, 'LAHORE', null, ivory);
    for (const a of [0, 1]) {
      if (side === 1 && !a) continue;
      const post = side * 6.34 * a;
      box(ink, post, 3.23, 0, 0.67, 0.11, 0.88);
      box('#fce4ad', post, 3.59, 0, 0.35, 0.57, 0.35);
      for (const u of [-0.19, 0.19])
        for (const v of [-0.19, 0.19]) box(ink, post + u, 3.59, v, 0.045, 0.62, 0.045);
      cap(ink, post, 3.97, 0, 0.8, 0.31, 0.8);
      ball(brass, post, 4.18, 0, 0.12, 0.18, 0.12);
    }
    // Tall bent-arm lights, clipped verges and black/yellow kerbs.
    for (let i = 0; i < 7; i++) {
      const z = -8 - i * 16,
        x = side * 8.32;
      rod('#586570', x, 3.99, z, 0.138, 7.98, 0.138);
      rod('#37444b', x, 0.6, z, 0.24, 1.2, 0.24);
      link('#586570', [x, 7.92, z], [x - side * 1.16, 8.54, z], 0.123, rod);
      box('#334757', x - side * 1.54, 8.52, z, 0.98, 0.134, 0.36);
      box(ivory, x - side * 1.54, 8.45, z, 0.86, 0.058, 0.29);
    }
    for (let i = 0; i < 100; i++) {
      const z = -6 - i;
      box(i % 2 ? '#252c2f' : '#f1b637', side * 7.24, 0.11, z, 0.27, 0.22, 1.003);
      if (i % 2 === 0) {
        box('#435e2c', side * 7.88, 0.53, z, 0.97, 0.86, 2.06);
        for (let j = 0; j < 4; j++)
          ball(
            ['#416431', '#52752f', '#6c8635', '#355a31'][(j + i) % 4],
            side * 7.85,
            0.87 + 0.08 * Math.sin(i * 2 + j),
            z + j * 0.5 - 0.8,
            1.22,
            0.64,
            1.05,
          );
      }
    }
    for (let j = 0; j < 4; j++) {
      const z = -19 - j * 11,
        x = side * 8.6;
      rod('#c9cac4', x, 3.45, z, 0.067, 6.9, 0.067);
      ball(brass, x, 6.97, z, 0.13, 0.16, 0.13);
      panel(x + side * 1.08, 6.13, z, 2.14, 1.39, 0, (g, w, h) => {
        g.scale(w / 214, h / 139);
        if (side < 0) {
          g.translate(214, 0);
          g.scale(-1, 1);
        }
        g.fillStyle = '#005936';
        g.fillRect(0, 0, 214, 139);
        g.fillStyle = ivory;
        g.fillRect(0, 0, 53, 139);
        const disc = (x, y, r, c) => {
          g.fillStyle = c;
          g.beginPath();
          g.arc(x, y, r, 0, Math.PI * 2);
          g.fill();
        };
        disc(134, 69, 43, ivory);
        disc(146, 59, 39, '#005936');
        g.fillStyle = ivory;
        g.beginPath();
        for (let k = 0; k < 10; k++) {
          const a = (k * Math.PI) / 5 - 1.57,
            r = k % 2 ? 6 : 15;
          g.lineTo(156 + r * Math.cos(a), 49 + r * Math.sin(a));
        }
        g.closePath();
        g.fill();
      });
    }
  }
  // A marked crossing just outside the gate, with short approach bars.
  for (let j = -5; j <= 5; j++) {
    box('#f6f1df', j * 0.79, 0.055, 6.35, 0.43, 0.008, 2.35);
  }
  for (const side of [-1, 1]) {
    box('#f6f1df', side * 2.32, 0.056, 6.35 - side * 1.99, 4.09, 0.01, 0.195);
    // Low beds along the blue walls. Keep the gate and footpaths clear.
    const x = side * 15.6;
    block(x, 1.56, 9.3, 1.34);
    box('#a56c4a', x, 0.178, 1.56, 9.3, 0.32, 1.34);
    box('#eddec0', x, 0.341, 1.56, 9.38, 0.072, 1.43);
    box('#60452c', x, 0.393, 1.56, 9.11, 0.041, 1.2);
    for (let i = 0; i < 29; i++) {
      const a = x - 4.32 + i * 0.308;
      ball(i % 2 ? '#2d6138' : '#497831', a, 0.556, 1.43, 0.68, 0.56, 0.94);
      for (let j = 0; j < 3; j++) {
        const dx = 0.116 * Math.sin(i * 37 + j * 11),
          z = 1.16 + j * 0.308;
        const h = 0.78 + 0.156 * Math.sin(i * 9 + j * 22);
        ball(['#e14c72', '#f89843', '#f3d170', '#de365b'][(i + j) % 4], a + dx, h, z, 0.208, 0.196, 0.232);
      }
    }
  }
  // Narrow central island and two outlying inspection kiosks.
  for (const side of [-1, 0, 1]) {
    const x = side * 4.02;
    block(x, -62, 1.32, 23);
    box('#6d883c', x, 0.12, -62, 1.31, 0.23, 23);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 23; i++)
        box(i % 2 ? ink : '#efb22c', x + s * 0.632, 0.148, -51 - i, 0.14, 0.29, 1.006);
      box('#efac27', x + 0.69 * s, 0.062, -62, 0.099, 0.018, 24.2);
      box('#efac27', x + 0.35 * s, 0.063, -49.37, 0.09, 0.02, 2.52, 0, -0.276 * s);
    }
    for (let k = 0; k < 7; k++) {
      const z = -53 - k * 1.29;
      ball('#45612a', x, 0.54, z, 1.17, 0.79, 1.27);
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4;
        link(
          i % 2 ? '#acc34e' : '#698c31',
          [x, 0.62, z],
          [x + 0.55 * Math.sin(a), 1.06 + 0.21 * Math.cos(i * 4), z + 0.52 * Math.cos(a)],
          0.132,
          rod,
        );
      }
    }
    box(ink, x, 1.45, -51.55, 0.088, 2.65, 0.086);
    sign(
      x,
      2.46,
      -51.46,
      1.36,
      0.43,
      0,
      side < 0 ? 'Motorcycle Track' : side ? 'Exit' : 'Show ID',
      ivory,
      ink,
    );
    if (side)
      panel(x, 1.8, -51.46, 1.36, 0.86, 0, (g, w, h) => {
        g.fillStyle = ivory;
        g.fillRect(0, 0, w, h);
        g.translate(w / 2, h / 2);
        if (side < 0) g.rotate(Math.PI * 1.25);
        g.scale(h / 100, h / 100);
        g.fillStyle = ink;
        g.beginPath();
        g.moveTo(0, -42);
        g.lineTo(33, -6);
        g.lineTo(10, -6);
        g.lineTo(10, 40);
        g.lineTo(-10, 40);
        g.lineTo(-10, -6);
        g.lineTo(-33, -6);
        g.closePath();
        g.fill();
      });
    else sign(x, 1.8, -51.46, 1.36, 0.86, 0, 'Keep left', ivory, ink);
    // Outbound side of the checkpoint, facing the approach from campus.
    box('#283747', x, 1.57, -66.18, 0.91, 2.63, 0.08);
    for (const edge of [-1, 1]) box(ivory, x + edge * 0.49, 1.57, -66.22, 0.084, 2.67, 0.071);
    box(ivory, x, 2.9, -66.22, 1.06, 0.1, 0.07);
    box('#7b9ba4', x, 1.98, -66.24, 0.72, 1.02, 0.05);
    box(ink, x, 1.53, -72.4, 0.092, 3.1, 0.092);
    panel(x, 3.09, -72.5, 1.21, 1.21, Math.PI, (g, w, h) => {
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) * Math.PI) / 4;
        g.lineTo(w * (0.5 + 0.49 * Math.cos(a)), h * (0.5 + 0.49 * Math.sin(a)));
      }
      g.closePath();
      g.fillStyle = '#b8192e';
      g.fill();
      g.strokeStyle = ivory;
      g.lineWidth = w * 0.022;
      g.stroke();
      g.fillStyle = ivory;
      g.font = 'bold ' + w * 0.286 + 'px Arial';
      g.textAlign = 'center';
      g.fillText('STOP', w / 2, h * 0.602);
    });
    sign(x, 2.19, -72.49, 1.44, 0.48, Math.PI, 'Prove Your Identity', ivory, ink);
    sign(x, 1.67, -72.49, 1.44, 0.48, Math.PI, 'Switch Off Head Light', ivory, ink);
    for (let k = 0; k < 5; k++) box('#e9ba51', x, 0.058, -74 - k * 0.74, 1.14, 0.01, 0.1, 0, 0.51);
    if (!side) {
      block(0, -84, 0.14, 12);
      for (const y of [0.5, 0.99]) box('#97a3aa', 0, y, -84, 0.103, 0.095, 12);
      for (let j = 0; j <= 6; j++) {
        box('#596673', 0, 0.51, -78 - 2 * j, 0.091, 1.02, 0.091);
        box('#ffae34', 0, 0.78, -78 - 2 * j, 0.103, 0.16, 0.103);
      }
    }
    box('#183c91', x, 1.56, -65, 1.28, 2.82, 2.32);
    box('#11487f', x, 3, -65, 1.47, 0.28, 2.55);
    for (const s of [-1, 1]) {
      box('#2b4959', x + s * 0.645, 1.94, -65, 0.055, 1.2, 2.09);
      box(ivory, x + s * 0.655, 1.28, -65, 0.09, 0.097, 2.14);
      box('#bcc8c8', x + s * 0.67, 1.96, -65, 0.045, 1.2, 0.061);
    }
    box('#294855', x, 1.92, -63.825, 1.08, 1.15, 0.072);
    box(ivory, x, 1.35, -63.788, 1.18, 0.084, 0.1);
    if (side) {
      box('#f4b525', x, 1, -68, 0.42, 1.8, 0.52);
      for (let k = 0; k < 11; k++) box(k % 2 ? '#c63831' : ivory, x, 2.02 + 0.31 * k, -68, 0.117, 0.31, 0.12);
      box(ink, x, 2.32, -67.78, 0.46, 0.66, 0.15);
      ball('#31e280', x, 2.35, -67.68, 0.29, 0.29, 0.09);
    }
  }
}
