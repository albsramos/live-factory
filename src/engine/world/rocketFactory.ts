// The launch site's factory: from each pad, rails run north up a glass tunnel to a roll-up door in the front of the
// rocket factory, where returned boosters go in to be given a new upper stage and fairing and come back out as whole
// rockets. In the manner of SpaceX's own buildings: a long, low white assembly hall clad in vertical ribs, a dark
// ribbon of glass along the top of its walls that glows at night, and behind it a taller high bay with a tall
// glazed slot up the middle of its front; flat roofs with skylight strips. Optimus robots look after the site, all
// well away from the pads and the way their exhaust blows: at the water tower, along the propellant spheres, at the
// tracking dish and in front of the factory between the tunnels.
//
// Layout (world metres): lanes at the pads' x (90, 110, 130); tunnels y −31…−24; the assembly hall x 82–138,
// y −73…−31, 12 m high; the high bay x 94–126, y −95…−73, 21 m high.

import type { Env } from '../activities/activity';
import { Looper } from '../activities/looper';
import { PADS } from '../activities/launchTimeline';
import { type Band, windowsX, windowsY } from '../details';
import { onFaceX, onFaceY, onTop, type Ctx, type R } from '../draw';
import { drawDoor, type Hangar } from '../rocket/hangar';
import { BoxItem } from '../statics';
import { glassTunnel } from './glassHall';

export const HALL = { x0: 82, x1: 138, y0: -73, y1: -31, h: 12 };
const BAY = { x0: 94, x1: 126, y0: -95, y1: -73, h: 21 };
const TUNNEL = { y0: -31, y1: -24, half: 3, h: 6.6 };
/** where a transporter's hinge stops in the factory, two metres in from its door */
export const PARK_Y = -33;

/** the glass ribbon along the top of the walls, and on the high bay a tall slot up the middle of its front */
const RIBBON: Band[] = [{ top: 1.3, bot: 3.3, every: 1.6 }];
const BAY_RIBBON: Band[] = [{ top: 1.4, bot: 3.6, every: 1.6 }];
const SLOT: Band[] = [{ top: 5.2, bot: 19.8, every: 1.4, spans: [[13, 19]] }];

/** Vertical cladding ribs across a wall `w` wide and `h` high, in the face's frame. */
function ribs(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.045)';
  for (let u = 0.6; u < w - 0.3; u += 1.2) ctx.fillRect(u, 0.2, 0.14, h - 0.4);
}

/** Skylight strips along a flat roof, and a parapet line round it. */
function roof(r: R, x0: number, y0: number, x1: number, y1: number, z: number) {
  onTop(r, x0, y0, z, (ctx) => {
    ctx.fillStyle = r.night ? 'rgba(255, 214, 150, 0.35)' : 'rgba(40, 46, 58, 0.22)';
    for (let q = 4; q < y1 - y0 - 3; q += 7) ctx.fillRect(3, q, x1 - x0 - 6, 1.1);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.lineWidth = 0.2;
    ctx.strokeRect(0.5, 0.5, x1 - x0 - 1, y1 - y0 - 1);
  });
}

/** The factory, the tunnels and the robots that look after the site; returns the factory (its doors) and the robots. */
export function buildRocketFactory(env: Env, edge: string) {
  const { pal, statics: S } = env;
  const lanes = PADS.map((p) => p.x);

  const factory: Hangar = {
    ...HALL,
    doors: lanes.map((x) => ({ x0: x - TUNNEL.half + 0.2, x1: x + TUNNEL.half - 0.2, h: TUNNEL.h - 0.4 })),
    open: lanes.map(() => 0),
  };
  const { x0, y0, x1, y1, h } = HALL;
  S.push(
    new BoxItem(x0, y0, 0, x1, y1, h, pal.white, { edge }, (r) => {
      onFaceY(r, x0, x1, y1, h, (ctx, w) => ribs(ctx, w, h));
      onFaceX(r, x1, y0, y1, h, (ctx, w) => ribs(ctx, w, h));
      windowsY(r, pal, x0, x1, y1, h, RIBBON);
      windowsX(r, pal, x1, y0, y1, h, RIBBON);
      roof(r, x0, y0, x1, y1, h);
    }).live((r) => drawDoor(r, pal, factory)),
  );
  const b = BAY;
  S.push(
    new BoxItem(b.x0, b.y0, 0, b.x1, b.y1, b.h, pal.white, { edge }, (r) => {
      onFaceY(r, b.x0, b.x1, b.y1, b.h, (ctx, w) => ribs(ctx, w, b.h));
      onFaceX(r, b.x1, b.y0, b.y1, b.h, (ctx, w) => ribs(ctx, w, b.h));
      windowsY(r, pal, b.x0, b.x1, b.y1, b.h, [...BAY_RIBBON, ...SLOT]);
      windowsX(r, pal, b.x1, b.y0, b.y1, b.h, BAY_RIBBON);
      roof(r, b.x0, b.y0, b.x1, b.y1, b.h);
    }),
  );
  for (const x of lanes) S.push(...glassTunnel(pal, { x0: x - TUNNEL.half, y0: TUNNEL.y0, x1: x + TUNNEL.half, y1: TUNNEL.y1, h: TUNNEL.h }));

  // Optimus looking after the site, up and down beside what they look after, facing it while they work
  const walks: [number, number, number, number, [number, number]][] = [
    [118, -6.6, 122.4, -6.6, [0, -1]], // the water tower
    [146.6, 0.6, 154.6, -7.4, [1, 1]], // along the propellant spheres, on their far side from the pads
    [158.4, -10.6, 150.4, -2.6, [1, 1]],
    [167, 18.6, 172.6, 18.6, [0, -1]], // the tracking dish
    [97.5, -28.6, 103.5, -28.6, [0, -1]], // the factory's front between the tunnels
    [116.5, -28.6, 123.5, -28.6, [0, -1]],
  ];
  const acts = walks.map(
    ([ax, ay, bx, by, face], i) =>
      new Looper(env, 'robot', () => [{ x: ax, y: ay, wait: 3 + (i % 3), face }, { x: bx, y: by, wait: 4 - (i % 2), face }], ax, ay),
  );

  return { factory, acts };
}
