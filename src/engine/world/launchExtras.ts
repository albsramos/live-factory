// A sphere on a column or on legs, for the launch site (launchSite.ts): its water tower.

import type { Env } from '../activities/activity';
import { C } from '../core';
import type { R } from '../draw';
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
