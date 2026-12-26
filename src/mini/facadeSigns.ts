import * as THREE from 'three';
import type { SceneData } from './engine';

// Names © OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright).
// Each sign belongs to a clockwise Overture wall. The last pair guards against
// attaching a name to another building if the scene is subsequently regenerated.
type Plaque = [osm: string, text: string, building: number, wall: number,
  fraction: number, width: number, east: number, north: number];
const plaques: Plaque[] = [
  ['node/526681860', 'Department of Geography', 1454, 0, .2344, 12, 5049.78, -1204.54],
  ['way/352417746', 'Department of Space Science', 498, 5, .5, 14, 3564.55, -2072.2],
  ['way/380521517', 'Centre for Clinical Psychology', 786, 0, .5, 15.6, 3550.6, -2695.95],
  ['relation/16674917', 'Institute of Administrative Sciences', 618, 31, .5, 16, 4041.2, -2011.4],
  ['node/6369748585', 'Institute of Quality and|Technology Management', 1392, 5, .7681, 16, 4313.5, -1840.54],
  ['node/4262475390', 'Centre for Undergraduate Studies', 1445, 2, .3694, 16, 4791.09, -1177.13],
  ['way/404877336', 'IBA, Punjab University', 861, 7, .5, 11.4, 4105.9, -2179.8],
  ['way/1222349907', 'IBA, Punjab University', 868, 1, .5, 11.4, 4166.4, -2134.2],
  ['node/4772160621', 'Punjab University College of|Information Technology', 79, 11, .5, 10.3, 936.3, -3792.25],
  ['way/359823763', 'Islamic Center', 775, 0, .5, 9, 3771.7, -2472.75],
  ['node/526686824', 'Main Library', 1380, 4, .5, 9, 4829.55, -1512.5],
  ['node/4338127891', 'Punjab University Examination Halls', 290, 17, .4163, 16, 3687.78, -818.71],
  ['node/526681253', 'Faisal Auditorium', 1472, 27, .5, 9, 5065.85, -1024],
  ['node/526681507', 'PU Health Center', 1713, 3, .2701, 9, 5323.86, -1144.76],
  ['way/352384953', 'Information Cell', 1319, 3, .5, 9, 5034.1, -939.95],
];

// Exclude crowns near the lettering, including ones rooted behind the wall.
export function clearOfSigns(x: number, y: number, radius: number) {
  for (const plaque of plaques) {
    const dx = x - plaque[6], dy = y - plaque[7];
    const limit = plaque[5] / 2 + 1.3 * Math.min(5, radius);
    if (dx * dx + dy * dy < limit * limit) return false;
  }
  return true;
}

function enamel(text: string, width: number, height: number) {
  const canvas = document.createElement('canvas');
  const w = canvas.width = 1024, h = canvas.height = Math.round(w * height / width);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#165388';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e9f1ed';
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, w - 12, h - 12);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  const lines = text.split('|');
  ctx.font = 'bold ' + Math.floor(h * .62 / lines.length) + 'px Arial, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, w / 2, h * (.52 + (i - (lines.length - 1) / 2) * .38), w - 64));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map });
}

export function addFacadeSigns(scene: THREE.Scene, data: SceneData,
  world: (east: number, north: number, height: number) => THREE.Vector3,
  terrain?: (east: number, north: number) => number) {
  const signs: THREE.Mesh[] = [];
  for (const [osm, text, id, wall, t, width, east, north] of plaques) {
    // These entrances have their own architectural lettering.
    if ([1445, 1472, 498, 861, 868, 290].includes(id)) continue;
    const ring = data.buildings[id]?.r, i = wall * 2;
    if (!ring || i >= ring.length) continue;
    const j = (i + 2) % ring.length;
    const dx = ring[j] - ring[i], dy = ring[j + 1] - ring[i + 1], length = Math.hypot(dx, dy);
    const x = ring[i] + t * dx, y = ring[i + 1] + t * dy;
    if (Math.hypot(x - east, y - north) > .5 || length * Math.min(t, 1 - t) < width / 2) continue;
    let base = 0;
    if (terrain) {
      base = Infinity;
      for (let k = 0; k < ring.length; k += 2) base = Math.min(base, terrain(ring[k], ring[k + 1]));
    }
    const height = text.includes('|') ? 1.68 : 1.42;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), enamel(text, width, height));
    const origin = world(x, y, base + 4.22);
    const normal = world(x - dy / length, y + dx / length, base + 4.22).sub(origin);
    mesh.position.copy(origin).addScaledVector(normal, terrain ? .1 : .46);
    mesh.rotation.y = Math.atan2(normal.x, normal.z);
    mesh.name = 'OSM ' + osm;
    scene.add(mesh);
    signs.push(mesh);
  }
  return signs;
}
