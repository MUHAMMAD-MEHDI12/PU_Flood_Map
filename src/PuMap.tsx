import { useEffect, useRef, useState } from 'react';
import { Map as MlMapClass, NavigationControl, Marker, type Map as MlMap, type StyleSpecification, type MapMouseEvent } from 'maplibre-gl';
import type { FeatureCollection, Feature, Polygon } from 'geojson';
import { asset } from './frames';

export interface MapLabel { lon: number; lat: number; text: string }

const WALLS = ['#f1e4cb', '#d99a74', '#a9bccd', '#e9cd86', '#cdbddb'];
const ROOFS = ['#b7aebf', '#a8614a', '#6f8296', '#b99a52', '#8f80a3'];
const GREENS = ['#7cc35a', '#8fd16b', '#6db64c', '#9ad877'];
const pick = (pal: string[]) => ['match', ['get', 'c'], 0, pal[0], 1, pal[1], 2, pal[2], 3, pal[3], pal[4]];

/** world polygon with a hole for PU: everything outside the campus is dimmed */
function outsideMask(pu: FeatureCollection): Feature {
  const g = pu.features[0].geometry as Polygon;
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]], g.coordinates[0].slice().reverse()] } };
}

export default function PuMap({
  canvas, coordinates, version, satellite, buildings3d, labels, onMap, onClickCell,
}: {
  canvas: HTMLCanvasElement;
  coordinates: [number, number][];
  version: number;
  satellite: boolean;
  buildings3d: boolean;
  labels: MapLabel[];
  onMap?: (m: MlMap, puBounds: [[number, number], [number, number]]) => void;
  onClickCell?: (lon: number, lat: number) => void;
}) {
  const el = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MlMap | null>(null);
  const [ready, setReady] = useState(false);
  const click = useRef(onClickCell);
  const live = useRef({ b3d: buildings3d });
  live.current = { b3d: buildings3d };
  click.current = onClickCell;

  useEffect(() => {
    if (!el.current) return;
    const style: StyleSpecification = {
      version: 8,
      sources: {
        sat: { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 19, attribution: 'Imagery: Esri, Maxar, Earthstar Geographics' },
      },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#e9eef3' } },
        { id: 'sat', type: 'raster', source: 'sat', layout: { visibility: 'none' } },
      ],
    };
    const m = new MlMapClass({
      container: el.current,
      style,
      bounds: [[coordinates[0][0], coordinates[2][1]], [coordinates[1][0], coordinates[0][1]]],
      fitBoundsOptions: { padding: 20 },
      pitch: 45,
      bearing: -20,
      maxPitch: 75,
      minZoom: 12,
      maxBounds: [[74.2, 31.43], [74.38, 31.56]],
      attributionControl: { compact: true },
      pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
    });
    m.addControl(new NavigationControl({ visualizePitch: true }), 'bottom-right');
    mapRef.current = m;
    (window as unknown as { __puMap?: MlMap }).__puMap = m;
    m.on('load', async () => {
      const get = (n: string) => fetch(asset(`data/layers/${n}.geojson`)).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      const treesP = get('trees');
      const [greens, parks, roads, bld, pu] = await Promise.all([get('greens'), get('parks'), get('roads'), get('buildings'),
        fetch(asset('data/pu_boundary.geojson')).then((r) => r.json())]);
      if (greens) { m.addSource('greens', { type: 'geojson', data: greens }); m.addLayer({ id: 'greens', type: 'fill', source: 'greens', paint: { 'fill-color': '#d3ebb5', 'fill-opacity': 0.9 } }); }
      if (parks) { m.addSource('parks', { type: 'geojson', data: parks, attribution: 'Parks: OpenStreetMap' }); m.addLayer({ id: 'parks', type: 'fill', source: 'parks', paint: { 'fill-color': '#bfe39a', 'fill-opacity': 0.9 } }); }
      if (roads) {
        m.addSource('roads', { type: 'geojson', data: roads, attribution: 'Roads: OpenStreetMap' });
        const w = (k: number) => ['interpolate', ['exponential', 1.6], ['zoom'], 13, ['match', ['get', 'hw'], ['primary', 'trunk', 'secondary'], 2.5 * k, 1.2 * k], 18, ['match', ['get', 'hw'], ['primary', 'trunk', 'secondary'], 26 * k, 12 * k]];
        m.addLayer({ id: 'roads-case', type: 'line', source: 'roads', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#b9ab90', 'line-width': w(1.25) as never } });
        m.addLayer({ id: 'roads-line', type: 'line', source: 'roads', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fdfbf6', 'line-width': w(1) as never } });
      }
      m.addSource('water', { type: 'canvas', canvas, coordinates, animate: false } as never);
      m.addLayer({ id: 'water', type: 'raster', source: 'water', paint: { 'raster-opacity': 0.9, 'raster-resampling': 'nearest', 'raster-fade-duration': 0 } });
      m.addSource('outside', { type: 'geojson', data: outsideMask(pu) });
      m.addLayer({ id: 'outside', type: 'fill', source: 'outside', paint: { 'fill-color': '#e9eef3', 'fill-opacity': 1 } });
      if (bld) {
        m.addSource('bld', { type: 'geojson', data: bld, attribution: 'Buildings: Overture Maps (Google Open Buildings, Microsoft, OpenStreetMap)' });
        m.addLayer({ id: 'buildings-flat', type: 'fill', source: 'bld', layout: { visibility: 'none' }, paint: { 'fill-color': pick(ROOFS) as never, 'fill-opacity': 0.95 } });
        m.addLayer({ id: 'buildings', type: 'fill-extrusion', source: 'bld', paint: { 'fill-extrusion-color': pick(WALLS) as never, 'fill-extrusion-height': ['coalesce', ['get', 'h'], 6], 'fill-extrusion-opacity': 0.96, 'fill-extrusion-vertical-gradient': true } });
        m.addLayer({ id: 'roofs', type: 'fill-extrusion', source: 'bld', minzoom: 15, paint: { 'fill-extrusion-color': pick(ROOFS) as never, 'fill-extrusion-base': ['coalesce', ['get', 'h'], 6], 'fill-extrusion-height': ['+', ['coalesce', ['get', 'h'], 6], 0.5], 'fill-extrusion-opacity': 1 } });
      }
      m.addSource('pu', { type: 'geojson', data: pu, attribution: 'PU boundary: supplied by the user' });
      m.addLayer({ id: 'pu-glow', type: 'line', source: 'pu', paint: { 'line-color': '#7dd3fc', 'line-width': 16, 'line-opacity': 0.35, 'line-blur': 8 } });
      m.addLayer({ id: 'pu-line', type: 'line', source: 'pu', paint: { 'line-color': '#e0f2fe', 'line-width': 3 } });
      // a low, light wall along the boundary: the campus reads as a raised model
      const wall = await fetch(asset('data/layers/pu_wall.geojson')).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (wall) {
        m.addSource('pu-wall', { type: 'geojson', data: wall });
        m.addLayer({ id: 'pu-wall', type: 'fill-extrusion', source: 'pu-wall', paint: { 'fill-extrusion-color': '#dbeafe', 'fill-extrusion-height': 9, 'fill-extrusion-opacity': 0.75, 'fill-extrusion-vertical-gradient': true } });
      }
      treesP.then((trees) => {
        if (!trees || !m.getStyle()) return;
        m.addSource('trees', { type: 'geojson', data: trees, attribution: 'Trees: ESA WorldCover 2021, OpenStreetMap' });
        m.addLayer({ id: 'trees', type: 'fill-extrusion', source: 'trees', minzoom: 14, filter: ['==', ['get', 'p'], 'c'], paint: { 'fill-extrusion-color': ['match', ['get', 'g'], 0, GREENS[0], 1, GREENS[1], 2, GREENS[2], GREENS[3]] as never, 'fill-extrusion-base': ['get', 'b'], 'fill-extrusion-height': ['get', 't'], 'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 14.6, 1] as never } }, 'buildings-flat');
        m.addLayer({ id: 'tree-trunks', type: 'fill-extrusion', source: 'trees', minzoom: 15.5, filter: ['==', ['get', 'p'], 't'], paint: { 'fill-extrusion-color': '#7a5b3d', 'fill-extrusion-base': ['get', 'b'], 'fill-extrusion-height': ['get', 't'] } }, 'buildings-flat');
        m.setLayoutProperty('trees', 'visibility', live.current.b3d ? 'visible' : 'none');
        m.setLayoutProperty('tree-trunks', 'visibility', live.current.b3d ? 'visible' : 'none');
      });
      m.on('click', (e: MapMouseEvent) => click.current?.(e.lngLat.lng, e.lngLat.lat));
      const ring = (pu.features[0].geometry as Polygon).coordinates[0];
      const xs = ring.map((c) => c[0]), ys = ring.map((c) => c[1]);
      const pb: [[number, number], [number, number]] = [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
      m.fitBounds(pb, { padding: 30, pitch: 45, bearing: -20, duration: 0 });
      onMap?.(m, pb);
      setReady(true);
    });
    return () => { m.remove(); mapRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = mapRef.current;
    if (!m || !ready) return;
    const src = m.getSource('water') as unknown as { setCoordinates?: (c: [number, number][]) => void } | undefined;
    src?.setCoordinates?.(coordinates);
  }, [coordinates, ready]);

  // upload the water canvas for a moment after it changes
  const timer = useRef(0);
  useEffect(() => {
    const m = mapRef.current;
    if (!m || !ready) return;
    const src = m.getSource('water') as unknown as { play?: () => void; pause?: () => void } | undefined;
    if (src?.play && src.pause) {
      src.play();
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => src.pause?.(), 250);
    }
    m.triggerRepaint();
  }, [version, ready]);

  useEffect(() => {
    const m = mapRef.current;
    if (!m || !ready) return;
    m.setLayoutProperty('sat', 'visibility', satellite ? 'visible' : 'none');
    for (const id of ['greens', 'parks', 'roads-case', 'roads-line']) if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', satellite ? 'none' : 'visible');
    for (const id of ['buildings', 'roofs', 'trees', 'tree-trunks']) if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', buildings3d ? 'visible' : 'none');
    if (m.getLayer('buildings-flat')) m.setLayoutProperty('buildings-flat', 'visibility', buildings3d || satellite ? 'none' : 'visible');
  }, [satellite, buildings3d, ready]);

  // labels as small HTML markers
  const markers = useRef<Marker[]>([]);
  useEffect(() => {
    const m = mapRef.current;
    if (!m || !ready) return;
    markers.current.forEach((x) => x.remove());
    markers.current = labels.map((l) => {
      const d = document.createElement('div');
      d.className = 'flex flex-col items-center pointer-events-none';
      d.innerHTML = `<span class="rounded bg-white/95 px-1.5 py-0.5 text-[10px] font-medium text-slate-800 shadow whitespace-nowrap">${l.text}</span><span class="mt-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-700 shadow"></span>`;
      return new Marker({ element: d, anchor: 'bottom' }).setLngLat([l.lon, l.lat]).addTo(m);
    });
  }, [labels, ready]);

  return <div ref={el} className="absolute inset-0" />;
}
