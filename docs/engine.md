# The engine (`src/engine/`)

## Space and drawing

- World units are metres: x runs to the screen's lower right, y to the lower left, z up. Screen ("design") space is
  `X = (x − y)·cos 30°`, `Y = (x + y)/2 − z` (`core.ts`); the camera scales design units to pixels.
- Everything that stands up has a world bounding box. `sort.ts` orders overlapping boxes back to front by the axis
  that separates them. Keep boxes tight; a box that overlaps another in all three axes sorts unpredictably.
- `Mat` (in `core.ts`) is a matte material shaded from one key light. Colours come from the palettes in
  `palette.ts` (light and night); add a palette entry rather than writing a colour into a drawing function.
- A theme change keeps the scene as it stands: `morphPalette` turns the palette into the other theme's in place
  (materials, colour lists and values), and the scene re-bakes its bitmaps. So read colours from the palette or a
  `Mat` when drawing, never copy one out at build time (a `Mat`'s `.right`, `pal.tyre`, a colour worked out from
  `pal.night`): it would keep the old theme. Where a colour must be worked out once (people's clothes, a vehicle's
  lamp slots) redo it when `pal.generation` moves on (`Walker.recolor`, `recolor` in `traffic/vehicleItem.ts`). Box edges take
  `CLAY_EDGE`, which `edgeColor` resolves by theme.
- Vehicles: the SUV (every car on the road and in the car parks), the pickup, the robotaxi pod and van, the roadster
  and the semi. A semi with the role `carrier` pulls an open two-deck car carrier instead of a box
  (`traffic/carrierMesh.ts`: its frame, the deck slots and the cars it carries, `LOADS`). Colours: `pal.paints` holds only the SUV's (white, silver, graphite, black); the cars on a carrier are
  only white or silver (`carrierPaint`); the pickup is always silver (`traffic/paints.ts`, applied by `traffic.add`); the robotaxis are gold (`pal.gold`).
- Static scenery is baked once per size into device-pixel-aligned bitmaps (`BoxItem`, `FnItem.still()` in
  `statics.ts`); only `.live()` overlays (LEDs, status lights) draw every frame. The ground, roads and static shadows
  are one cached layer (`Scene.renderGround`, `world/groundPlan.ts`).
- Night lighting: window bloom (`details.ts` `windowGlow`), light spilling onto the ground in front of lit facades
  (`windowSpill`, faces listed in `world/groundPlan.ts` `litFaces` and `world/outskirts.ts`), and headlights / tail
  lights (`lights.ts`: a full-width light bar glows along its whole length, and a low beam is one soft fan of light,
  drawn once as an image and laid on the road along each vehicle's heading, clipped out of the shadows that the
  vehicles standing in it cast away from the lamp, `beamShadows.ts`). The road pass runs after the moving shadows
  and before anything standing, so a vehicle's own body covers its beams.
- Tall `BoxItem`s become shadow casters automatically (`world/world.ts` end, `shade.ts`): objects in their shadow
  are tinted.

## Where things are

Every file stays under 300 lines; split by responsibility when one grows past that.

