// How the Tesla Diner (diner.ts) is drawn, after the real one: a round building in brushed steel. The ground floor is
// all glass, the room inside showing through, warm at night. Over it a thick canopy whose underside is one wide band of
// white light, with two thin red neon lines round its fascia. On the canopy, a deck behind a glass balustrade, and
// over the deck a floating crown: a glowing drum ringed by two stacked steel bands.
//
// It is three items: the ground floor (`room`, baked, with the people inside and then the near `pane` drawn live over
// it by dinerInside.ts), the `canopy` with the deck's back half on it, and the crown (`upper`) with the deck's front
// half before it, so that the crown hides the back of the deck and the front of the deck stands before it.

import { C } from '../core';
import type { Ctx, R } from '../draw';
import type { Palette } from '../palette';

/** the drum's axis and its radii, and the heights of its floors */
export const DRUM = { x: 25, y: 157, glass: 6.2, canopy: 7.6, rail: 7.25, crown: 5.6, core: 4.4, top: 4.9 };
const Z = { canopy: 3.4, deck: 4.9, rail: 5.9, ring: 6.6, ring1: 7.3, cap: 7.6, cap1: 8.2 };
export const DRUM_H = Z.cap1;
/** the glass ground floor's height, up to the canopy */
export const GLASS_H = Z.canopy;

const X = (DRUM.x - DRUM.y) * C;
const Y = (z: number) => (DRUM.x + DRUM.y) * 0.5 - z;
const A = (r: number) => 1.2247 * r, B = (r: number) => 0.7071 * r;

/** brushed steel across a drum's width, lit from the left with a streak of reflected light */
function steel(ctx: Ctx, pal: Palette, r: number) {
  const k = pal.diner, g = ctx.createLinearGradient(X - A(r), 0, X + A(r), 0);
  g.addColorStop(0, k.steel[1]);
  g.addColorStop(0.18, k.steel[0]);
  g.addColorStop(0.27, k.sheen);
  g.addColorStop(0.36, k.steel[0]);
  g.addColorStop(0.7, k.steel[1]);
  g.addColorStop(1, k.steel[2]);
  return g;
}

