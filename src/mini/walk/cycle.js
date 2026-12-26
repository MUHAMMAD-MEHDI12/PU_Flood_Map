// In metres, with the wheelbase parallel to local -Z. Keep the wheels on
// the ground when the rider banks. The chainring turns once per 2.5 wheel turns.
const frame = '#00978a',
  black = '#182638',
  alloy = '#bcc8cc',
  leather = '#402927';
export function cycle(p, distance) {
  const { link, rod, soft, box, ball, tyre, rim, shade } = p;
  const tube = (a, b, d, col = frame) => link(col, a, b, d, rod);
  const wheel = distance / 0.35,
    crank = wheel / 2.5;
  const hub = [0, 0.32, 0.025],
    seat = [0, 0.935, 0.145],
    head = [0, 0.86, -0.425];
  shade('#141f25', 0, 0.063, 0, 0.49, 1.97, 1, -Math.PI / 2);
  for (const z of [-0.575, 0.575]) {
    tyre(black, 0, 0.35, z, 1, 1, 1, 0, Math.PI / 2);
    rim(alloy, 0, 0.35, z, 1, 1, 1, 0, Math.PI / 2);
    rod(alloy, 0, 0.35, z, 0.074, 0.17, 0.074, 0, 0, Math.PI / 2);
    for (let j = 0; j < 16; j++) {
      const a = wheel + (j * Math.PI) / 8;
      tube(
        [j % 2 ? 0.031 : -0.031, 0.35, z],
        [0, 0.35 + 0.307 * Math.cos(a), z - 0.307 * Math.sin(a)],
        0.0065,
        alloy,
      );
      if (j % 8 === 0)
        ball('#ffad36', 0, 0.35 + 0.24 * Math.cos(a), z - 0.24 * Math.sin(a), 0.025, 0.045, 0.045);
    }
  }
  tube(hub, seat, 0.05);
  tube(hub, [0, 0.69, -0.47], 0.068);
  tube([0, 0.8, 0.12], head, 0.056);
  tube([0, 0.69, -0.47], [0, 1.075, -0.376], 0.048);
  tube([-0.31, 1.071, -0.376], [0.31, 1.071, -0.376], 0.03, alloy);
  soft(leather, 0, 0.947, 0.12, 0.218, 0.078, 0.31);
  box('#ff4838', 0, 0.86, 0.2, 0.135, 0.055, 0.04);
  rod(black, 0, 0.32, 0.025, 0.195, 0.095, 0.195, 0, 0, Math.PI / 2);
  for (const k of [-1, 1])
    tube([0.053, 0.32 + k * 0.086, 0.025], [0.053, 0.35 + k * 0.048, 0.575], 0.012, black);
  const coat = '#f8f3df',
    jeans = '#243851',
    skin = '#c78254';
  for (const s of [-1, 1]) {
    const rear = [s * 0.071, 0.35, 0.575];
    tube(rear, hub, 0.027);
    tube(rear, [0, 0.79, 0.12], 0.027);
    tube([s * 0.064, 0.35, -0.575], [0, 0.73, -0.45], 0.038);
    tube([s * 0.22, 1.071, -0.376], [s * 0.33, 1.071, -0.376], 0.053, leather);
    const y = 0.32 + s * 0.168 * Math.cos(crank),
      z = 0.025 - s * 0.168 * Math.sin(crank);
    tube([s * 0.072, 0.32, 0.025], [s * 0.072, y, z], 0.029, alloy);
    box(black, s * 0.131, y, z, 0.13, 0.028, 0.095);
    // Equal-length thigh and shin, choosing the knee forward of the hip.
    const hip = [s * 0.117, 1.018, 0.123],
      ankle = [s * 0.131, y + 0.094, z + 0.058];
    const dy = ankle[1] - hip[1],
      dz = ankle[2] - hip[2],
      d = Math.hypot(dy, dz);
    const k = Math.sqrt(Math.max(0, 0.423 ** 2 - (d * d) / 4)) / d;
    const knee = [s * 0.128, hip[1] + dy / 2 - dz * k, hip[2] + dz / 2 + dy * k];
    link(jeans, hip, knee, 0.163);
    link(jeans, knee, ankle, 0.124);
    soft(coat, s * 0.131, y + 0.075, z + 0.01, 0.142, 0.117, 0.256);
    box('#b1bcac', s * 0.131, y + 0.029, z + 0.01, 0.145, 0.022, 0.26);
    const a = [s * 0.197, 1.4, -0.097],
      b = [s * 0.286, 1.201, -0.16],
      hand = [s * 0.266, 1.078, -0.38];
    link(coat, a, b, 0.149);
    link(skin, b, hand, 0.101);
    ball(skin, ...hand, 0.123, 0.109, 0.119);
  }
  soft(jeans, 0, 1.023, 0.119, 0.362, 0.18, 0.254);
  soft(coat, 0, 1.239, 0.005, 0.436, 0.542, 0.286, -0.47);
  // Backpack, straps, front pocket, reflector and zip.
  for (const s of [-1, 1]) soft('#903527', s * 0.146, 1.369, -0.042, 0.058, 0.24, 0.338, -0.47);
  soft('#be3926', 0, 1.324, 0.167, 0.391, 0.454, 0.217, -0.47);
  soft('#df5131', 0, 1.292, 0.312, 0.339, 0.191, 0.096, -0.47);
  box('#662c28', 0, 1.352, 0.336, 0.292, 0.013, 0.015, -0.47);
  box('#fff3b6', 0, 1.26, 0.387, 0.172, 0.026, 0.009, -0.47);
  soft(skin, 0, 1.631, -0.198, 0.326, 0.352, 0.342);
  soft('#2b1d1b', 0, 1.667, -0.126, 0.359, 0.305, 0.262);
  for (const s of [-1, 1]) {
    ball(skin, s * 0.162, 1.605, -0.199, 0.071, 0.095, 0.085);
    box(black, s * 0.074, 1.626, -0.369, 0.028, 0.033, 0.01);
    tube([s * 0.173, 1.699, -0.144], [s * 0.113, 1.476, -0.232], 0.022, black);
  }
  soft(black, 0, 1.75, -0.198, 0.405, 0.132, 0.424);
  soft('#f68830', 0, 1.808, -0.2, 0.421, 0.214, 0.456);
  for (const s of [-1, 0, 1]) soft('#422f27', s * 0.086, 1.904, -0.2, 0.041, 0.024, 0.181);
  box('#ffe9bf', 0, 1.789, 0.03, 0.11, 0.031, 0.011);
}
