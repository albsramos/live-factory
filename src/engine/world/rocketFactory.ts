// The launch site's factory: from each pad, rails run north up a glass tunnel into one long glass assembly hall, so
// a booster rolling in, being given its head and rolling back out shows the whole way. Behind the hall, the
// production building, where the heads (second stage and fairing) are made, with a tall door for each lane that the
// overhead cranes carry them out of. Inside the hall, between the lanes: a flown booster on stands being refurbished,
// two heads waiting on cradles, and Optimus robots at work round them.
//
// Layout (world metres): lanes at the pads' x (90, 110, 130); tunnels y −31…−24; the hall x 82–138, y −73…−31,
// 10 m to its clear glass roof; the production building x 80–140, y −95…−73, 13 m high.

import type { Env } from '../activities/activity';
import { Looper } from '../activities/looper';
import { PADS } from '../activities/launchTimeline';
import { C } from '../core';
import { box, CLAY_EDGE, type Ctx } from '../draw';
import { groundRect, lineW } from '../ground';
import type { Hangar } from '../rocket/hangar';
import { drawDoor } from '../rocket/hangar';
import { drawFalcon, type FalconPose } from '../rocket/rocketItem';
import { BoxItem, FnItem } from '../statics';
import { glassHall, glassTunnel } from './glassHall';
import { solarRows } from './solarRows';

export const HALL = { x0: 82, x1: 138, y0: -73, y1: -31, h: 10 };
const TUNNEL = { y0: -31, y1: -24, half: 3, h: 6.6 };
/** where a transporter's hinge stops in the hall */
export const PARK_Y = -33;

/** The hall, its tunnels, the production building and what stands inside; returns the building, the floors and the robots. */
export function buildRocketFactory(env: Env, edge: string) {
  const { pal, statics: S } = env;
  const lanes = PADS.map((p) => p.x);

  S.push(...glassHall(pal, { ...HALL, isOpenBack: true, isClear: true, rails: [6.6], openings: lanes.map((x) => ({ x0: x - TUNNEL.half, x1: x + TUNNEL.half, h: TUNNEL.h })) }));
  for (const x of lanes) S.push(...glassTunnel(pal, { x0: x - TUNNEL.half, y0: TUNNEL.y0, x1: x + TUNNEL.half, y1: TUNNEL.y1, h: TUNNEL.h }));

  // the production building, a door for each lane
  const prod: Hangar = {
    x0: 80, y0: -95, x1: 140, y1: HALL.y0, h: 13,
    doors: lanes.map((x) => ({ x0: x - 2.9, x1: x + 2.9, h: 9.4 })), open: lanes.map(() => 0),
  };
  S.push(
    new BoxItem(prod.x0, prod.y0, 0, prod.x1, prod.y1, prod.h, pal.white, { edge }).live((r) => drawDoor(r, pal, prod)),
    ...solarRows(pal, { x0: prod.x0, y0: prod.y0, x1: prod.x1, y1: prod.y1, z: prod.h, inset: 1.0 }),
  );

  // the cranes' rails along each lane, under the roof
  S.push(
    new FnItem(HALL.x0, HALL.y0, 9.15, HALL.x1, HALL.y1, 9.3, (r) => {
      const ctx = r.ctx;
      ctx.strokeStyle = pal.steel.right;
      ctx.lineWidth = 0.14;
      ctx.beginPath();
      for (const x of lanes) for (const dx of [-2.8, 2.8]) {
        ctx.moveTo((x + dx - HALL.y0) * C, (x + dx + HALL.y0) * 0.5 - 9.2);
        ctx.lineTo((x + dx - HALL.y1) * C, (x + dx + HALL.y1) * 0.5 - 9.2);
      }
      ctx.stroke();
    }).still(),
  );

  // between the first two lanes, a flown booster on stands, being refurbished
  const lying = (variant: FalconPose['variant'], x: number, y: number, z: number): FalconPose => ({ x, y, z, hx: 1, hy: 0, tip: Math.PI / 2, legs: 0, fins: 0, variant, sooty: variant === 'booster' });
  const refurb = lying('booster', 100, -36, 2.15);
  S.push(
    new FnItem(98.8, -59.6, 0, 101.2, -35.2, 3.1, (r) => {
      for (const y of [-56.5, -46, -38.5]) box(r, 99.2, y - 0.5, 0, 100.8, y + 0.5, 1.25, pal.concrete, { edge: CLAY_EDGE });
      drawFalcon(r, pal, refurb);
    }).still(),
  );
  // between the second two, two heads on their cradles, waiting for boosters
  for (const x of [117, 123]) {
    const head = lying('head', x, -14, 2.4);
    S.push(
      new FnItem(x - 1.4, -50.6, 0, x + 1.4, -37, 3.8, (r) => {
        for (const y of [-48.5, -40.5]) box(r, x - 0.9, y - 0.4, 0, x + 0.9, y + 0.4, 1.15, pal.concrete, { edge: CLAY_EDGE });
        drawFalcon(r, pal, head);
      }).still(),
    );
  }
  // Optimus at work along them, each up and down a side, clear of the lanes
  const acts = [[96.6, -37, -58], [103.4, -58, -37], [120, -38, -50]].map(
    ([x, y0, y1]) => new Looper(env, 'robot', () => [{ x, y: y0, wait: 2.5 }, { x, y: y1, wait: 3 }], x, y0),
  );

  const ground = (ctx: Ctx) => {
    // the floors of the hall and the tunnels, and the rails through them
    ctx.fillStyle = pal.pad;
    ctx.beginPath();
    groundRect(ctx, HALL.x0, HALL.y0, HALL.x1, HALL.y1);
    for (const x of lanes) groundRect(ctx, x - TUNNEL.half, TUNNEL.y0, x + TUNNEL.half, TUNNEL.y1);
    ctx.fill();
    ctx.strokeStyle = pal.steel.right;
    ctx.lineWidth = 0.14;
    ctx.beginPath();
    for (const x of lanes) for (const dx of [-1.2, 1.2]) lineW(ctx, x + dx, HALL.y0, 0, x + dx, TUNNEL.y1, 0);
    ctx.stroke();
  };
  return { prod, ground, acts };
}
