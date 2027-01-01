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
  const coat = '#3f7f8f',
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
    link(jeans, hip, knee, 0.155);
    link(jeans, knee, ankle, 0.124);
    p.limb('#e4e0d6', s * 0.131, y + 0.07, z - 0.005, 0.1, 0.27, 0.095, Math.PI / 2);
    box('#b1bcac', s * 0.131, y + 0.029, z + 0.01, 0.145, 0.022, 0.26);
    const a = [s * 0.197, 1.4, -0.097],
      b = [s * 0.286, 1.201, -0.16],
      hand = [s * 0.266, 1.078, -0.38];
    link(coat, a, b, 0.118);
    link(skin, b, hand, 0.082);
    p.orb(skin, ...hand, 0.09, 0.085, 0.1);
  }
  const { orb, limb, torso, dome } = p;
  orb(jeans, 0, 1.03, 0.115, 0.32, 0.22, 0.26);
  torso(coat, 0, 1.245, 0.005, 0.42, 0.56, 0.25, -0.47);
  soft('#2f4358', 0, 1.33, 0.165, 0.3, 0.42, 0.17, -0.47);
  soft('#26384b', 0, 1.285, 0.27, 0.24, 0.2, 0.07, -0.47);
  box('#e9e2c9', 0, 1.27, 0.31, 0.13, 0.016, 0.008, -0.47);
  for (const s of [-1, 1]) link('#26384b', [s * 0.11, 1.5, -0.1], [s * 0.14, 1.29, -0.13], 0.045);
  limb(skin, 0, 1.53, -0.15, 0.1, 0.19, 0.105, -0.3);
  orb(skin, 0, 1.655, -0.2, 0.162, 0.205, 0.192);
  orb(skin, 0, 1.58, -0.222, 0.122, 0.118, 0.148);
  orb(skin, 0, 1.62, -0.3, 0.026, 0.05, 0.034);
  orb('#1f1917', 0, 1.64, -0.145, 0.168, 0.17, 0.125);
  for (const s of [-1, 1]) {
    orb('#f2eee6', s * 0.034, 1.657, -0.283, 0.03, 0.017, 0.016);
    orb('#1a1311', s * 0.034, 1.657, -0.2905, 0.013, 0.015, 0.006);
    box('#1f1917', s * 0.035, 1.683, -0.288, 0.041, 0.008, 0.01);
    orb(skin, s * 0.083, 1.645, -0.19, 0.022, 0.052, 0.034);
    tube([s * 0.088, 1.7, -0.19], [s * 0.05, 1.54, -0.25], 0.012, black);
  }
  box('#8c4b3d', 0, 1.577, -0.289, 0.046, 0.009, 0.012);
  // Vented helmet with a tail light.
  dome('#e07a2e', 0, 1.685, -0.185, 0.235, 0.225, 0.3, 0.05);
  for (const s of [-1, 0, 1]) limb('#3a2b22', s * 0.055, 1.785, -0.19, 0.022, 0.2, 0.02, Math.PI / 2);
  box('#c33a2b', 0, 1.7, -0.035, 0.05, 0.02, 0.012);
}
