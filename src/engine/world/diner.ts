// With the launch site (the `spaceport` option), a mini Tesla Diner on the strip west of the factory road and south of
// the staff car park, after the one in Hollywood: a round, stacked drum, a glass ground floor under a wide canopy
// with a red and a white band of light round it, an open deck with tables, and a smaller drum on top. Beside it, by
// the road, a terrace with tables under parasols where staff sit, and Optimus robots carrying orders out to them from
// a serving counter. At night the glass glows warm, the bands glow and the terrace is lit. The rest of the strip is
// lawn, so the edge of a wide view never shows bare ground.
//
// The drum is two items, each in a box of its own: the lower floor with the canopy and the deck (up to 5.2 m), and
// the upper drum on it. Nothing walks inside either: the robots keep to the terrace, outside the drum's box.

import type { Activity, Env } from '../activities/activity';
import { Looper } from '../activities/looper';
import { C } from '../core';
import { box, type Ctx, type R } from '../draw';
import { arcPts, blobShadow, groundPoly, groundRect } from '../ground';
import type { Palette } from '../palette';
import { Walker } from '../people/walker';
import { FnItem } from '../statics';

/** the drum's axis and radii (ground floor, canopy, upper drum, rooftop), and the terrace by the road */
export const DINER = { x: 25, y: 157, glass: 6.2, canopy: 7.6, upper: 4.6, cap: 3.2 };
const TERRACE = { x0: 33.2, y0: 143, x1: 42.6, y1: 162 };
/** tables on the terrace, in two columns either side of the robots' aisle (x 37.3) */
const TABLES = [[35, 146], [39.6, 146], [35, 151.5], [39.6, 151.5], [35, 157], [39.6, 157]];
const AISLE = 37.3;

const sx = (x: number, y: number) => (x - y) * C;
const sy = (x: number, y: number, z: number) => (x + y) * 0.5 - z;

