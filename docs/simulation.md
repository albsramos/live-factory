# Traffic, people and the checks

## Vehicles

- Vehicles start and end their trips beyond the edges of every framing: outside the world box (`WORLD` in
  `frame.ts`: screen X from −150 to 150 m, Y from −5 to 100 m, where X = (x − y) · cos 30°, Y = (x + y) / 2 − z), by
  about 25 m, so nobody pops into view, however far a page zooms out (it stops at that box). The avenue runs from
  y = −120 to y = 175, the street east to x = 230 and south to y = 200, the staff car park's service road to y = 230.
  A spawn check (`traffic.clear`) tests the spawn point itself, so move it with the route. People walk in and out at
  portals just as far out, or at a building door; the robotaxi's passengers get in and out at the bay.
- A vehicle follows a list of legs; each leg is a filleted polyline (`Path.poly(points, radii)`, where `radii[i]` is
  the fillet at `points[i + 1]`). A leg can wait (`until`), dwell, reverse (`rev`) or ignore the vehicle ahead
  (`ghost`, only inside lots that a mutex keeps to one car).
- Vehicles brake for whatever body lies on their own path ahead (`senseAhead`, margin = own half width + 0.15 m).
  Two vehicles whose bodies come that close across lanes will each see the other and stop: keep a lane's swept
  area at least that far from opposing traffic.
- Zones (`traffic.zone`) are reserved before entering. A leg's zones that lie within a gap of each other (3.5 m, or
  a truck length for semis) are reserved together, all or nothing, and the vehicle queues in each zone it asks.
  Two consequences that have caused gridlocks:
  - never let a zone sit closer than 3.5 m to the junction on a car's path, or cars reserve the junction from far
    away and their queue entries block other movements;
  - a semi waiting for one zone holds a queue place in every zone of that group, so don't group a busy zone with the
    junction on a semi's leg. Split the leg instead.
- There are two junctions with the street, the avenue's (J, x 68–76) and the east road's (J2, x 142–150), each with
  its own signal phases. Through traffic on the east road comes from a spawner of its own (`spawner` in `roads.ts`),
  which keeps its own count.
- Don't block the junction: a car (not a semi) only reserves a group holding the junction when the road past it
  has room for its whole length, free of anything standing, braking or queueing there (`roomPast` in `legs.ts`,
  `roomOn` in `sense.ts`). Until its nose is in, it gives the junction back if that room fills up and it can still
  stop. Without this, westbound cars queueing back from the park corner stopped inside the junction while the bay
  semi, its trailer still holding the corner's zones, waited for that junction: a gridlock that the deadlock
  breaker (`stuckT` in `vehicle.ts`) ended by letting cars drive through each other.
- Don't enter a junction behind a semi: `roomPast` also refuses while any part of a semi lies on the car's path
  within 25 m past the junction's exit (`semiOn` in `sense.ts`), moving or not. Without it, westbound cars queued
  back from the bend where the bay truck's trailer swings across their turn south, one of them stopped inside the
  junction, and the bay truck, waiting at that junction behind a car turning across it, waited on it in turn: a loop
  of waits through a zone, which the deadlock breaker doesn't see (it follows vehicles, not zones). Two other fixes
  were tried and dropped: a semi-only zone over the bend (grouped with the merge, plaza and crosswalk zones beside
  it, it locked the whole corner) and holding the bay truck until the stretch was quiet (it cost truck runs, and a
  charging-lot car pulling out ahead of it still set the loop off).
