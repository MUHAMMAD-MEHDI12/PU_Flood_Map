// Writes public/data/storms/index.json (storm list + which ones have results) and public/data/grid.json.
import fs from 'node:fs';
import path from 'node:path';
import { STORMS, IDF_SOURCE } from './storms.mjs';
const ROOT = path.resolve(import.meta.dirname, '..');
const dir = path.join(ROOT, 'public/data/storms');
fs.mkdirSync(dir, { recursive: true });
const storms = STORMS.map((s) => ({ ...s, has_results: fs.existsSync(path.join(dir, s.id, 'stats.json')) }));
fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ idf: IDF_SOURCE, storms }, null, 1));
const g = JSON.parse(fs.readFileSync(path.join(ROOT, 'model/grid.json'), 'utf8'));
fs.writeFileSync(path.join(ROOT, 'public/data/grid.json'), JSON.stringify({ z: g.z, px0: g.px0, py0: g.py0, nx: g.nx, ny: g.ny, dx_m: g.dx_m, coordinates: g.coordinates }));
for (const s of storms) console.log(s.id, s.total_mm, 'mm', s.has_results ? 'results' : '-');
