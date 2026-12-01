# PU in Miniature

A 3D miniature map of the **University of the Punjab** campus, Lahore, by day and by night.
Live: https://muhammad-mehdi12.github.io/PU_Flood_Map/

- Tilted orthographic view with a tilt-shift blur, the campus standing on a slab like a table model.
- Ground: GEM-15 terrain and ESA WorldCover land cover in a stylised palette; roads and the Lahore Branch Canal from OpenStreetMap.
- Buildings: Overture Maps footprints. **Heights are assumed** from footprint size (display only).
- Trees from WorldCover tree cover and OSM (sizes assumed), swaying in the wind.
- Night: street lights along the roads, lamps by the canal and in the lawns, flood lights at large buildings,
  lit windows and car headlights. Light positions are illustrative, not a survey of real lamps.
- Illustrative traffic (left-hand, one-way roads kept) and birds.

Scene data: `scripts/build_miniature.py` → `public/data/mini/`. Page: `src/mini/` (three.js).

## Run it

```bash
npm install
npm run dev
```

## Earlier work in this repository

This repository first held a rain-flood model of PU (4 m local-inertial model and a flood dashboard).
The site now shows the map only. The model code is still here (`scripts/run.ts`, `scripts/prepare_inputs.py`,
`src/sim/`, `model/`), and the dashboard is in the git history (commit 0cdd042) if it is needed again.
