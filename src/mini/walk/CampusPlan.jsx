import { memo } from 'react';
import atlas from './atlas.json';
import survey from '../survey.json';

const width = 6183.79,
  height = 4428.05;
const clamp = (v, hi) => Math.max(0, Math.min(hi, v));
export function mapExtent(items, term) {
  if (!term || !items.length || items.length > 10) return [0, 0, width, height];
  const east = [],
    south = [];
  for (const { point, outline, view } of items) {
    const coords = [...point, ...view, ...(outline || [])];
    for (let i = 0; i < coords.length; i += 2) {
      east.push(coords[i]);
      south.push(-coords[i + 1]);
    }
  }
  const a = Math.min(...east),
    b = Math.min(...south),
    c = Math.max(...east),
    d = Math.max(...south);
  const w = Math.min(width, Math.max(420, c - a + 165, ((d - b + 135) * width) / height)),
    h = (w * height) / width;
  return [clamp((a + c - w) / 2, width - w), clamp((b + d - h) / 2, height - h), w, h];
}
function line(points) {
  let p = 'M' + points[0] + ' ' + -points[1];
  for (let i = 2; i < points.length; i += 2) p += 'L' + points[i] + ' ' + -points[i + 1];
  return p;
}
const ring = (p) => line(p) + 'Z';
const traces = atlas.openGround.map((area) => area.map(ring).join('')).join('');
const walking = new Set(['footway', 'pedestrian', 'path', 'steps', 'track']);
const roads = atlas.roads
  .filter(([, type]) => !walking.has(type))
  .map(([, , p]) => line(p))
  .join('');
const paths = atlas.roads
  .filter(([, type]) => walking.has(type))
  .map(([, , p]) => line(p))
  .join('');
const labels = [
  [4821, 568, 'Gate 1'],
  [5045, 1026, 'Faisal'],
  [4795, 1484, 'Library'],
  [4194, 2204, 'IBA'],
  [5338, 1138, 'Health Centre'],
  [4684, 1619, 'Jamia Masjid'],
  [4747, 1128, 'CHEP'],
  [4687, 1183, 'Biotech'],
  [4939, 1120, 'Political Science'],
  [4955, 1003, 'HBL'],
  [5049, 1194, 'Geography'],
  [4973, 1078, 'History'],
  [4823, 1196, 'Al Raazi'],
  [5140, 1380, 'Hall 4'],
  [5266, 1484, 'Hall 8'],
  [4117, 2204, 'GSAL'],
  [4335, 2169, 'IBA Stop'],
  [4898, 971, 'Exams'],
  [3952, 1967, 'Agriculture'],
];
const Plan = memo(function Plan({ data }) {
  return (
    <g clipPath="url(#pu-perimeter)">
      <path d={ring(survey.boundary)} fill="#b8d199" />
      <path d={traces} fill="#d4e1b2" fillRule="evenodd" stroke="#a4bc83" strokeWidth="1" />
      <path d={survey.plazas.flat().map(ring).join('')} fill="#e2d7bb" fillRule="evenodd" />
      <path d={data.water.map(ring).join('')} fill="#428ba9" stroke="#428ba9" strokeWidth="3" />
      <path d={roads} stroke="#a8a898" strokeWidth="11" fill="none" />
      <path d={roads} stroke="#fff8e7" strokeWidth="8" fill="none" />
      <path d={paths} stroke="#fffbe8" strokeWidth="3.1" fill="none" />
      <path
        d={data.buildings.map(({ r }) => ring(r)).join('')}
        fill="#b88267"
        stroke="#9a674f"
        strokeWidth="1"
      />
      <path
        d={atlas.places.map(([, , p]) => ring(p)).join('')}
        fill="#774329"
        fillOpacity=".1"
        stroke="#7e644c"
        strokeWidth="1.25"
      />
      {survey.bridges.map((b) => (
        <path
          key={b.id}
          d={line(b.path.flatMap(([x, y]) => [x, y]))}
          stroke="#005e65"
          strokeWidth="7"
          fill="none"
        />
      ))}
    </g>
  );
});
export function CampusPlan({ extent, point, shown, visit, data }) {
  const [x, y, w, h] = extent;
  const r = w / 111;
  const annotations = [];
  for (const [a, b, label] of labels) {
    if (a < x + 7 * r || a > x + w - 7 * r || b < y + 4 * r || b > y + h - 3 * r) continue;
    if (shown.some(({ point: p }) => Math.hypot(a - p[0], b + p[1]) < r * 3)) continue;
    if (!annotations.some(([i, j]) => Math.abs(i - a) < r * 29 && Math.abs(j - b) < r * 6))
      annotations.push([a, b, label]);
  }
  return (
    <svg
      viewBox={extent.join(' ')}
      width="100%"
      style={{ display: 'block', background: '#e2ece7', aspectRatio: width / height }}
      aria-label="Campus plan with paths, buildings and canal crossings"
    >
      <defs>
        <clipPath id="pu-perimeter">
          <path d={ring(survey.boundary)} />
        </clipPath>
      </defs>
      <Plan data={data} />
      <path d={ring(survey.boundary)} fill="none" stroke="#215b4a" strokeWidth={Math.max(0.8, r * 0.42)} />
      <g
        fontWeight="700"
        fontSize={r * 4.25}
        textAnchor="middle"
        stroke="#fffae8"
        strokeWidth={r * 0.92}
        fill="#16463d"
        style={{ paintOrder: 'stroke' }}
      >
        {annotations.map(([a, b, label]) => (
          <text x={a} y={b} key={label}>
            {label}
          </text>
        ))}
      </g>
      {shown.map((d) => (
        <g
          key={d.name}
          onClick={(e) => {
            e.stopPropagation();
            visit(d);
          }}
          style={{ cursor: 'pointer' }}
        >
          <title>{d.name}</title>
          {d.outline && shown.length < 10 && (
            <path
              d={ring(d.outline)}
              stroke="#006e63"
              fill="#ffaa37"
              fillOpacity=".7"
              strokeWidth={r * 0.55}
            />
          )}
          <circle
            cx={d.point[0]}
            cy={-d.point[1]}
            r={shown.length > 10 ? r * 0.65 : r * 1.76}
            fill={d.post ? '#e39b2c' : '#006559'}
            stroke="white"
            strokeWidth={r * 0.32}
          />
        </g>
      ))}
      <circle
        cx={point[0] * width}
        cy={point[1] * height}
        r={r * 1.45}
        fill="#cd3444"
        stroke="white"
        strokeWidth={r * 0.5}
        pointerEvents="none"
      />
    </svg>
  );
}