- And don't let a car caught between the two wait on the semi: if a vehicle has got onto the avenue ahead of such a
  semi, between the zebra and the junction, the semi hands back the junction (if it lies past that vehicle and the semi
  can still stop short of it), stops short of it (of the first zone it still needs, not the group's start), and takes it again only once the vehicle is past (`reserveZones` in `legs.ts`).
  Otherwise the car waits for the junction the semi holds and the semi waits behind the car (check:sim, with the
  launch site's timing).
- Don't let a semi stand in a junction waiting for a zone past it: the yard's semis leaving south take the junction
  only together with the zebra 30 m beyond it (`groupGap` on their last leg, which widens the gap within which a
  leg's zones are reserved together). Without it, a semi stood in the junction waiting for that zebra while a
  northbound car stood on the zebra waiting for the junction, until the deadlock breaker let cars drive through each
  other (check:sim, a few runs in sixteen once the town's timing shifted).
- A vehicle keeps a zone until no part of its footprint (the box round its turned outline, plus 0.3 m) is in it, so
  a long trailer holds a crossing until it has fully passed, and lets go as soon as it has.
- Where two movements of one car park share a driveway, tag their legs (`tag: 'in'` / `'out'`, as `StallLot` does)
  and give the driveway's zone `keyOf = (_v, leg) => leg.tag ?? 'car'`, so a car turning in and one turning out
  take turns instead of swinging into each other.
- Only reservations taken when a leg starts count. If a vehicle's nose is already over a zone when its leg begins,
  it can't stop before it: end the previous leg earlier.
- Semis: the trailer cuts inside every turn, by metres. Before adding zones, crossings or props near a semi's route,
  find its swept area: run the simulation and record the semi's bodies (`v.bodies`) along the route, or replay the
  trailer (it trails the kingpin 9.6 m behind, see `updateTrailer`) along the path points.

- The truck yard: two docks and a charging bay (`activities/truckYard.ts`). A semi loads at a dock, then backs into
  the bay to charge, then leaves. One semi moves in the yard at a time (a mutex, which a leaving semi keeps until its
  cab is a few metres down the avenue and its trailer has followed it out); a second may come in and load while
  one charges, because neither one's sweep touches the other parked, and it waits at its dock until the bay is free.
  Each parking spot's charger, and the battery bank, stand on kerbed islands outside every sweep. After changing the yard, record
  the semis' bodies over 30 minutes and check that nothing fixed lies in them (the island, the platform, the batteries).

- The north yard (`activities/carrierYard.ts`): car carriers come down a service road at x 34 from the north,
  stop in one of two lanes (y −38.5 and −29.5) and leave north up a second road at x 62.5; neither touches the
  avenue. New cars are scripted, not traffic: they start behind the factory (hidden by it in every view), drive up
  the west side (x 32.5) and onto a ramp. One thing moves in the yard at a time (a mutex for carriers coming and
  going and the cars), and the south lane's carrier leaves only when the north lane is empty, since its trailer cuts
  the corner across the north lane's cab. The trailers cut deep into the corners north of the lanes, out to y −46 at
  x 38 and x 57 at the north belt's path: the paving, the zebra zones (`NB`, `NB2` in `world/roads.ts`) and their
  walkway nodes cover that, and the north belt keeps its trees and lamps out of it. Seven more full carriers stand
  parked side by side, facing north, y −26 to −7: two on the west side (x 37.2 and 41.6), between the cars' way up
  and the Megapacks and south of the entry turn's sweep, and a row of five north of the factory (x 11.6 to 28.4),
  west of the cars' way up and 3 m short of their way out from behind the factory. They are scenery, not traffic
  (`CarrierYard.park`); nothing that moves comes within 0.8 m of them.

- The carrier depot (`activities/carrierDepot.ts`), east of the avenue north of the second compute hall: four full
  carriers parked nose-in facing the avenue (noses at x 81, y −36 to −22.8), scenery rather than traffic, and a
  charging lane along the depot's north edge (y −41.8). About every two minutes a carrier comes down the avenue's
  southbound lane from off the top edge, drives 20 m past the lane and backs straight into it (the back-in replays a
  forward pull-out from the lane, left onto the southbound lane, with `backingTrack`; it stops 0.1 m short and charges on a leg of its own, since a reversing vehicle's
  zones are only let go on a later leg, its trailer leading), charges, then turns right onto
  the northbound lane and off north. Nothing reaches the depot from behind (north of it is the north belt's lawn),
  and one carrier is in the depot at a time. Before it backs up, it holds the southbound lane from y −44.8 to −20.3
  (taken by the leg down the avenue) and, taken together in that leg's `until`, the stretch of the northbound lane by the
  depot (y −45.3 to −34.3, a zone of its own, short so that a gap in the traffic comes soon) and the east pavement
  (`DC`) its trailer swings across: backing in sweeps the northbound lane from y −43.7 to −35.2 and
  the pavement from −43.7 to −36.2, and stays 4 m clear of the parked row's noses and 0.7 m of the lane's charger.
  Turning out, the trailer sweeps the pavement from y −64.6 to −39.9 and reaches x 81.1 at the north belt's path,
  which starts east of that (x 86). Walkers cross the whole stretch as one (`DC`, nodes at y −67.4 and −34.4). The
  lanes' stretches are `truckZone`s keyed `semi` only for legs tagged `depot`, so cars leave them to the carrier and
  any other semi passes as a car.

- The roadster (`activities/roadster.ts`, `traffic/hop.ts`): one every 30-45 s and one at a time, on the avenue's
  straight lanes, with a random stream of its own so the rest of the scene runs as before until it shows up. In its
  take-off stretch it lifts off once it is moving with room ahead, or standing in a queue (it hops over it). From
  take-off to touchdown
  it is `aloft`: it lets go of every zone it holds or queues for, marks those it has flown right over as done and
  reserves none, brakes for nothing, and nothing brakes for it above `ALOFT_Z` (`sense.ts`, the robotaxi stop). It
  cruises at 6.2 m, over a semi's trailer. It only comes down in its landing stretch, and only when nothing would be
  in its way down at any point of its descent (each vehicle carried on along its own route, both at its speed and
  pulling away, since one waiting below may set off as it flies over; a semi counts from higher up) and every zone it
  comes down in, or reaches within its stopping room, would let it in (`Zone.wouldGrant`, which doesn't queue). It
  takes those zones as it starts down, like a car arriving, so a hub car waits rather than merging under it.
  Otherwise it flies on off the edge. Northbound, it sets down before the charging hub's driveway (y 16): a car
  turning in there or pulling out isn't in the landing check's forecast, and once came down on one. The checks ignore a vehicle that is above another or above people.

- The launch site (`spaceport`, `world/launchSite.ts`): nothing on it is traffic. `activities/launchTimeline.ts`
  is its clock, pure functions of the time into each pad's 60-second cycle (the three pads a third of a cycle apart:
  a launch every 20 s, and a landing on the same pad 24.4 s after each), every move eased with a quintic so nothing
  jolts, with its own tests; `launches.ts` runs it and `launchUnits.ts` draws each pad's posts, transporter,
  strongback and rocket as one item, clipped to the factory's door while any of it is through it. The launches'
  smoke is drawn over everything after the depth-sorted items (the world's `over` pass), so it never swaps behind a
  tower from frame to frame. Rockets leave above
  the top of the world box (screen Y below −45, flame and all) and boosters drop in from above it, engines off, well
  below the rocket that just left; a booster becomes a whole rocket only inside the factory with its door shut.
  `check:sim` doesn't watch scripted items, so `launchTimeline.test.ts` checks those rules. With the
  option on, nobody walks the avenue's east side or the street's north side east of the avenue (too near the pads):
  the walkway graph loses them with the zebras onto them, the depot's crossing, the park paths and the pavilion's
  door. The site's own robots keep 25 m or more from every pad and out of the trenches' exhaust. The crowd's targets
  rise a little (37 people, 33 robots) to keep the classic banner busy (59 people on
  average, against 65 without). The east road stops at the street, and the street stops at the east road (the sea lies past
  both): the street bends south into it in one wide curve (`CORNER` in `eastSide.ts`, kerbs at 15.5 and 25 m round
  (125, 67)), wide enough for the bay truck, which leaves down the east road (`BAY_TURN`; its trailer clears the inner
  kerb by 0.8 m). Every lane follows the curve (`bendRadius` in `roads.ts`): the street's eastbound traffic turns south
  down the east road and its westbound traffic comes up it, and the east road keeps only its routes south of the
  street (`spawner` with fewer cars). No one walks the east road's pavements or the bend.

- The outskirts' later additions, there with or without the launch site.
  The staff car park's cars come and go by a Loop tunnel west of the service road's south end (`loopTunnel.ts`): they
  spawn and end underground, out of sight while in the tunnel (`Traffic.hidden`, which only skips drawing them, once
  all of a car is deep enough in that the mouth's sides and top hide it; until then `Traffic.wrap` draws it clipped to
  the portal), and the service road stops at the tunnel road. The test track's roadsters (`trackCars.ts`) are
  scripted, not traffic, and keep to the track, flipping in the air over its east straight. The Megapack farm (`megapackFarm.ts`) is fenced between the factory road's
  and the avenue's pavements (x 53.5 and 66.5), which keep their walkers; its one robot walks the service aisle (x 60),
  clear of the cabinets either side. The diner's people (`diner.ts`) sit or stand where
  they are built; its two robots walk the terrace's aisle, outside the drum's boxes. Its small car park's cars stay (no
  routes), the nearest 0.9 m clear of the bay truck's trailer (x 35.1 at the closest); the staff car park's east walk
  (x 19.5), which would have run through the diner, is gone. The park south of the street has the lake: nothing walks
  through the park, and its trees and benches stand clear of the shore.

## People

- People walk the walkway graph (`WalkGraph` in `people/crowd.ts`). An edge linked with a zone is a crossing: a person
  takes the zone for the whole edge and waits at the node before it. Nodes either side of a crossing must sit outside
  every vehicle's swept area, offset included (`spread` scales the offset where space is tight).
- Wanderers never start part-way along a crossing. Newcomers walk in at a portal node (`g.node(x, y, true)`):
  a walkway end off screen (same rule as the vehicles' spawn points) or a building door. Activities that need a
  person mid-scene take one with `crowd.arrival(kind)`, never one placed in view.
- Nobody walks through a building or a platform: a figure inside another item's box breaks the depth sort and the
  item flickers. The one exception is the factory's door: its node stands in the entrance recess (`ENTRANCE_DOOR`
  in `world/entrance.ts`), inside the factory's box, where the sort's fallback always draws a figure after the
  factory. Keep it within about 1.5 m of the face, or a figure's head shows over the floor above. Scripted loops
  (`Looper`) run in a straight line from their last step back to their first, so close the loop explicitly when that
  line would cut through something.
- The parks are for staff on their break: people only (no robots), sitting or chatting; no kids, no ball games.
- About half the wanderers are humanoid robots (`crowd.targetRobots`), and half the street chat groups' members.

## Checking a change

`npm run check:sim` (default 20 simulated minutes; pass a number for more, and `--spaceport` for the launch site). It must report 0 vehicles touching
people, 0 collisions and 0 pop-ins (anything appearing or vanishing inside the world box), traffic standing still
around 15–20 % (counted inside the world box), and truck runs at their usual rate. It also prints how many vehicles
and people the classic banner shows on average (about 17 and 68): the routes run far past every view, so when they
change, retune `targetCars` (`world/roads.ts`) and the crowd's targets (`world/world.ts`) to keep that. Run 60 minutes
for anything near the junction, the yard or the loading bay.
