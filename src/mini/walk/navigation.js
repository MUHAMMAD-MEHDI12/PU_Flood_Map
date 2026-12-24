// Plan short walks on demand. Avoid obstacles on diagonals, then remove redundant turns.
export function route(x, z, toX, toZ, blocked) {
  const clear = (x, z, u, v) => {
    const n = Math.ceil(Math.hypot(u - x, v - z) * 3);
    for (let i = 1; i <= n; i++) if (blocked(x + ((u - x) * i) / n, z + ((v - z) * i) / n)) return false;
    return true;
  };
  if (clear(x, z, toX, toZ)) return [[toX, toZ]];
  const step = 0.76,
    goal = (a, b) => Math.hypot(toX - a, toZ - b);
  const start = { a: x, b: z, i: 0, j: 0, g: 0, f: goal(x, z) },
    queue = [start],
    visited = new Set(),
    cache = new Map();
  let best = start;
  const pass = (i, j) => {
    const k = i * 1024 + j;
    if (!cache.has(k)) cache.set(k, !blocked(x + i * step, z + j * step));
    return cache.get(k);
  };
  while (queue.length && visited.size < 1800) {
    let idx = 0;
    for (let k = 1; k < queue.length; k++) if (queue[k].f < queue[idx].f) idx = k;
    const node = queue.splice(idx, 1)[0],
      key = node.i * 1024 + node.j;
    if (visited.has(key)) continue;
    visited.add(key);
    if (goal(node.a, node.b) < goal(best.a, best.b)) best = node;
    if (goal(best.a, best.b) < 0.57) break;
    for (let m = -1; m <= 1; m++)
      for (let n = -1; n <= 1; n++) {
        const i = node.i + m,
          j = node.j + n;
        if (visited.has(i * 1024 + j) || !pass(i, j) || !pass(node.i, j) || !pass(i, node.j)) continue;
        const a = x + step * i,
          b = z + step * j,
          g = node.g + Math.hypot(m, n) * step;
        queue.push({ i, j, a, b, g, f: g + 1.24 * goal(a, b), parent: node });
      }
  }
  const path = [];
  while (best.parent) {
    path.unshift([best.a, best.b]);
    best = best.parent;
  }
  for (let k = 0; k < path.length; k++) {
    const from = k ? path[k - 1] : [x, z];
    while (k + 1 < path.length && clear(...from, ...path[k + 1])) path.splice(k, 1);
  }
  return path;
}
