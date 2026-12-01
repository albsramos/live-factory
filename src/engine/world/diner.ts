// With the launch site (the `spaceport` option), a mini Tesla Diner on the strip west of the factory road and south of
// the staff car park, after the one in Hollywood: a round building in brushed steel on an all-glass ground floor with people inside, a
// canopy lit white underneath and ringed with red neon, a deck behind glass, and a glowing crown on top. Beside it, by
// the road, a terrace with tables under parasols where staff sit, and Optimus robots carrying orders out to them from
// a serving counter. At night the glass glows warm, the bands glow and the terrace is lit. The rest of the strip is
// lawn, so the edge of a wide view never shows bare ground.
//
// The drum (drawn in dinerDrum.ts) is three items, each in a box of its own: the glass ground floor, the canopy with the
// deck's back half, and the crown with the deck's front half. The people inside the ground floor (dinerInside.ts) are
// drawn from its live overlay, not sorted; the robots keep to the terrace, outside the drum's box.

import type { Activity, Env } from '../activities/activity';
import { Looper } from '../activities/looper';
import { C } from '../core';
import { box, type Ctx, type R } from '../draw';
import { canopy as canopyDeck, DRUM, DRUM_H, GLASS_H, room, upper } from './dinerDrum';
import { DinerInside } from './dinerInside';
import { arcPts, blobShadow, groundPoly, groundRect } from '../ground';
import type { Palette } from '../palette';
import { Walker } from '../people/walker';
import { FnItem } from '../statics';

/** the drum's axis and radii (ground floor, canopy, upper drum, rooftop), and the terrace by the road */
export const DINER = { x: DRUM.x, y: DRUM.y, canopy: DRUM.canopy, upper: DRUM.crown };
const TERRACE = { x0: 33.2, y0: 143, x1: 42.6, y1: 162 };
/** tables on the terrace, in two columns either side of the robots' aisle (x 37.3) */
const TABLES = [[35, 146], [39.6, 146], [35, 151.5], [39.6, 151.5], [35, 157], [39.6, 157]];
const AISLE = 37.3;

const sx = (x: number, y: number) => (x - y) * C;
const sy = (x: number, y: number, z: number) => (x + y) * 0.5 - z;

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
  // the glass ground floor, with the people inside drawn live over the room; the canopy and the deck on it; the crown
  const inside = new DinerInside(pal, Math.floor(rng() * 1e9));
  const g = DRUM.glass;
  const floor = new FnItem(x - g, y - g, 0, x + g, y + g, GLASS_H, (r) => room(r, pal), (ctx) => blobShadow(ctx, x, y, canopy, DRUM_H)).still();
  floor.overlay = (r) => inside.draw(r);
  S.push(
    floor,
    new FnItem(x - canopy, y - canopy, GLASS_H, x + canopy, y + canopy, 6.6, (r) => canopyDeck(r, pal)).still(),
    new FnItem(x - ru, y - ru, 4.9, x + ru, y + ru, DRUM_H, (r) => upper(r, pal)).still(),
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
  return { acts: [...acts, inside], ground };
}

/** Whether a tree at (x, y) would stand on the diner's plaza or terrace (it is cleared). */
export function onDiner(x: number, y: number) {
  return Math.hypot(x - DINER.x, y - DINER.y) < DINER.canopy + 4 || (x > TERRACE.x0 - 2 && x < 44 && y > TERRACE.y0 - 2 && y < TERRACE.y1 + 2);
}
