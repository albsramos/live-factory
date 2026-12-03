# live-factory

A self-running isometric factory town for React, in a soft white-clay style. Semis back into the docks, robotaxis
swap passengers, cars charge and humanoid robots walk around. No text and nothing to configure: drop it in and it
plays.

<p align="center">
  <a href="https://albsramos.github.io/live-factory/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/demo-dark.gif">
      <img src="docs/demo-light.gif" width="960" alt="The animated scene: cars and semis at a junction, a semi parked at the factory loading bay, robotaxis at their stop, a tower crane and people and robots walking around">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://albsramos.github.io/live-factory/"><b>Live demo</b></a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#props">Props</a> ·
  <a href="#dark-mode">Dark mode</a>
</p>

## Quick start

**1. Install it.** It isn't on npm yet, so install it straight from GitHub. React 17 or newer is the only
requirement.

```sh
npm install github:albsramos/live-factory
```

**2. Render it.**

```tsx
import { LivingCity } from 'live-factory';

export function Hero() {
  return <LivingCity style={{ borderRadius: 24 }} />;
}
```

That's it. It fills the width of its container at the scene's own shape, follows your site's light or dark mode, and
pauses while it's scrolled out of view. It works the same in Vite, Next.js (it's already marked `'use client'`) or
any other React setup.

## What's in the scene

- **Traffic**: sleek crossovers in white, silver, graphite or black, a silver angular pickup, two-seat robotaxis and
  a robovan drive a small road network. They stop at an invisible signal at the junction, give way to people already
  on the zebra crossings, and hold back while a truck pulls out. Semis only come for the yard and the loading bay
  (and the car carriers keep to their own roads in the north), so there are never more than two on the streets.
- **Truck yard**: a semi turns in off the avenue, drives down the yard lane past one of the two docks, then backs in
  with the trailer swinging round. It loads under a green dock lamp, pulls out, and backs into the charging bay
  beside the docks, charges, then pulls out across the yard and turns onto the avenue once there's a gap. Every spot
  a semi parks has its own slim white charger on a kerbed island the trucks can't drive over (with a battery bank
  beside the bay); while a semi is parked there, the cable to its cab glows green. The next semi can load while one charges. People on the pavement wait at the yard's gate and exit while a semi crosses,
  well clear of where its trailer swings, and the same goes for the charging lot's driveways.
- **Car carriers**: in the north yard, out at the top of wide views, two-deck car carriers load new crossovers for
  delivery. Each comes down a service road from the north and stops in one of two lanes; the cars drive out from
  behind the factory and up its ramp, the upper deck first. Full, it drives on and back north up a second road,
  with walkers on the north belt's path waiting at the zebras. Seven more full carriers stand parked in rows beside the
  lanes and north of the factory, waiting to go. East of the avenue, in a depot of their own, four more stand
  nose-in at chargers, ready to go; about every two minutes another comes down the avenue, backs into a lane along
  the depot's edge, charges, and turns right up the avenue.
- **Loading bay**: a semi pulls into the bay beside the factory and rolls up its curtain side. A forklift and two
  humanoid robots fill it pallet by pallet, then it closes up and drives off across the scene.
- **Robots**: humanoid robots in a white or champagne shell, with a black glass head ringed by a thin light line and
  black shoulder straps, waist, hips, elbows, knees, hands and feet, carry boxes out of the factory through an open
  garage between the docks to the pallets by it, help load the semi at the bay, patrol the battery yard, work on the
  construction slab and make up about half of the walkers on the streets. The people around them dress in plain
  greys.
- **AI compute**: a wide platform of 24 server-rack blocks along the dock wing, reaching out into the truck yard as
  far as the semis' turning room allows, with blinking status lights and a pulsing cyan glow along its base that
  lights the foot of the glass round it, all inside the factory grown out over it in glass, its full height, with a
  frosted glass roof, so the racks stay dry. The factory is open to its glass extension, so you see straight into
  it, where three Optimus robots come in from the docks with boxes, put them on the storeroom's shelves, take others
  and carry them out of sight, lit warm at night (the second platform to the east has a glass hall of its own).
- **The factory's front**: the ground floor steps back in a V under the storeys above, its glass walls angling in to
  a dark door at the tip, with two pillars in the mouth. Staff and robots come and go through it. On the roof over
  the entrance, a terrace: a green roof round paving with tables and benches where two Optimus robots walk about,
  and a glass pavilion under a big pale roof plate that comes to a shallow point towards the front; across the rest
  of the roof, and on every other building's, the solar panels stand in rows tilted at 45°. Two angular planters on
  the plaza have LED strips that glow warm at night.
