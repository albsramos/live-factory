// More of the launch site (launchSite.ts): east of the pads, by the street, a flown booster on show, sooty, legs and
// grid fins out, on a low plinth; and where the east road ran north of the street, a row
// of propellant spheres and a tracking dish.

import type { Env } from '../activities/activity';
import { C } from '../core';
import { box, CLAY_EDGE, type R } from '../draw';
import { blobShadow, rectShadow } from '../ground';
import { BOOSTER_H } from '../rocket/falconMesh';
import { STANCE } from '../rocket/legsFins';
import { drawFalcon } from '../rocket/rocketItem';
import { FnItem } from '../statics';

/** A sphere on short legs (a propellant tank) or on a tall frame (the water tower), drawn as a still item. */
export function sphere(env: Env, x: number, y: number, rad: number, legs: number) {
  const { pal } = env;
  const draw = (r: R) => {
    const ctx = r.ctx;
    const X = (x - y) * C, Y = (x + y) * 0.5;
    ctx.strokeStyle = pal.steel.right;
    ctx.lineWidth = 0.22;
    ctx.beginPath();
    for (const [dx, dy] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) {
      const lx = x + dx * rad * 0.62, ly = y + dy * rad * 0.62;
      ctx.moveTo((lx - ly) * C, (lx + ly) * 0.5);
      ctx.lineTo(X, Y - legs);
    }
    ctx.stroke();
    const cy = Y - legs - rad;
    const g = ctx.createRadialGradient(X - rad * 0.4, cy - rad * 0.45, rad * 0.1, X, cy, rad * 1.05);
    g.addColorStop(0, pal.white.top);
    g.addColorStop(0.6, pal.white.left);
    g.addColorStop(1, pal.white.right);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(X, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  };
  env.statics.push(new FnItem(x - rad, y - rad, 0, x + rad, y + rad, legs + rad * 2, draw, (ctx) => {
    const ox = x + 0.55 * (legs + rad), oy = y - 0.25 * (legs + rad);
    ctx.moveTo(((ox - oy) * C) + rad * 1.2, (ox + oy) * 0.5);
    ctx.ellipse((ox - oy) * C, (ox + oy) * 0.5, rad * 1.2, rad * 0.62, 0, 0, Math.PI * 2);
  }).still());
}

/** the booster on show: its axis, and the plinth's half width and height */
const SHOW = { x: 152, y: 27, half: 5.6, h: 0.5 };
const DISH = { x: 170, y: 14 };

export function buildLaunchExtras(env: Env, edge: string) {
  const { pal, statics: S } = env;

  const pose = { x: SHOW.x, y: SHOW.y, z: SHOW.h + STANCE, hx: 1, hy: 0, tip: 0, legs: 1, fins: 1, variant: 'booster' as const, sooty: true };
  const show = (r: R) => {
    const { x, y, half, h } = SHOW;
    box(r, x - half, y - half, 0, x + half, y + half, h, pal.concrete, { edge: CLAY_EDGE });
    drawFalcon(r, pal, pose);
  };
  S.push(
    new FnItem(SHOW.x - SHOW.half, SHOW.y - SHOW.half, 0, SHOW.x + SHOW.half, SHOW.y + SHOW.half, pose.z + BOOSTER_H, show, (ctx) =>
      rectShadow(ctx, SHOW.x, SHOW.y, 1, 0, 0.9, 0.9, BOOSTER_H, pose.z),
    ).still(),
  );
  // propellant spheres in a row, east of the pads
  for (const [x, y] of [[148, 5], [152, 1], [156, -3], [160, -7]]) sphere(env, x, y, 2.1, 1.8);

  // the tracking dish: a pedestal, a yoke and a dish tipped up towards the sky in the south-west
  const dish = (r: R) => {
    const ctx = r.ctx;
    const { x, y } = DISH;
    box(r, x - 0.9, y - 0.9, 0, x + 0.9, y + 0.9, 3.6, pal.white, { edge: CLAY_EDGE });
    const X = (x - y) * C, Y = (x + y) * 0.5 - 6.4;
    ctx.save();
    ctx.translate(X, Y);
    ctx.rotate(-0.42);
    // the back of the dish, then its face
    ctx.fillStyle = pal.white.right;
    ctx.beginPath();
    ctx.ellipse(0.35, 0.3, 3.5, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createLinearGradient(-3, -2, 3, 2);
    g.addColorStop(0, pal.white.left);
    g.addColorStop(1, pal.white.top);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.4, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
    // the feed on its struts
    ctx.strokeStyle = pal.steel.right;
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    for (const [sx, sy] of [[-2.6, 0.9], [2.6, 0.9], [0, -1.6]]) {
      ctx.moveTo(sx, sy);
      ctx.lineTo(-0.6, -2.4);
    }
    ctx.stroke();
    ctx.fillStyle = pal.steel.left;
    ctx.fillRect(-0.85, -2.7, 0.5, 0.5);
    ctx.restore();
  };
  S.push(new FnItem(DISH.x - 3.4, DISH.y - 3.4, 0, DISH.x + 3.4, DISH.y + 3.4, 9, dish, (ctx) => blobShadow(ctx, DISH.x + 2, DISH.y - 1, 2.4, 6)).still());
}