/** The side of a drum from z0 up to z1, and optionally its top. */
function drum(ctx: Ctx, r: number, z0: number, z1: number, fill: string | CanvasGradient, top?: string) {
  ctx.fillStyle = fill;
  side(ctx, r, z0, z1);
  ctx.fill();
  if (top) {
    ctx.fillStyle = top;
    ctx.beginPath();
    ctx.ellipse(X, Y(z1), A(r), B(r), 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A line of light round the drum's front at height z, glowing at night (`glow` metres of blur at night). */
function line(r: R, rad: number, z: number, color: string, w: number, glow: number) {
  const ctx = r.ctx;
  ctx.save();
  if (r.night && glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = r.scale * glow;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.ellipse(X, Y(z), A(rad), B(rad), 0, 0.03, Math.PI - 0.03);
  ctx.stroke();
  ctx.restore();
}

/** The glass balustrade round the deck, the front half (angles 0…π) or the back. */
function rail(ctx: Ctx, pal: Palette, front: boolean) {
  const [a0, a1] = front ? [0, Math.PI] : [Math.PI, Math.PI * 2], r = DRUM.rail;
  ctx.fillStyle = pal.diner.rail;
  ctx.beginPath();
  ctx.ellipse(X, Y(Z.rail), A(r), B(r), 0, a0, a1);
  ctx.ellipse(X, Y(Z.deck), A(r), B(r), 0, a1, a0, true);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.diner.steel[0];
  ctx.lineWidth = 0.07;
  ctx.beginPath();
  ctx.ellipse(X, Y(Z.rail), A(r), B(r), 0, a0, a1);
  ctx.stroke();
}

/** The outline of a drum's side from z0 up to z1, as a path. */
function side(ctx: Ctx, r: number, z0: number, z1: number) {
  ctx.beginPath();
  ctx.moveTo(X - A(r), Y(z1));
  ctx.lineTo(X - A(r), Y(z0));
  ctx.ellipse(X, Y(z0), A(r), B(r), 0, Math.PI, 0, true);
  ctx.lineTo(X + A(r), Y(z1));
  ctx.ellipse(X, Y(z1), A(r), B(r), 0, 0, Math.PI, false);
}

/** Thin vertical mullions round a drum of radius `rad`, between angles a0 and a1. */
function mullions(ctx: Ctx, rad: number, a0: number, a1: number, color: string, w: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  for (let t = a0; t < a1; t += 0.3) {
    const mx = X + A(rad) * Math.cos(t), my = Y(0) + B(rad) * Math.sin(t);
    ctx.moveTo(mx, my);
    ctx.lineTo(mx, my - Z.canopy);
  }
  ctx.stroke();
}

/** The glass ground floor's outline: the clip for what is seen through it. */
export function glassShape(ctx: Ctx) {
  side(ctx, DRUM.glass, 0, Z.canopy);
}

/** The room inside the glass ground floor, light by day and glowing warm at night, the far side's mullions showing. */
export function room(r: R, pal: Palette) {
  const ctx = r.ctx, k = pal.diner, g0 = DRUM.glass;
  const [top, bottom] = r.night ? k.insideNight : k.inside;
  const fill = ctx.createLinearGradient(0, Y(Z.canopy), 0, Y(0) + B(g0));
  fill.addColorStop(0, top);
  fill.addColorStop(1, bottom);
  ctx.save();
  if (r.night) {
    ctx.shadowColor = top;
    ctx.shadowBlur = r.scale * 1.6;
  }
  glassShape(ctx);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  ctx.save();
  glassShape(ctx);
  ctx.clip();
  mullions(ctx, g0, Math.PI + 0.15, Math.PI * 2, k.far, 0.05);
  ctx.restore();
}

/** The near pane, over the room and the people in it: a light tint, the sky reflected across it in slanting streaks,
 * slender mullions and a thin steel sill. */
export function pane(r: R, pal: Palette) {
  const ctx = r.ctx, k = pal.diner, g0 = DRUM.glass;
  ctx.save();
  glassShape(ctx);
  ctx.clip();
  const tint = ctx.createLinearGradient(X - A(g0), 0, X + A(g0), 0);
  tint.addColorStop(0, k.tint[0]);
  tint.addColorStop(0.5, k.tint[1]);
  tint.addColorStop(1, k.tint[0]);
  ctx.fillStyle = tint;
  ctx.fillRect(X - A(g0), Y(Z.canopy) - B(g0), A(g0) * 2, Z.canopy + B(g0) * 2);
  ctx.fillStyle = k.reflect;
  for (const [u, w] of [[-0.62, 1.1], [-0.38, 0.35], [0.12, 1.6], [0.48, 0.5]]) {
    const sx = X + A(g0) * u;
    ctx.beginPath();
    ctx.moveTo(sx, Y(Z.canopy) + 1.5);
    ctx.lineTo(sx + w, Y(Z.canopy) + 1.5);
    ctx.lineTo(sx + w - 2.6, Y(0) + B(g0));
    ctx.lineTo(sx - 2.6, Y(0) + B(g0));
    ctx.fill();
  }
  ctx.restore();
  mullions(ctx, g0, 0.15, Math.PI, k.steel[0], 0.07);
  drum(ctx, g0 + 0.04, 0, 0.18, steel(ctx, pal, g0));
}

/** The canopy over the ground floor, and the deck's back half on it. */
export function canopy(r: R, pal: Palette) {
  const ctx = r.ctx, k = pal.diner;
  // its fascia in steel, the band of white light along its underside, two red neon lines round it
  drum(ctx, DRUM.canopy, Z.canopy, Z.deck, steel(ctx, pal, DRUM.canopy), k.steel[1]);
  line(r, DRUM.canopy - 0.05, Z.canopy + 0.12, k.band, 0.32, 1.4);
  line(r, DRUM.canopy + 0.01, Z.canopy + 0.75, k.red, 0.1, 0.5);
  line(r, DRUM.canopy + 0.01, Z.canopy + 1.08, k.red, 0.1, 0.5);
  rail(ctx, pal, false);
}

export function upper(r: R, pal: Palette) {
  const ctx = r.ctx, k = pal.diner;
  // the crown: a glowing core, ringed by a steel band, a gap where it shows, and a second band capped over it
  ctx.save();
  if (r.night) {
    ctx.shadowColor = k.glow;
    ctx.shadowBlur = r.scale * 1.2;
  }
  drum(ctx, DRUM.core, Z.deck, Z.cap, k.glow);
  ctx.restore();
  drum(ctx, DRUM.crown, Z.ring, Z.ring1, steel(ctx, pal, DRUM.crown), k.steel[1]);
  drum(ctx, DRUM.core, Z.ring1, Z.cap, k.glow);
  drum(ctx, DRUM.top, Z.cap, Z.cap1, steel(ctx, pal, DRUM.top), k.steel[0]);
  // and the deck's front half, before it
  rail(ctx, pal, true);
}
