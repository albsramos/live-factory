// The launch site (the `spaceport` option): east of the avenue, where the staff park, the lake, the stunt pad, the
// carrier depot and the second compute hall otherwise stand. Two launch pads face the street, each with a long
// hangar behind it on the far side of a run of rails; two landing zones lie by the avenue in front of a recovery
// hangar with a bay for each. Between the pads, a water tower and the propellant spheres; at their corners, lightning
// masts. A strip of lawn along the street, with benches where staff sit and watch. What moves (the strongbacks, the
// rockets, the smoke) is activities/launches.ts; the site's layout is here, on a random stream of its own.
//
// Layout (world metres): pads at x 111.5 and 131.5 (y 22), their hangars x 106.5–116.5 and 126.5–136.5 (y −60…−18.5);
// landing zones at x 87.5 and 100 (y −12), the recovery hangar x 81–105.5 (y −66…−38.5).

import type { Activity, Env } from '../activities/activity';
import { Launches } from '../activities/launches';
import { PADS, ZONES } from '../activities/launchTimeline';
import { rr } from '../core';
import type { Ctx } from '../draw';
import { arcPts, groundPoly, groundRect, lineW } from '../ground';
import { Walker } from '../people/walker';
import type { Sprites } from '../sprites';
import { BoxItem, TreeItem } from '../statics';
import { solarRows } from './solarRows';
import { drawDoor, type Hangar } from '../rocket/hangar';
import { buildLaunchExtras, sphere } from './launchExtras';

/** the pads' concrete, either side of each mount */
const APRON = 7;
const LZ_R = 6.2;

const hangar = (x0: number, y0: number, x1: number, y1: number, doors: number[]): Hangar => ({
  x0, y0, x1, y1, h: 6.6, doors: doors.map((x) => ({ x0: x - 2.9, x1: x + 2.9, h: 5.6 })), open: doors.map(() => 0),
});

export interface LaunchSite {
  acts: Activity[];
  ground(ctx: Ctx): void;
  /** at night, the engines' glow on the ground */
  lights(ctx: Ctx): void;
}

export function buildLaunchSite(env: Env, sprites: Sprites, edge: string): LaunchSite {
  const { pal, statics: S, rng } = env;
  const launchHangars = PADS.map((p) => hangar(p.x - 5, -60, p.x + 5, -18.5, [p.x]));
  const recovery = hangar(81, -66, 105.5, -38.5, ZONES.map((z) => z.x));
  for (const h of [...launchHangars, recovery]) {
    const b = new BoxItem(h.x0, h.y0, 0, h.x1, h.y1, h.h, pal.white, { edge });
    S.push(b.live((r) => drawDoor(r, pal, h)), ...solarRows(pal, { x0: h.x0, y0: h.y0, x1: h.x1, y1: h.y1, z: h.h, inset: 0.8 }));
  }

  // a lightning mast at each pad's back corner, clear of the rocket as the camera sees it
  for (const p of PADS) {
    const mx = p.x + APRON - 0.7, my = p.y - APRON + 0.7;
    S.push(new BoxItem(mx - 0.2, my - 0.2, 0, mx + 0.2, my + 0.2, 27, pal.white, { edge }));
  }
  // between the pads' rails, behind them: the water tower, and the propellant spheres in front of it (clear of the
  // smoke out of the first pad's trench, and of the landing zones as the camera sees them)
  sphere(env, 121.5, -9, 2.3, 13);
  sphere(env, 124, 3, 1.5, 1.4);
  sphere(env, 119.5, 6.5, 1.5, 1.4);

  // the viewing lawn along the street: trees, and benches with staff watching the pads
  for (const [x, y, k, s] of [[103.5, 33, 'tree', 1], [119, 36.5, 'small', 0.9], [139, 31, 'tree2', 0.95], [103, 3, 'tree2', 0.9], [103.2, -24, 'poplar', 1]] as const) {
    S.push(new TreeItem(sprites, x, y, k, s, 210 + x));
  }
  for (const bx of [108, 114, 125.5, 131.5]) {
    S.push(new BoxItem(bx, 34.2, 0, bx + 1.8, 34.7, 0.45, pal.white, { edge }));
    for (const dx of [0.5, 1.3]) {
      if (rng() < 0.3) continue;
      const w = new Walker('person', pal, rng, bx + dx, 34.45);
      w.stance = 'sit';
      w.face(0, -1);
      env.crowd.add(w);
    }
  }

  // and a few more standing about on the grass, looking up at the pads
  for (const group of [[[119.5, 32.4], [120.4, 33], [119.8, 33.8]], [[136, 33.6], [136.8, 34.3]]]) {
    for (const [x, y] of group) {
      const w = new Walker('person', pal, rng, x, y);
      w.face(rr(rng, 0.1, 0.6), -1);
      env.crowd.add(w);
    }
  }

  buildLaunchExtras(env, edge);
  const launches = new Launches(env, launchHangars, recovery);

  const ground = (ctx: Ctx) => {
    // scrub grass over the whole site, then the concrete
    ctx.fillStyle = pal.lawn;
    ctx.beginPath();
    // (on past where the east road stops at the street)
    groundRect(ctx, 79.6, -76, 186, 38.2);
    ctx.fill();
    ctx.fillStyle = pal.pad;
    ctx.beginPath();
    for (const p of PADS) {
      groundRect(ctx, p.x - APRON, p.y - APRON, p.x + APRON, p.y + APRON);
      // the rails' bed back to the hangar's door
      groundRect(ctx, p.x - 2.6, -18.5, p.x + 2.6, p.y - APRON);
    }
    groundRect(ctx, 81, -38.5, 105.5, -33.5);
    for (const z of ZONES) {
      groundPoly(ctx, arcPts(z.x, z.y, LZ_R, 0, Math.PI * 2, 40));
      groundRect(ctx, z.x - 2.6, -38.5, z.x + 2.6, z.y);
    }
    ctx.fill();
    // the flame trenches, out from under each mount towards the east
    ctx.fillStyle = pal.dark.right;
    ctx.beginPath();
    for (const p of PADS) groundRect(ctx, p.x + 0.6, p.y - 1.1, p.x + APRON, p.y + 1.1);
    ctx.fill();
    // rails
    ctx.strokeStyle = pal.steel.right;
    ctx.lineWidth = 0.14;
    ctx.beginPath();
    for (const p of PADS) for (const dx of [-1.2, 1.2]) lineW(ctx, p.x + dx, -59, 0, p.x + dx, p.y - 1.4, 0);
    for (const z of ZONES) for (const dx of [-1.2, 1.2]) lineW(ctx, z.x + dx, -65, 0, z.x + dx, z.y - 1.5, 0);
    ctx.stroke();
    // the landing zones' marks: a ring and a cross
    ctx.strokeStyle = pal.roadLine;
    ctx.lineWidth = 0.32;
    ctx.beginPath();
    for (const z of ZONES) {
      groundPoly(ctx, arcPts(z.x, z.y, LZ_R - 0.8, 0, Math.PI * 2, 40));
      ctx.closePath();
      lineW(ctx, z.x - 2.6, z.y - 2.6, 0, z.x + 2.6, z.y + 2.6, 0);
      lineW(ctx, z.x - 2.6, z.y + 2.6, 0, z.x + 2.6, z.y - 2.6, 0);
    }
    ctx.stroke();
  };

  return { acts: [launches], ground, lights: (ctx) => launches.lights(ctx) };
}