- **Parks for the staff**: a pocket park on the corner by the plaza, a park beside the robotaxi stop with a café
  kiosk, its tables and a queue at the counter round a lake with rocks and benches on its shores, and a bigger park
  east of the pavilion with a pond and fountain, a grove at its north end, a pergola where staff have lunch, with
  grass, paths, trees and benches where employees sit, chat or stroll on their break; low lamps light the paths at
  night.
- **An Easter egg**: somewhere in the trees at the top right of a wide view, three roadsters take turns showing off
  for a ring of Optimus, one every 20 seconds, each with its own trick: a spin, a barrel roll or a corkscrew.
- **The roadster**: every 30 to 45 seconds a low roadster with gold-tinted glass comes along the avenue and hops. Four
  thrusters under its corners lift it off the lane in a burst of smoke, it flies on over the traffic and the
  junction, rolls once trailing two spirals of vapour, and sets down again where the lane is clear (or flies on out
  of view if it never is).
- **Charging**: in the charging lot, the staff car park and the charging hub, cars nose up to slim white chargers,
  charge with the cable to the car glowing green, back out and leave; the cars that stay are plugged in and charging
  too.
- **Robotaxi stop**: pods and the robovan pull into the bay, open their doors, let people off, pick people up and
  go. The robovan is a long champagne loaf on a dark skirt, with a dark glass arch along each side that wraps round
  its corners, a big glass door mid-side, and five thin light lines running all the way round it, white ahead and
  red at the tail.
- **Construction**: a tower crane swings between the material pile and the slab while workers move around.
- **The home beside the loading bay**: solar roof, wall batteries with breathing status lights, and a carport where
  the car is on its charger.
- **The outskirts**, for wide views and zooming out: a new factory wing and two staff car parks under solar canopies
  to the west, a few cars coming and going on the service road by a Loop tunnel they slide into and out of, with
  lawns and trees beyond; in the west field a roadster test track where the factory tries its roadsters out, a long
  loop whose ends run off the view, where roadsters lift on their thrusters and roll, corkscrew or spin through the
  air over a flip zone by a test garage on its infield; by the factory road a mini Tesla Diner, all glass at street
  level with people inside, under brushed steel, its canopy lit white underneath and ringed with red neon, a glowing
  crown on top, and a terrace where staff sit under parasols and Optimus serve, with a small car park beside it; a
  Megapack farm with its substation on the strip south of the construction site; to the east a second compute
  platform with a robot doing its rounds, a carrier depot behind it, a charging hub that cars turn into off the avenue, and past
  the staff park a second road with a junction of its own, an office and another charging hub; along the top, a belt
  of trees with a path.
- **A launch site, if you ask for one** (`isSpaceport`): east of the avenue, the staff park, the stunt pad, the
  carrier depot, the second compute hall and the charging hub give way, the pavilion moves onto the test track's
  infield in place of its garage, and the east road stops at the street, for three pads in a row where half-scale Falcon 9s launch and land. Every 20 seconds a rocket lifts off on a
  blue-white flame, in a thin cloud out of its flame trench, and climbs out of sight on a trail of smoke, and about 24 seconds later a sooty
  booster drops back onto the same pad with its grid fins out, brakes on one engine, swings its four legs down and
  lands in a ring of dust. A strongback on rails lays it down and rolls it up a glass tunnel into the rocket factory,
  a long white ribbed hall with a glass ribbon along its top and a tall high bay behind; behind its shut door it gets
  a new second stage and fairing, and the whole rocket rolls back out and is swung upright for the next launch.
  A ring road and fence loop round the pads, and four lattice lightning towers stand over them, their red beacons
  blinking at night. Round it lies a coast: sand and low scrub, and past the third pad a beach where surf rolls in
  and runs up the sand. Optimus robots tend the water tower and the factory front, well away from the pads, and no one walks near them.
- **Day and night**: by day the glazing is a faded blue-grey glass; at night it glows warm and lights the ground in
  front of the buildings, headlights throw beams along the road ahead of each car, and tail lights glow red, brighter
  when a car brakes or waits.
- **Ambient detail**: walkers on a walkway network (they come and go beyond the edges of the view, or through a
  door), people chatting, a dog on a walk, trees swaying and pulsing battery status lights.

