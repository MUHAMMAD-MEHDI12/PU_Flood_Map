# Punjab University Rain-Flood Map (demo)

Where rain water runs and collects on the University of the Punjab campus, Lahore.

**DEMO – Uncalibrated, not for decisions or emergency use.**

## What it does

- Rain falls **only inside the PU boundary** (`public/data/pu_boundary.geojson`), for 7 storms:
  4 design storms from the PMD Jail Road IDF study (1 in 2, 10, 25 and 50 years) and the project scenarios S1–S3.
- A 2D shallow-water model (local-inertial form, the LISFLOOD-FP scheme of Bates et al. 2010, own TypeScript code)
  moves the water over the ground on a **~4 m grid** (Web-Mercator zoom 15) covering the campus plus a 300 m margin.
- Terrain: GEM-15 DTM (15 m, Google, CC-BY 4.0), interpolated to the 4 m grid.
- Buildings (Overture Maps) are blocks 3 m high in the model, so water flows around them.
- Rain losses: ESA WorldCover land cover + SoilGrids soil group → NRCS curve numbers.
- **Not modelled:** drains, sewers, pumps, canal inflow, water from outside PU.

The website shows water depth or ARR 2019 hazard every moment of the storm, where water collects,
the biggest pools, and a click-anywhere depth readout. Every input is labelled Real / Estimated / Assumed / Dummy in *About data*.

## Your rain

The *Your rain* tab runs the same solver in the browser (a web worker) on an 8 m copy of the model
(`public/data/model8/`, made by `scripts/clip_and_coarse.py`): choose the rain depth, duration, how long to
watch afterwards, and a steady or peaked pattern. Results stay in the browser.

## Run it

```bash
npm install
npx tsx scripts/run.ts S1      # one storm  → public/data/storms/S1/
npm run dev
```

On GitHub, **Actions → PU storm simulations → Run workflow** runs all storms in parallel (results go to
`storm-<id>` branches), then **Build and deploy to GitHub Pages** publishes the site.

`scripts/prepare_inputs.py` rebuilt the model inputs in `model/` and the map layers in `public/data/layers/`
from the Lahore Flood Portal's data (terrain tiles, WorldCover, PMTiles layers).

## 3D miniature

`miniature.html` shows the campus as a tilted 3D model (three.js): stylised ground from WorldCover and OSM, Overture buildings with **assumed** display heights, trees, the Lahore Branch Canal, illustrative traffic and birds, a tilt-shift blur, and the flood model water on its own 4 m grid. Scene data: `scripts/build_miniature.py` → `public/data/mini/`.
