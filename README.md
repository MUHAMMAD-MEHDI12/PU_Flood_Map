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

Choose **Walk** or **Cycle** from the whole-campus map to start at Gate 1.
Use the joystick on touchscreens or WASD / arrow keys on a keyboard. On a
bicycle, W pedals forward, S backs up slowly, and A and D steer. Hold Shift
for a faster pace. The speed display shows simulated movement in km/h.
Switch between walking (F), cycling (B) and riding a scooter (T).
The player dismounts automatically indoors.

Press V to change camera, R to change the weather, P to pause and Esc to
return to the map. Double-click a ground point for a short trip. The camera
follows your direction of travel. Drag to look around. Use the mouse wheel, pinch or **+** and **−**
to zoom. Press **0** or the framing button below the zoom controls to see
the entire campus boundary and your direction arrow. Press again to return
to the same spot. Select **Places** or the circular minimap to jump to a location across campus. Touch devices have a joystick, drag and double-tap. Visit History, Political Science, CHEP or Undergraduate Studies to enter a
**Classroom** or **Office**. Choose **Dining hall** at Main Cafeteria. Walk
through the doors or use the room shortcuts, then select **Outside** to
return to the street. The interiors, including Administration, are illustrative
and do not represent surveyed floor plans. Other buildings are exterior models.
Sound starts off. The music button toggles the instrumental loop generated with OpenAI Sound.

## Campus signs and roadside trees

Most names on building fronts come from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
under the ODbL. The source node, way or relation for each plaque is recorded
in `src/mini/facadeSigns.ts`. Append that identifier to `https://www.openstreetmap.org/`
to inspect the source. The plates are placed on exterior walls of the original
Overture models. Wall selection and lettering are illustrative. The plates
do not identify surveyed entrances or cover every department.

The same road clearance check runs for the miniature and the walk, including
the extra avenue trees at Gate 1. It uses the width of each surface road and
keeps trunks outside the pavement at bends and junctions. Original ground
imagery and building footprints are unchanged.

Walk modules load on demand. The aerial renderer waits while this mode is
open. Nearby geometry is batched, with a shorter view distance and no live
shadow maps on low-power devices. Lightning is suppressed for reduced motion.

## Details from campus footage

Gate 1 appears in the aerial model and in Campus walk. The metal gates,
signs, lane islands, lights, flags, inspection kiosks and planting are visual
approximations scaled to the existing entrance road. Brickwork, trees with
painted trunks and kerbs are styled from the campus videos. The footage
is not included in the site. The wet road effect uses a small reflection
texture only near Gate 1 when rain is active.

## Visiting the landmarks

In **Campus walk**, select the round map and choose a destination or tap an open
part of the map. Gate 1 opens for approaching players and traffic. Both canal
underpasses follow the original OSM tunnel links. Walk or ride down the ramps
from either end. The floor depth, ramp lengths and architectural details are
illustrative.

The blue auditorium bays, the IBA balcony, the Space Science portico and
residential hall arcades are modelled from campus photos. The source images
are not distributed. The original building rings and water polygons remain
in the scene. The mosque footprint includes its courtyard. Source matches
include OSM ways 319504949 (mosque), 323487820 (examination centre),
30968991 (Hostel Road), 404877336 and 1222349907 (IBA), and 352417746
(Space Science). The Agricultural Sciences label is an estimate on the
block beyond IAS using MPPL on the [university guide map](https://pu.edu.pk/document/fstudents/5AFC382Bd01.pdf).
Verify this entrance before using it for directions. Landmark indices in
`src/mini/landmarks.ts` refer to this scene version and must be rematched
if the Overture extract is replaced.

The Faisal Auditorium forecourt faces the flat blue elevation. The adjoining
brick wing represents the Institute of Education and Research. Main Cafeteria
and Habib Bank use OSM ways 352383728 and 352383718. History & Pakistan
Studies and Political Science share a mapped block. Their order follows the
campus references, with approximate door positions along the street.
Select **Department avenue** for a view along the median. The CHEP footprint
opposite Undergraduate Studies is estimated from the guide map. Photo
references informed the brick bays, open galleries and canopy. Main Cafeteria
and Habib Bank each use one single-storey shell, omitting overlapping outlines.
