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


## Campus walk

The opening aerial map is unchanged in scope. Select **Campus walk** for an
interactive ground-level interpretation. Use WASD or the arrows, Shift to run
or boost, B to switch between walking and a scooter, V to change camera,
R to change the weather, P to pause and Esc to return to the map. Drag to
look, use the wheel to adjust distance, or double-click a ground point for a
short walk. Select the circular minimap to jump to a location across campus. Touch devices have a joystick, drag and double-tap. The café and administration
interiors are illustrative fit-outs within the mapped footprints. Their doors
and furniture are approximations. Other buildings are exterior models.
The music button toggles the instrumental loop generated with OpenAI Sound.

## Department finder

Use **Find department** on the whole map or **Find dept.** while walking.
The directory covers 13 academic and campus destinations. Pick a result to
highlight its building. **Gate 1 route** displays a suggested approach.
**Walk here** places the player near the building. Select the circular
minimap to travel elsewhere.

Source points in `src/mini/destinations.ts` are linked individually. These
include OpenStreetMap via Mapcarta, the Rentech academic listings and
WorldPlaces. The entrance is an approximate placement on the western
approach based on the [PU guide map](https://pu.edu.pk/document/fstudents/5AFC382Bd01.pdf)
and the supplied Gate 1 photograph. The walk uses a flat metre grid and the
same Overture footprint rings as the aerial model. The two café records
overlap in the source data and share one entrance. Names refer to a mapped
location or wing and can span part of a shared building.

Suggested approaches were generated on a one-metre cost grid using the
scene's roads, building polygons, tree positions, water and boundary.
They favour roads. Some connections cross open ground. The routes end near
the buildings, with lengths rounded to 10 m. They have not been field checked.
Check signs on campus for access restrictions and entrances. Revalidate the
footprint indices and routes whenever scene.json changes.

Walk modules load on demand. The aerial renderer waits while this mode is
open. Nearby geometry is batched, with a shorter view distance and no live
shadow maps on low-power devices. Lightning is suppressed for reduced motion.
