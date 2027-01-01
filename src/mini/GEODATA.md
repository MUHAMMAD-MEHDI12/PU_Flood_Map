# Campus wayfinding data

The campus plan uses the same local east and north metre grid as the miniature. The north coordinate is negative south of the grid origin. The SVG plan flips the north coordinate once. The 3D walk rotates the same grid around the original Gate 1 reference. The gate and its checkpoints move 15.4 m along the approach without moving the rest of campus.

## Inputs and alignment

* PU B.gpkg and poligon.gpkg declare EPSG 32243. After transformation to WGS84 and projection to the scene grid, a common displacement was visible against the existing Overture footprints. Both vector layers received an empirical translation of 17.88 m west and 4.74 m south, fitted by comparing labelled areas with building overlap. The adjustment is local to this scene. It does not establish survey accuracy.
* ROADS.gpkg declares EPSG 4326. Its 424 features split into 428 line parts. No polygon correction was applied to the roads. The plan draws these alignments, while the traffic simulation keeps the existing connected road graph. Additional paved areas use the footways, tracks and missing service segments, clipped to avoid existing roads, water and buildings.
* Location checks used the supplied campus photographs, satellite screenshots and previous on-site corrections. No screenshot imagery or private conversation was embedded. Existing OpenStreetMap and Overture attribution continues to apply.

## Building outlines

`scripts/apply_footprints.py` reads poligon.gpkg again and writes `src/mini/footprints.json`. Labelled polygons are treated as buildings or places and unlabelled ones as paths or green areas, following the surveyor's note. Solid Overture shells over the teaching blocks are replaced by the digitised wings with open courtyards. Shells in car parks are removed, and every wall is kept clear of the carriageway. Outlines carrying hand-made fronts are kept. Courtyards in Chemistry, Chemical Engineering and Hailey College, the drive in front of the Main Library and the drive past Electrical Engineering follow the satellite view.

The fronts of the School of Chemistry, Electrical Engineering and Hailey College follow photographs supplied by the owner. The College of Earth & Environmental Sciences is on its digitised footprint with an assumed front.

## Interpretation

The polygon file has 927 records, of which 245 are named. Two have empty geometry (630 and 637). The 681 usable unnamed records have 690 parts. These are neutral ground in the plan. They provide no evidence of a building, a public walking route or access rights. The plan retains 242 named outlines. The long strip named Geography (168) is excluded in favour of the department footprint (650). The conflicting mosque polygon (240) is excluded at the previously identified Examination Centre. The Examination Branch and Examination Halls have separate entries.

Directory entries combine the existing campus guide with named locations, aliases and viewpoints. Repeated parts of a site can share a destination. An approximation symbol flags several conflicts with older locations. Some viewpoints are inferred from nearby open ground and paths. They do not establish the position of a public door. Most shells retain their original identifiers so the custom façades, gates, classrooms and halls stay attached. Three additional low-rise shells are inferred from isolated labelled polygons 141, 154 and 413. Their heights and uses require field confirmation.

The four footbridge decks use road features 104, 129 (IBA Stop), 130 and 392. Stair turns follow the connecting step features with short joins at the ends. Deck height, widths, treads, structural details, students and vehicles are illustrative. The bridge action walks through the model. This is a campus orientation aid with no live access, accessibility or construction information.
