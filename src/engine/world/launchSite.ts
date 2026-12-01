// The launch site (the `spaceport` option): east of the avenue, where the staff park, the lake, the stunt pad, the
// carrier depot, the second compute hall, the pavilion and the charging hub otherwise stand. Three pads in a row,
// each a launch pad and a landing pad at once: a concrete circle with a ring and a cross, four hold-down posts at its
// centre and a flame trench out to the east. From each, rails run north up a glass tunnel into the assembly hall
// (rocketFactory.ts). A lightning mast at each pad's back corner, the water tower behind the pads, and east of them
// the propellant spheres, the tracking dish and a flown booster on show (launchExtras.ts). The ground is bare, save a
// strip of lawn along the street; no one goes there or along the pavement past it (too near the pads). What moves is activities/launches.ts; the layout is here,
// on a random stream of its own.

import type { Activity, Env } from '../activities/activity';
import { Launches, TRENCH } from '../activities/launches';
import { PADS } from '../activities/launchTimeline';
import type { Ctx } from '../draw';
import { arcPts, groundPoly, groundRect, lineW } from '../ground';
import type { Sprites } from '../sprites';
import { BoxItem, TreeItem } from '../statics';
import { buildLaunchExtras, sphere } from './launchExtras';
import { buildRocketFactory, HALL, PARK_Y } from './rocketFactory';

/** each pad's concrete circle */
const PAD_R = 7;
/** the lawn along the street */
const LAWN_Y = 30;

export interface LaunchSite {
  acts: Activity[];
  ground(ctx: Ctx): void;
  /** at night, the engines' glow on the ground */
  lights(ctx: Ctx): void;
}

export function buildLaunchSite(env: Env, sprites: Sprites, edge: string): LaunchSite {
  const { pal, statics: S } = env;
  const factory = buildRocketFactory(env, edge);

  // a lightning mast at each pad's back corner, clear of the rocket as the camera sees it
  for (const p of PADS) {
    const mx = p.x + PAD_R - 0.9, my = p.y - PAD_R + 0.9;
    S.push(new BoxItem(mx - 0.2, my - 0.2, 0, mx + 0.2, my + 0.2, 27, pal.white, { edge }));
  }
  // the water tower, behind the pads between the second and third lanes
  sphere(env, 120, -10, 2.3, 13);

  // the lawn along the street, with a few trees: nobody stands or walks there, this near the pads (walkways.ts)
  for (const [x, y, k, s] of [[86, 34, 'tree', 1], [101, 36.5, 'small', 0.9], [139, 32, 'tree2', 0.95]] as const) {
    S.push(new TreeItem(sprites, x, y, k, s, 210 + x));
  }

  buildLaunchExtras(env, edge);
  const launches = new Launches(env, PARK_Y, factory.prod);

  const ground = (ctx: Ctx) => {
    // bare ground, but for the lawn along the street
    ctx.fillStyle = pal.lawn;
    ctx.beginPath();
    groundRect(ctx, 79.6, LAWN_Y, 186, 38.2);
    ctx.fill();
    // the pads, and the rails' beds from each up to its tunnel
    ctx.fillStyle = pal.pad;
    ctx.beginPath();
    for (const p of PADS) {
      groundPoly(ctx, arcPts(p.x, p.y, PAD_R, 0, Math.PI * 2, 44));
      groundRect(ctx, p.x - 2.6, HALL.y1, p.x + 2.6, p.y);
    }
    ctx.fill();
    factory.ground(ctx);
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

  return { acts: [launches, ...factory.acts], ground, lights: (ctx) => launches.lights(ctx) };
}