/** The side of a drum (`r` round, from z0 up to z1) lit from the left, and its top. */
function drum(ctx: Ctx, r: number, z0: number, z1: number, cols: [string, string, string], top: string | null) {
  const X = sx(DINER.x, DINER.y), a = 1.2247 * r, b = 0.7071 * r;
  const Y0 = sy(DINER.x, DINER.y, z0), Y1 = sy(DINER.x, DINER.y, z1);
  const g = ctx.createLinearGradient(X - a, 0, X + a, 0);
  g.addColorStop(0, cols[0]);
  g.addColorStop(0.5, cols[1]);
  g.addColorStop(1, cols[2]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(X - a, Y1);
  ctx.lineTo(X - a, Y0);
  ctx.ellipse(X, Y0, a, b, 0, Math.PI, 0, true);
  ctx.lineTo(X + a, Y1);
  ctx.ellipse(X, Y1, a, b, 0, 0, Math.PI, false);
  ctx.fill();
  if (top) {
    ctx.fillStyle = top;
    ctx.beginPath();
    ctx.ellipse(X, Y1, a, b, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A band of light round the front of a drum at height z, glowing at night. */
function band(r: R, rad: number, z: number, color: string, w: number) {
  const ctx = r.ctx, X = sx(DINER.x, DINER.y), Y = sy(DINER.x, DINER.y, z);
  ctx.save();
  if (r.night) {
    ctx.shadowColor = color;
    ctx.shadowBlur = r.scale * 0.6;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(X, Y, 1.2247 * rad, 0.7071 * rad, 0, 0.04, Math.PI - 0.04);
  ctx.stroke();
  ctx.restore();
}

function lower(r: R, pal: Palette) {
  const ctx = r.ctx, { glass, canopy } = DINER;
  const w = r.night ? pal.windowNight : pal.window;
  drum(ctx, glass, 0, 3.6, [w[0], w[1], w[1]], null);
  // mullions round the glass, and the door at its front
  const X = sx(DINER.x, DINER.y), Y0 = sy(DINER.x, DINER.y, 0);
  ctx.strokeStyle = pal.white.right;
  ctx.lineWidth = 0.07;
  ctx.beginPath();
  for (let t = 0.2; t < Math.PI; t += 0.32) {
    const px = X + 1.2247 * glass * Math.cos(t), py = Y0 + 0.7071 * glass * Math.sin(t);
    ctx.moveTo(px, py);
    ctx.lineTo(px, py - 3.6);
  }
  ctx.stroke();
  ctx.fillStyle = r.night ? pal.windowNight[0] : pal.dark.right;
  ctx.fillRect(X - 0.9, Y0 + 0.7071 * glass - 2.7, 1.8, 2.7);
  // the canopy, the deck on it, and its two bands of light
  drum(ctx, canopy, 3.6, 4.4, [pal.white.top, pal.white.left, pal.white.right], pal.white.top);
  band(r, canopy + 0.02, 3.75, pal.diner.band, 0.26);
  band(r, canopy + 0.02, 4.2, pal.diner.red, 0.22);
  // tables round the deck, behind the upper drum and in front of it
  for (let t = 0; t < Math.PI * 2; t += Math.PI / 5) {
    const tx = DINER.x + 6.2 * Math.cos(t), ty = DINER.y + 6.2 * Math.sin(t);
    box(r, tx - 0.06, ty - 0.06, 4.4, tx + 0.06, ty + 0.06, 5.0, pal.steel);
    box(r, tx - 0.32, ty - 0.32, 5.0, tx + 0.32, ty + 0.32, 5.1, pal.white);
  }
}

function upper(r: R, pal: Palette) {
  const ctx = r.ctx;
  drum(ctx, DINER.upper, 4.4, 7.0, [pal.white.top, pal.white.left, pal.white.right], null);
  band(r, DINER.upper + 0.02, 6.2, pal.diner.red, 0.18);
  drum(ctx, DINER.cap, 7.0, 7.4, [pal.white.top, pal.white.left, pal.white.right], pal.white.top);
}

/** A table under a parasol. */
function parasol(r: R, pal: Palette, x: number, y: number) {
  box(r, x - 0.4, y - 0.4, 0, x + 0.4, y + 0.4, 0.75, pal.white);
  const ctx = r.ctx, X = sx(x, y);
  ctx.strokeStyle = pal.steel.right;
  ctx.lineWidth = 0.08;
  ctx.beginPath();
  ctx.moveTo(X, sy(x, y, 0.75));
  ctx.lineTo(X, sy(x, y, 2.5));
  ctx.stroke();
  ctx.fillStyle = pal.diner.parasol;
  ctx.beginPath();
  ctx.ellipse(X, sy(x, y, 2.5), 1.2247 * 1.4, 0.7071 * 1.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.white.right;
  ctx.beginPath();
  ctx.ellipse(X, sy(x, y, 2.55), 0.25, 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function buildDiner(env: Env): { acts: Activity[]; ground(ctx: Ctx): void } {
  const { pal, statics: S, rng } = env;
  const { x, y, canopy, upper: ru } = DINER;
  S.push(
    new FnItem(x - canopy, y - canopy, 0, x + canopy, y + canopy, 5.2, (r) => lower(r, pal), (ctx) => blobShadow(ctx, x, y, canopy, 7.4)).still(),
    new FnItem(x - ru, y - ru, 4.4, x + ru, y + ru, 7.4, (r) => upper(r, pal)).still(),
  );
  // the terrace: tables under parasols, staff at them, and the counter the robots serve from
  for (const [tx, ty] of TABLES) {
    S.push(new FnItem(tx - 1.4, ty - 1.4, 0, tx + 1.4, ty + 1.4, 2.7, (r) => parasol(r, pal, tx, ty), (ctx) => blobShadow(ctx, tx, ty, 1.2, 2.4)).still());
    for (const [dx, dy] of [[-0.78, 0], [0.78, 0], [0, -0.78], [0, 0.78]]) {
      // (not on the aisle side, where the robots come to the table)
      if (rng() < 0.3 || (tx < AISLE ? dx > 0 : dx < 0)) continue;
      const w = new Walker('person', pal, rng, tx + dx, ty + dy);
      w.stance = 'sit';
      w.face(-dx, -dy);
      env.crowd.add(w);
    }
  }
  S.push(new FnItem(35.6, 160.4, 0, 39.2, 161.6, 1.1, (r) => box(r, 35.6, 160.4, 0, 39.2, 161.6, 1.1, pal.white)).still());
  // two Optimus taking orders from the counter down the aisle to the tables, and back
  const acts: Activity[] = [[0, 2.6], [1, 1.4]].map(([k, wait]) => {
    const stops = k === 0 ? [146, 151.5] : [157, 151.5];
    return new Looper(env, 'robot', () => [
      { x: AISLE, y: 159.6, wait, face: [0, 1] as [number, number] },
      { x: AISLE, y: stops[0], wait: 2.2, face: [k === 0 ? -1 : 1, 0] as [number, number] },
      { x: AISLE, y: stops[1], wait: 1.8, face: [k === 0 ? 1 : -1, 0] as [number, number] },
    ], AISLE, 159.6);
  });
  // a few staff chatting on the plaza
  for (const [px, py, fx, fy] of [[31.5, 150.5, 1, 0], [32.6, 150.8, -1, 0], [17.4, 151.2, 1, 1], [18.2, 152.4, -1, -1]]) {
    const w = new Walker('person', pal, rng, px, py);
    w.stance = 'chat';
    w.face(fx, fy);
    env.crowd.add(w);
  }

  const ground = (ctx: Ctx) => {
    // lawn over the bare strip, out past the bottom of every view
    ctx.fillStyle = pal.lawn;
    ctx.beginPath();
    groundRect(ctx, 19.2, 140, 44, 262);
    ctx.fill();
    // the diner's plaza and the terrace
    ctx.fillStyle = pal.plaza;
    ctx.beginPath();
    groundPoly(ctx, arcPts(x, y, canopy + 1.8, 0, Math.PI * 2, 48));
    groundRect(ctx, TERRACE.x0, TERRACE.y0, TERRACE.x1, TERRACE.y1);
    groundRect(ctx, x + 6, y - 2, TERRACE.x0 + 0.5, y + 2);
    ctx.fill();
    if (pal.night) {
      // the warm light round the diner and over the terrace
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const [px, py, rad, a] of [[x + 3, y + 3, 13, 0.32], [(TERRACE.x0 + TERRACE.x1) / 2, 152, 9, 0.2]]) {
        ctx.save();
        ctx.translate(sx(px, py), sy(px, py, 0));
        ctx.scale(1, 0.5);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
        g.addColorStop(0, `rgba(255, 206, 140, ${a})`);
        g.addColorStop(1, 'rgba(255, 206, 140, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
        ctx.restore();
      }
      ctx.restore();
    }
  };
  return { acts, ground };
}

/** Whether a tree at (x, y) would stand on the diner's plaza or terrace (it is cleared). */
export function onDiner(x: number, y: number) {
  return Math.hypot(x - DINER.x, y - DINER.y) < DINER.canopy + 4 || (x > TERRACE.x0 - 2 && x < 44 && y > TERRACE.y0 - 2 && y < TERRACE.y1 + 2);
}