- `world/` the layout. `world.ts` builds it all in a fixed order (everything draws from one seeded random stream, so
  moving a call changes the scene): `roads.ts` zones and through traffic, `buildings.ts` the factory (with
  `plaza.ts`, its front: the roof terrace over the entrance, spanning 80% of the factory's front, with a green roof,
  tables and benches, two Optimus robots walking about (on a random stream of their own) and a glass pavilion under
  a pale pointed roof plate, and the plaza's LED-edged planters (`ledPlanters`), `solarRows.ts`, the solar panels on every building
  roof in rows tilted at 45°, stopping short of the terrace on the factory's, and `lettering.ts`, its opt-in
  lettering), dock wing, pavilion, home and construction site, `streetLife.ts` trees, lamps, benches, the pocket
  park and people standing about, `walkways.ts` the walkway graph, `groundPlan.ts` the cached ground layer,
  `chargers.ts` the yard's chargers (posts and glowing cable in `../charging.ts`), `entrance.ts` the factory's main
  entrance (a V-shaped recess drawn as part of the face it is cut into, clipped to the opening so it needs no sort
  item, and the pillars in its mouth), `outskirts.ts` what lies beyond the classic frame for wide views (factory
  wing, staff car park, second compute platform, carrier depot's ground, charging hub, staff park), `eastSide.ts` the east road
  past the staff park (x 142–150, a junction of its own with the street, zebras 6 m either side, its own through
  traffic on a random stream of its own) and the office and second charging hub beyond it, `staffPark.ts` more life in the staff park (a pond whose
  fountain and ripples are redrawn every frame, a pergola with staff at lunch, people
  strolling round the pond, more trees), also on a random stream of its own, a grove at its north end, the park's path going round its east side, and `southLawn.ts` the café south of
  the street (a kiosk whose door is a walkway portal, tables with staff at them) round `lake.ts`'s lake with rocks on
  its shores and in the water (`pal.rock`), drawn as it once lay in the staff park and placed turned and drawn out
  (`PARK_LAKE`), with benches on its shores and
  trees; `northBelt.ts` a lawn with rows of trees and a path along y −47 north of the yard, the Megapacks and the
  staff park, from the avenue's pavements out past the top-left edge and to the east road; `stuntPad.ts` an Easter egg in a clearing of the north belt north of the Megapacks: three roadsters take turns
  for a ring of Optimus, each with its own trick (a spin, a barrel roll or a corkscrew): every 20 s the last drives off
  the circle to a free spot and the next reverses on (its jets drawn with
  `drawJets` on a vehicle-shaped object; the pad and its driveway off the avenue are part of the road outline,
  `padRoad`, so they are kerbed as one with rounded corners, and `padMarks` paints its circles after the roads), `parkLamps.ts` low lamps along the park paths that glow at night and paint
  pools of light into the ground layer; `launchSite.ts`, with the `spaceport` option, the launch site that takes the
  place of the staff park, the stunt pad, the carrier depot, the second compute hall, the pavilion (moved onto the test
  track's infield, `pavilion` in `buildings.ts`), the charging hub off the avenue, and the east road north of the street with the office and hub beyond it (the builders
  of those take the option and skip their part), on a random stream of its own: three pads in a row, each a launch and
  a landing pad, inside a ring road and fence, four lightning towers with red beacons (`lightningTower.ts`, the beacon a live overlay), the water tower; `rocketFactory.ts` the glass tunnels (`glassTunnel` in `glassHall.ts`) and the
  opaque rocket factory they lead into (a ribbed assembly hall with roll-up doors and a glass ribbon, a high bay
  behind), and the Optimus robots that tend the site; `coast.ts` the sand and scrub round the site and the beach and
  sea past the third pad, north of the street (its surf, swash and glints drawn every frame through the world's
  `surface` pass, which the scene runs over the cached ground before the shadows; only the launch site has one);
  `launchExtras.ts` the water tower's sphere; what moves there is `activities/launches.ts`. With or without the site,
  at the edges of wide views: `testTrack.ts` a roadster test track in the west field, its ends off the view, with a
  flip zone and a test garage on its infield (or the pavilion, with the site; its roadsters, scripted, lapping and
  flipping in `trackCars.ts`), `megapackFarm.ts` a Megapack farm and substation south of the construction site, `diner.ts` a mini Tesla Diner with a terrace by the factory road (the building, glass ground floor to crown, drawn in `dinerDrum.ts`, and the people inside its glass in `dinerInside.ts`, drawn from the ground floor's live overlay like the dock's storeroom) and `dinerParking.ts` its car park, and `loopTunnel.ts` a Loop tunnel for the staff car park's service road (a
  car reaching past the portal's face is drawn clipped to what the portal leaves in sight, through `Traffic.wrap`, and
  sorted as if just in front of it; once all of it is out of sight it isn't drawn, through `Traffic.hidden`); `farWest.ts` a second
  staff car park west of the service road (every car stays, so it needs no routes) with someone walking between the
  cars, and lawns with trees west of the factory and south of both car parks. Ground hooks: `groundPainter` takes painters to run with the pads (`more`) and on top of the lawns
  (`onLawns`).
- `blocks.ts` builders used in both: `rackPlatform` (server racks with the glowing edge, each platform under a glass
  hall from `world/glassHall.ts`, the one by the factory the dock wing grown out in glass, its face open to it so
  the storeroom inside shows (`world/dockInterior.ts`, which also draws the open garage by the docks the yard robots
  load from; both drawn on the wing's face clipped to their openings, like the entrance): thin wall and roof items
  outside the racks' boxes, so the sort always knows the racks are inside) and `megapacks`; `details.ts` windows,
  glass, solar roofs.
- `activities/` the scripted scenes, one per file (truck yard, the north yard's car carriers (`carrierYard.ts`, on a
  random stream of its own, with the service roads' paving), the carrier depot east of the avenue (`carrierDepot.ts`,
  on a random stream of its own; its chargers are `world/chargers.ts`'s, set up in `world.ts`), loading bay, charging lot, robotaxi stop, crane, dog
  walk, loopers, the roadster) on the shared `activity.ts`; `stallLot.ts` car parks whose cars come and go.
- `traffic/` vehicles and the traffic model: `zone.ts` reservations, `legs.ts` a trip's legs and their zones,
  `vehicle.ts` driving, `sense.ts` what a vehicle brakes for, `meshes.ts` and `vehicleItem.ts` how vehicles look
  (`bodyKit.ts` smooth bodies built from slices, used by `suvMesh.ts`, `podMesh.ts` (the robotaxi) and
  `tractorMesh.ts`, the semi's cab; `wheels.ts` the round wheels every vehicle stands on; `doors.ts` the robotaxis'
  doors), `hop.ts` the roadster's flight (a vehicle's `z` and `roll`), `exhaust.ts` its jets and the smoke puffs
  (each puff its own small sort item), `traffic.ts` all of it together.
- `people/` `walker.ts` a person or robot following steps, `figure.ts` how they are drawn, `crowd.ts` the walkway
  graph and the crowd that wanders it.
- `rocket/` the Falcon 9 at half scale and what handles it, for the launch site (the `spaceport` option):
  `falconMesh.ts` the full stack, the booster alone and its head alone (second stage and fairing), built from 16-sided frustums; `legsFins.ts` the four landing
  legs (on the diagonals) and four grid fins, a mesh each per deploy step, cached; `rocketItem.ts` `drawFalcon`, which
  poses it standing, tipped or lying (a mesh roll about its base) and draws the legs and fins on the camera's side
  after the body, `growBox` and `aboutHinge` (where the base goes as the strongback turns it); `strongback.ts` the
  lattice arm, built in the rocket's frame so it is drawn in the same pose, and the transporter it rides on;
  `hangar.ts` the roll-up doors and `clipToDoor`, which draws something half through a door in front of the building
  but only through the opening (the rockets going into and out of the factory); `plume.ts` the flame, drawn before the rocket from inside its skirt so the skirt's
  round edge makes its top, and its glow at night. The dev lab shows the model sheet at
  `?gallery=rocket`.
- `draw.ts` boxes and faces (`onWall` for an upright face at any angle), `mesh.ts` convex meshes (a mesh's `under`,
  such as the SUV's wheels, is drawn just before it, and of its `sides`, such as the robotaxi's flush wheels, the
  one facing the camera after it and the other before; drawn at a height, and optionally rolled about their length
  axis, which reorders their parts so a body upside down still stacks right), `ground.ts` shadows and ground shapes,
  `lights.ts` night road lighting.
- `scene.ts` frame loop and baking; `frame.ts` options and framing. `FRAME` is the classic 121.2 × 65 view; `WIDE`
  lets a box wider than that show up to 210 m across in `cover` mode. `WORLD` is the area the town is built to fill
  (screen X ±150 m, Y −5…100 m): a `zoom` below 1 stops where a view would show past it, and everything that comes
  and goes starts and ends outside it (`inWorld` tests a point). `contain` shows the whole height, so anything
  placed within about ±105 m (screen X) of the centre is seen in a 3.2 : 1 banner.

## Adding something to the world

- Check it against everything that moves through that spot: trucks' trailers sweep far wider than their lanes (see
  `docs/simulation.md`), and people walk walkway edges with an offset of up to 0.75 m.
- Look at it at the classic shape, at 1630 × 520 with `cover`, and at 2000 × 631 with `contain`, in both themes.
