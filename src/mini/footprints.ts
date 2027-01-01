import type { SceneData } from './engine';
import { STYLE } from './footprintStyle';
import fit from './footprints.json';

// Corrections from the owner's GeoPackages (scripts/apply_footprints.py):
// courtyards, thin teaching wings, cleared car parks and clear carriageways.
const gone = new Set<number>([...fit.drop,
  1463, 1464, 1465, // rooms on the Solid State Physics lawn and its bike park
  591, 646, // sheds in front of Administrative Sciences and Polymer Engineering
  1511, 1512, // the pool block and stand, modelled in walk/pool.js
  446, 460, 461, 465, 1090, 1180, 1181, 1328, 1334, 1345]); // the club's street front, in walk/club.js
// Storey heights read from the owner's photographs (metres).
export const tall: Record<number, number> = { 1378: 7.2, 586: 5.4, 505: 7.4, 443: 4, 464: 4 };
const named: [RegExp, number][] = [[/Solid State/, 4.2], [/Administrative/, 7.6], [/English/, 4.8], [/Social & Cult|Criminology|Sociology/, 7.8], [/Mountain/, 6], [/Polymer/, 5.2], [/Energy/, 12.8]];
const outlines: Record<string, number[]> = { ...fit.replace,
  // The teaching block ends where the single-storey Solid State centre begins.
  1467: [5009.3, -1297.4, 5014.4, -1291.1, 5030.4, -1304.1, 4984.7, -1361.1, 4973.2, -1352, 4966, -1360.9, 4977.7, -1370.2, 4947.5, -1407.6, 4931.9, -1394, 4939.8, -1383.7, 4929.6, -1375.6, 4945.4, -1356.2, 4950.8, -1360.6, 4954.6, -1355.8, 4950, -1352.2, 4963.8, -1334.8, 4974.4, -1343.3, 4994.5, -1318, 4982.1, -1308.1, 4998.1, -1288.3] };
export const fitBuilding = (b: SceneData['buildings'][number], id: number) => ({ ...b, h: tall[id] ?? b.h, c: id === 505 ? 1 : b.c, r: outlines[id] ?? b.r, gone: gone.has(id) });
// Opened in 2023, after the mapping: the position is an estimate.
const fresh = [{ r: [3763.4, -1837.3, 3738.6, -1868.7, 3721.4, -1855, 3746.2, -1823.7], h: 12.8, c: 2, n: 'Institute of Energy & Environmental Engineering' }];
export const fittedBuildings = [...fit.add, ...fresh].map(({ r, h, c, n }) => ({ r, c: /English|Social & Cult|Criminology|Sociology/.test(n) ? 1 : c, n, h: named.find(([k]) => k.test(n))?.[1] ?? (STYLE.test(n) ? h : Math.min(3, Math.max(1, Math.round(h / 3.6))) * 3.6) }));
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
