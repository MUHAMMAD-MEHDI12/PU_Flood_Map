import type { StormStats } from './frames';

type Label = 'Real' | 'Estimated' | 'Assumed' | 'Dummy';
const COLOR: Record<Label, string> = {
  Real: 'bg-emerald-100 text-emerald-800',
  Estimated: 'bg-sky-100 text-sky-800',
  Assumed: 'bg-amber-100 text-amber-800',
  Dummy: 'bg-slate-200 text-slate-700',
};

const ROWS: { input: string; label: Label; note: string }[] = [
  { input: 'PU boundary', label: 'Real', note: 'Boundary file supplied for this project (university_boundary.geojson). Rain falls only inside it.' },
  { input: 'Terrain: GEM-15 DTM (bare earth), 15 m', label: 'Real', note: 'Google GEM-15 "dtm" band (CC-BY 4.0), tilt-corrected against Copernicus GLO-30. Interpolated to the 4 m model grid: this adds no new terrain detail below 15 m.' },
  { input: 'Model grid, ~4 m', label: 'Assumed', note: 'Web-Mercator zoom-15 cells (about 4.1 m) over the campus plus a 300 m margin, so water can leave the campus.' },
  { input: 'Building footprints', label: 'Real', note: 'Overture Maps (Google Open Buildings, Microsoft, OpenStreetMap).' },
  { input: 'Buildings in the model (3 m high blocks)', label: 'Assumed', note: 'Water flows around buildings, not through them; rain on a roof runs off its edge. The 3 m block height is assumed.' },
  { input: 'Building heights on the map (6 m)', label: 'Assumed', note: 'Not measured; display only.' },
  { input: 'Land cover', label: 'Real', note: 'ESA WorldCover 2021, 10 m.' },
  { input: 'Soil group (HSG C)', label: 'Estimated', note: 'From ISRIC SoilGrids 250 m sand/clay (same as the Lahore portal).' },
  { input: 'Curve numbers and Manning\'s n', label: 'Estimated', note: 'NRCS TR-55 lookup by land cover and soil group; roofs and water shed all their rain.' },
  { input: 'Design storms (1 in 2, 10, 25, 50 years)', label: 'Estimated', note: 'Lahore IDF study, PMD Jail Road 1960-2014, Log-Pearson III (Ahmed & Ali 2016).' },
  { input: 'Storm shape (10-minute blocks)', label: 'Assumed', note: 'Alternating-block pattern from the same IDF curve.' },
  { input: 'Project scenarios S1, S2, S3', label: 'Assumed', note: '30 mm/2 h, 60 mm/4 h, 90 mm/6 h at a steady rate (project brief).' },
  { input: 'Drains, sewers, canal inflow', label: 'Assumed', note: 'Not modelled: no water is removed by drains or pumps, and no water comes in from the canal or from outside PU. Depths are an upper bound.' },
  { input: 'Flood depths, speeds, hazard, timings', label: 'Estimated', note: 'Model output (local-inertial 2D solver, Bates et al. 2010), uncalibrated: not checked against observed water on campus.' },
  { input: 'Hazard classes H1-H6', label: 'Real', note: 'Published thresholds, Australian Rainfall and Runoff 2019.' },
  { input: 'Roads, parks, light-green ground', label: 'Real', note: 'OpenStreetMap; ESA WorldCover tree/shrub/grass cover. Their colours are a display style.' },
  { input: 'Trees', label: 'Estimated', note: 'Positions from WorldCover tree cover and OSM; crown size and height are assumed. Not in the model.' },
  { input: 'Building colours and roofs', label: 'Dummy', note: 'Decoration only; colours mean nothing.' },
  { input: 'Ripples on moving water', label: 'Dummy', note: 'Decoration only, faster where the model water is faster. They never change where the water is or how deep it is.' },
  { input: 'Satellite imagery', label: 'Real', note: 'Esri World Imagery (not taken during these storms).' },
];

export default function AboutData({ stats }: { stats: StormStats | null }) {
  return (
    <div className="flex flex-col gap-1.5 overflow-auto text-[11px]">
      <p className="text-slate-600">Each input is labelled <b>Real</b> (measured/published data), <b>Estimated</b> (worked out from real data), <b>Assumed</b> (a choice made for this demo) or <b>Dummy</b> (decoration).</p>
      {ROWS.map((r) => (
        <div key={r.input} className="rounded border border-slate-100 p-1.5">
          <div className="flex items-center justify-between gap-2"><span className="font-medium text-slate-800">{r.input}</span><span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${COLOR[r.label]}`}>{r.label}</span></div>
          <div className="mt-0.5 text-slate-500">{r.note}</div>
        </div>
      ))}
      {stats && <p className="text-slate-500">This run: {stats.grid.nx} × {stats.grid.ny} cells of {stats.grid.dx_m} m; computed in {Math.round(stats.runtime_s / 60)} min.</p>}
      <p className="text-slate-500">Method: 2D shallow-water model, local-inertial form (the LISFLOOD-FP scheme), own TypeScript code.</p>
    </div>
  );
}
