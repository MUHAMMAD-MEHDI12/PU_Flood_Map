import type { SceneData } from './engine';
import { STYLE } from './footprintStyle';
import fit from './footprints.json';

// Corrections from the owner's GeoPackages (scripts/apply_footprints.py):
// courtyards, thin teaching wings, cleared car parks and clear carriageways.
const gone = new Set<number>(fit.drop);
const outlines = fit.replace as Record<string, number[]>;
export const fitBuilding = (b: SceneData['buildings'][number], id: number) => ({ ...b, h: id === 1378 ? 7.2 : b.h, r: outlines[id] ?? b.r, gone: gone.has(id) });
export const fittedBuildings = fit.add.map(({ r, h, c, n }) => ({ r, c, n, h: STYLE.test(n) ? h : Math.min(3, Math.max(1, Math.round(h / 3.6))) * 3.6 }));
export const courtyardTrees = fit.trees as [number, number, number][];
export const ironFences = fit.iron;

// Drives seen on the satellite view and in the polygons but missing from the
// road file: in front of the Main Library and past Electrical Engineering.
// They carry visitors, not the traffic simulation.
const drives = [
  [4786, -1403, 4768, -1424, 4745, -1441, 4733, -1458, 4719, -1487, 4702, -1520],
  // Into the IBA compound and round to the Business Incubation Center.
  [4291, -2149.3, 4282, -2158.5, 4258, -2183, 4247.5, -2202.5, 4193, -2255.5, 4187, -2256, 4143, -2211, 4131, -2222],
  [4716.6, -1368, 4706.5, -1381.5, 4684.6, -1409.5, 4666, -1431],
];
const narrow = fit.narrow as Record<string, number>;
export function fitRoads(roads: SceneData['roads']): SceneData['roads'] {
  return roads
    .map((e, i) => (narrow[i] === undefined ? e : { ...e, w: narrow[i], quiet: narrow[i] < 2.2 }))
    .concat(drives.map((p, i) => ({ a: 'drive' + i, b: 'end' + i, c: 6, o: 0, l: 0, n: 1, t: 0, p, quiet: true }) as SceneData['roads'][number]));
}
