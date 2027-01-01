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
Campus sounds start with the walk. The music button steps through two instrumental loops, then silence: *Breeze* (generated with OpenAI Sound) and *Evening garden* (synthesised for this project).

## Places added from the campus owner's list

`src/mini/walk/campusExtras.js`, `library.js` and `sports.js` hold these. Open
**Places** in the walk to jump to any of them.

- Brick boundary wall around the mapped campus perimeter, with pillars where roads pass through.
- Walls, tall trees and hedges on both canal roads, so the water is mostly hidden from the road.
- A level crossing above each underpass. The tunnel and the street above it are separate levels.
- PU Main Library: press **E** at the door to scan a card. Reading tables, stacks, readers and staff are inside.
- Library parking, the tree-lined road behind the library, and bike parking by Faisal Auditorium.
- Meezan Bank ATM and the low Undergraduate Centre gate.
- Business Incubation Center: walk through the front door to the hall and the GeoScape Analytics Lab (`lab.js`).
- Covered corridors through Geography, Geology, Physics, Mathematics, Archaeology, Arabic and Economics (`corridors.js`), on the walkways digitised in the GeoPackage.
- IBA compound railings, entrance gate and covered parking, the auditorium lawn with its hanging chain, and the Jamia Masjid court, portal and minaret (`precinct.js`).
- Department of Digital Media front, steel sheds on the mapped car parks, and raised tuff-tile footpaths with low railings beside the institutes.
- Chemical Engineering gate and the Faculty of Engineering, Sheikh Zayed Islamic Center, the Undergraduate main entrance and Boys Hostel 1 (`quarter.js`).
- Low railings wherever a department's ground meets a road, and a hedge with a two-foot railing left of the Gate 1 road.
- Jamia Masjid: shoes come off at the gate, riding stops there, and men make wudu and pray in rows.
- The university crest in the underpasses and on gates comes from an image supplied by the campus owner.
- Hostel Road, its avenue, zone signs and the gate of Halls 3, 4, 7 and 8 (`hostelRoad.js`), and the 815 m jogging track, hedge, covered stand and painted terrace at the sports grounds (`sports.js`), follow the owner's photographs of 1 January 2027. Distances along the track are estimates.
- STC shopping centre (`stc.js`): the 190 m covered walk, paved entrance, shops and seating opposite Boys Hostel 1. Shop names are illustrative.
- Campus roads cross over both underpasses. The covered length was extended past them.
- Cricket, hockey, football and rugby grounds beside Hostel Road, and two water tanks.

Ground centres follow satellite views. The ATM, gate and water tank positions come
from the owner's description or photos and are approximate. Interiors, people, matches and
the scoreboard are invented.

## Sound

Quiet footsteps, the bicycle, a breeze and birdsong are generated in the browser.
The speaker button mutes them.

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
include OSM ways 319504949 (mosque), 323487820 (Examination Halls),
30968991 (Hostel Road), and 352417746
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
Select **Department avenue** for a view along the median. CHEP is on footprint 1371, using the digitised department polygon. Photo
references informed the brick bays, open galleries and canopy. Main Cafeteria
and Habib Bank each use one single-storey shell, omitting overlapping outlines.

## Digitised locations and university transport

In **Walk → Places**, search for a name or choose a category. **University bus**
shows an illustrative lay-by near IBA Bus Stop. Traffic includes moving university
buses. The vehicle design uses the supplied photo. No timetable or route is implied.

The [GEOMEHDI12 campus map](https://huggingface.co/spaces/GEOMEHDI12/punjab_university_map/tree/ecc0969187633cf9b9533ff86e4edeb638614293)
supplied 49 named academic areas and labs, 7 mosques, 25 hostels, 4 libraries,
14 bus stops, 6 food locations, 3 bank/ATM points and 4 research sites.
The frozen snapshot in `src/mini/walk/directory.json` uses the same Web Mercator
pixel origin, zoom 15 and local metres as `scripts/build_miniature.py`.
The coordinates in `outline` are polygon exteriors. A polygon's `point` is an
interior reference. For CSV entries it is the supplied coordinate, including
the alternate longitude column for two cafés. The dots and highlighted minimap
use those data. The `view` field is an accessible approach. Stop signs use
`post` positions offset to the roadside. Known landmarks use hand-framed views.
A building ID indicates a spatial match covering at least half of a polygon,
with ambiguity where shells overlap or departments share a building.

The owner identified the former Information Cell position (1319) as the
Examination Centre. The separate Examination Halls remain at 290. The curved
unnamed polygon at 1367 is a tentative match for Biochemistry from the photos
and PU guide map. The existing Main Cafeteria stays by HBL. The separate
Student Teacher Centre café point requires verification. Mosque elevations,
building interiors, planting and sign placements are illustrative.

## Fifth review (January 2027)

- `src/mini/walk/west.js`: IBIT, Administrative Sciences, UBL, Zoological Museum, Energy & Environmental Engineering, Social & Cultural Studies, Chief Engineer, CIMR, Polymer & Textile, Botanical Garden gate, canal-road gate and the GSAL end of the incubation centre, from the owner's photographs.
- `src/mini/walk/pool.js` and `club.js`: the walled swimming pool and the University Club.
- `scripts/hostel_walls.py` draws a wall and gate round every hostel (`hostelWalls.json`).
- Estimated positions are marked "≈" in Places: Energy & Environmental Engineering, Chief Engineer and Population Studies.