There is a light theme and a night theme, and by default the scene matches the page it sits on (see
[Dark mode](#dark-mode)). Everything is drawn on one `<canvas>`, and the only dependency is React.

## Sizing

By default the component is as wide as its container and keeps the scene's own aspect ratio (about 1.86 : 1). Give
it a height, or put it in a sized box, and it fills that instead:

```tsx
<div style={{ height: '70vh' }}>
  <LivingCity style={{ height: '100%' }} density={0.8} />
</div>
```

- `fit="cover"` (the default) fills the box. In a box taller than the scene it crops the sides; in a wider one it
  shows more of the outskirts instead of cropping the middle away, down to 70 % of the scene's height.
- `fit="contain"` always shows the whole height. Beyond the classic frame the town keeps going (a factory wing, a
  staff car park, a second compute platform, Megapacks, a charging hub, a staff park), so a wide banner is filled
  edge to edge rather than letterboxed. A `zoom` below 1 shows more of it, up to the edge of what is built (`WORLD`),
  and nothing comes or goes inside that edge:

```tsx
<LivingCity fit="contain" style={{ height: 520 }} /> {/* a 1630 × 520 hero, say */}
```

## Props

| Prop | Default | |
|---|---|---|
| `theme` | `'auto'` | `'auto'` matches the page around it (see *Dark mode*). `'light'` or `'dark'` (night) fixes one look |
| `speed` | `1` | Simulation speed. `0.5` is calm, `2` is busy |
| `density` | `1` | How many people and cars, from `0.3` to `1.5` |
| `seed` | `7` | Changes who walks where and which cars appear |
| `fit` | `'cover'` | `'cover'` fills the box (see *Sizing*). `'contain'` shows the whole height, outskirts filling the sides |
| `focus` | `[0.5, 0.5]` | When `cover` crops, which part stays in view (`[0, 0]` is top left) |
| `zoom` | `1` | Extra zoom on top of the fit. Below `1` shows more of the town, up to the edge of what is built (`WORLD`) |
| `isPaused` | `false` | Freeze on the current frame |
| `maxDpr` | `2` | Cap on the device pixel ratio. Lower it to trade sharpness for speed |
| `maxFps` | `30` | Cap on frames drawn per second, to save CPU, GPU and battery. `0` draws on every screen refresh (60, 120 or 144 Hz) |
| `isReducedMotionIgnored` | `false` | Keep moving even when the visitor has asked for reduced motion (by default the scene then holds still) |
| `isBranded` | `false` | Letter the factory's front over its main entrance, as at Giga Berlin. Off by default: the scene otherwise shows no text or brand marks |
| `isSpaceport` | `false` | Turn the east side, north of the street, into a rocket launch site on the coast (see *What's in the scene*); the rest of the town stays as it is. Switching it rebuilds the scene |
| `label` | none | Accessible description. Without it the scene is treated as decorative (`aria-hidden`) |
| `className`, `style` | none | Applied to the wrapper `div` |

In 0.2.0 `paused` became `isPaused` and `respectReducedMotion` became `isReducedMotionIgnored` (inverted: leave it
out to keep respecting the setting).

In 0.3.0 the scene draws at most 30 frames a second (`maxFps`); pass `maxFps={0}` to draw on every screen refresh
as before.

## Dark mode

With `theme="auto"` (the default) the scene takes the theme of the page around it, checking these in order:

1. A `data-theme` attribute on the nearest ancestor that has one, set to `"dark"` or `"light"`. Bootstrap's
   `data-bs-theme`, `data-color-scheme`, `data-mode` and `data-mantine-color-scheme` count too.
2. A `dark` or `light` class on `<html>` or `<body>`, which is what Tailwind's class strategy and next-themes set.
3. The visitor's system setting (`prefers-color-scheme`).

It watches those attributes, classes and the system setting, so a theme toggle on your site switches the scene as
well. The scene carries on exactly where it was, every car and person in place, and only its colours change: the
outgoing frame dissolves into the new one over about half a second. Before the first frame, the box shows
the theme's ground colour, so it doesn't flash white in a dark layout.

The same logic is exported as `resolveTheme(element)` and `watchTheme(element, onChange)` if you drive the engine
yourself.

## Behaviour worth knowing

- The animation stops while the component is scrolled out of view, and when the tab is hidden.
- Static scenery is rendered once per size into cached bitmaps, so a frame mostly stamps images and draws the
  moving parts. Resizing re-renders those caches.
- On mount, the scene runs about 40 simulated seconds in the background, so the first frame is already busy rather
  than empty.
- It is safe for server rendering: nothing touches `window` or `document` until it mounts.

## Without React

The engine is framework-free:

```ts
import { Scene } from 'live-factory';

const scene = new Scene(canvas, { theme: 'dark', density: 0.8 });
scene.resize(canvas.clientWidth, canvas.clientHeight); // CSS pixels; call again when the size changes
// scene.set({ paused: true }) · scene.setVisible(false) · scene.destroy()
```

## As a Mac screen saver

The demo site has a bare page for screen savers, `?saver`: the scene alone on the whole screen, with no controls and
no cursor, following the Mac's light or dark appearance (add `&theme=dark` or `&theme=light` to fix one).

1. Install [WebViewScreenSaver](https://github.com/liquidx/webviewscreensaver), a free, open-source screen saver that
   shows a web page: `brew install --cask webviewscreensaver`, or download it from its releases page.
2. In System Settings → Screen Saver, choose WebViewScreenSaver, open its options and set the address to
   `https://albsramos.github.io/live-factory/?saver`.

It needs an internet connection, and always shows the latest version of the site.

## Other ways to install

- **From GitHub** (the quick start): `npm install github:albsramos/live-factory`. npm clones the repository and builds
  `dist/` on install (the `prepare` script). pnpm and Yarn take the same `github:` spec; pnpm may ask you to approve
  that build step. Add `#<tag or commit>` to pin a version.
- **As a tarball:** `npm run build && npm pack`, then `npm install live-factory-0.3.1.tgz` in your app.
- **Copy the source into your app or component library** (no npm): copy `src/` in and import from its `index.ts`.
  It is plain TypeScript and React with no other imports, and its styles are a CSS module beside the component.
  [docs/embed.md](docs/embed.md) has the steps (which tests to leave out, the CSS-module type declaration,
  `'use client'` for the Next.js App Router), checked by doing exactly that in a bare app.
- **Publish it:** run `npm publish` (or rename it first, for example `@your-scope/live-factory`). The build produces
  ESM, CommonJS and type declarations in `dist/`.

## Develop

```sh
npm install
npm run dev                # the demo website (site/): theme, shape, speed and crowd controls, and full screen
                           # (?full=1 in the URL opens straight into it)
npm run dev:lab            # the dev lab: ?gallery shows every vehicle, ?debug exposes window.scene
npm run build              # library build into dist/
npm run typecheck
npm test                   # unit tests (Vitest, jsdom), next to what they test
npm run check:components   # the components (site and LivingCity) against the react-component rules
npm run check:sim          # 20 simulated minutes: nobody run over, no collisions, traffic flowing
npm run record:gifs        # re-record the README previews (needs Playwright and ffmpeg)
npm run build:site         # site-dist/: the demo website
npm run build:artifact     # artifact-dist/live-factory.html: the same page as one file
```

Every push to `main` rebuilds the demo website and publishes it to GitHub Pages (`.github/workflows/pages.yml`).
`AGENTS.md` and `docs/` explain the codebase for people and coding agents alike.

### How it works

- `engine/core.ts`: projection (true isometric: X = (x − y)·cos 30°, Y = (x + y)/2 − z) and matte materials that
  shade each face from one key light.
- `engine/sort.ts`: painter's order. Every drawable has a world bounding box. Pairs that overlap on screen are
  ordered by the axis that separates them, and a depth-first walk gives the draw order.
- `engine/traffic/`: small convex meshes, and a traffic model. Lanes are filleted paths. A semi's trailer
  follows its tractor with a hitch model going forward. When reversing, it replays a recorded forward pull-out
  backwards, which keeps the swing physically right. Each vehicle brakes for anything on the stretch of road it
  is about to drive. Junctions and crosswalks are zones it reserves in advance: first come, first served, with an
  actuated signal at the junction. Only the front vehicle of a queue reserves, and a semi reserves everything within
  a truck length at once, so it never waits with its trailer across a lane.
- `engine/people/`: people and robots, with a walk cycle and a walkway graph to wander.
- `engine/activities/`: the scripted scenes, one per file (truck yard, car carriers, loading bay, charging lot,
  robotaxi stop, crane, dog walk), and car parks whose cars come and go.
- `engine/world/`: the layout: ground plan, buildings, props, routes and walkways, and the outskirts beyond the
  classic frame, for wide views.
- `engine/lights.ts`: headlight beams, tail lights and lamp glints at night.
- `engine/scene.ts`: the cached ground layer with baked soft shadows, bitmap caching and the frame loop;
  `engine/frame.ts`: the options and the camera fit.
- `LivingCity/`: the React component, its CSS module and its test; `cityController.ts` runs the scene from the
  component's ref callback (no effects).

The scene uses no logos, wordmarks or text, unless you turn on `isBranded`, which letters the factory's front.
