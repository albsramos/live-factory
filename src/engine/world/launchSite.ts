// The launch site (the `spaceport` option): east of the avenue, where the staff park, the lake, the stunt pad, the
// carrier depot, the second compute hall, the pavilion and the charging hub otherwise stand. Three pads in a row,
// each a launch pad and a landing pad at once: a concrete circle with a ring and a cross, four hold-down posts at its
// centre and a flame trench out to the east. From each, rails run north up a glass tunnel into the assembly hall
// (rocketFactory.ts). A lightning mast at each pad's back corner, the water tower behind the pads, and east of them
// the propellant spheres and the tracking dish (launchExtras.ts). The ground is bare, and no one walks the pavement
// past it (too near the pads); only Optimus robots, well away from the pads, look after the site. What moves is activities/launches.ts; the layout is here,
// on a random stream of its own.

import type { Activity, Env } from '../activities/activity';
import { Launches, TRENCH } from '../activities/launches';
import { PADS } from '../activities/launchTimeline';
import type { Ctx, R } from '../draw';
import { arcPts, groundPoly, groundRect, lineW } from '../ground';
import type { Sprites } from '../sprites';
import { sphere } from './launchExtras';
import { buildCoast } from './coast';
import { lightningTower } from './lightningTower';
import { buildRocketFactory, HALL, PARK_Y } from './rocketFactory';

/** each pad's concrete circle */
const PAD_R = 7;
/** the ring road round the pads: the centre line of its loop, its corners' radius and its width */
export const RING = { x0: 80.5, y0: 5, x1: 141, y1: 27, r: 7, w: 2.4 };
/** the lightning towers: west of the first pad, behind the row between the pads, and east of the last */
const TOWERS = [[83, 24], [100, 1], [120, 1], [137, 8]];

/** A rounded rectangle on the ground, as x, y pairs. */
function rounded(x0: number, y0: number, x1: number, y1: number, r: number) {
  const out: number[] = [];
  for (const [cx, cy, a0] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI], [x1 - r, y0 + r, Math.PI * 1.5]]) {
    for (let i = 0; i <= 8; i++) {
      const a = a0 + (i / 8) * (Math.PI / 2);
      out.push(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
  }
  return out;
}

export interface LaunchSite {
  acts: Activity[];
  ground(ctx: Ctx): void;
  /** at night, the engines' glow on the ground */
  lights(ctx: Ctx): void;
  /** the sea's surf, swash and glints, every frame */
  surface(r: R): void;
  /** drawn over everything else: the launches' smoke */
  over(r: R): void;
}

export function buildLaunchSite(env: Env, sprites: Sprites, edge: string): LaunchSite {
  const { pal, statics: S } = env;
  const factory = buildRocketFactory(env, edge);

  // four lightning towers with red beacons framing the pads: one past each end of the row and two behind it, between
  // the pads, so that none stands in front of a rocket as the camera sees it (or in a trench's exhaust)
  TOWERS.forEach(([x, y], i) => S.push(lightningTower(pal, x, y, i * 0.37)));
  // the water tower, behind the pads between the second and third lanes
  sphere(env, 120, -10, 2.3, 13);


  const coast = buildCoast(env);
  const launches = new Launches(env, PARK_Y, factory.factory);

  const ground = (ctx: Ctx) => {
    coast.ground(ctx);
    // the ring road round the pads, and the fence outside it
    const ring = rounded(RING.x0, RING.y0, RING.x1, RING.y1, RING.r);
    ctx.strokeStyle = pal.road;
    ctx.lineWidth = RING.w;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    groundPoly(ctx, ring);
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = pal.curbHi;
    ctx.lineWidth = 0.12;
    for (const d of [-RING.w / 2, RING.w / 2]) {
      ctx.beginPath();
      groundPoly(ctx, rounded(RING.x0 - d, RING.y0 - d, RING.x1 + d, RING.y1 + d, RING.r + d));
      ctx.closePath();
      ctx.stroke();
    }
    ctx.strokeStyle = pal.steel.right;
    ctx.setLineDash([0.6, 0.5]);
    ctx.beginPath();
    const f = RING.w / 2 + 1.1;
    groundPoly(ctx, rounded(RING.x0 - f, RING.y0 - f, RING.x1 + f, RING.y1 + f, RING.r + f));
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    // the pads, and the rails' beds from each up to its tunnel
    ctx.fillStyle = pal.pad;
    ctx.beginPath();
    for (const p of PADS) {
      groundPoly(ctx, arcPts(p.x, p.y, PAD_R, 0, Math.PI * 2, 44));
      groundRect(ctx, p.x - 2.6, HALL.y1, p.x + 2.6, p.y);
    }
    ctx.fill();
    // the flame trenches, out from under each pad's centre towards the east
    ctx.fillStyle = pal.dark.right;
    ctx.beginPath();
    for (const p of PADS) groundRect(ctx, p.x + 1.7, p.y - 1.1, p.x + TRENCH, p.y + 1.1);
    ctx.fill();
    // rails, from the hall out to each pad's centre
    ctx.strokeStyle = pal.steel.right;
    ctx.lineWidth = 0.14;
    ctx.beginPath();
    for (const p of PADS) for (const dx of [-1.2, 1.2]) lineW(ctx, p.x + dx, HALL.y1, 0, p.x + dx, p.y - 1.6, 0);
    ctx.stroke();
    // each pad's marks: a ring and a cross
    ctx.strokeStyle = pal.roadLine;
    ctx.lineWidth = 0.32;
    ctx.beginPath();
    for (const p of PADS) {
      groundPoly(ctx, arcPts(p.x, p.y, PAD_R - 0.8, 0, Math.PI * 2, 44));
      ctx.closePath();
      lineW(ctx, p.x - 3, p.y - 3, 0, p.x + 3, p.y + 3, 0);
      lineW(ctx, p.x - 3, p.y + 3, 0, p.x + 3, p.y - 3, 0);
    }
    ctx.stroke();
  };

  return { acts: [launches, ...factory.acts], ground, lights: (ctx) => launches.lights(ctx), surface: coast.surface, over: (r) => launches.over(r) };
}
