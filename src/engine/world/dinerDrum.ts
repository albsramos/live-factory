// How the Tesla Diner (diner.ts) is drawn, after the real one: a round building in brushed steel. The ground floor is
// all glass, the room and its counter showing through, warm inside at night. Over it a thick canopy whose underside is one wide band of
// white light, with two thin red neon lines round its fascia. On the canopy, a deck behind a glass balustrade with
// people standing at it, and over the deck a floating crown: a glowing drum ringed by two stacked steel bands.
//
// It is two items: `lower` (the ground floor, the canopy, and the deck's back half) and `upper` (the crown, then the
// deck's front half over it), so that the crown hides the back of the deck and the front of the deck stands before it.

import { C } from '../core';
import type { Ctx, R } from '../draw';
import type { Palette } from '../palette';

/** the drum's axis and its radii, and the heights of its floors */
export const DRUM = { x: 25, y: 157, glass: 6.2, canopy: 7.6, rail: 7.25, crown: 5.6, core: 4.4, top: 4.9 };
const Z = { canopy: 3.4, deck: 4.9, rail: 5.9, ring: 6.6, ring1: 7.3, cap: 7.6, cap1: 8.2 };
export const DRUM_H = Z.cap1;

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

/** People standing at the deck's balustrade, along the front half or the back. */
function people(ctx: Ctx, pal: Palette, front: boolean) {
  ctx.fillStyle = pal.diner.figure;
  for (let i = 0; i < 7; i++) {
    const t = (front ? 0.35 : Math.PI + 0.5) + i * 0.4 + (i % 3) * 0.07;
    const px = X + A(6.6) * Math.cos(t), py = Y(Z.deck) + B(6.6) * Math.sin(t);
    const h = 1.25 + (i % 2) * 0.15;
    ctx.fillRect(px - 0.14, py - h + 0.26, 0.28, h - 0.26);
    ctx.beginPath();
    ctx.arc(px, py - h + 0.08, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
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

/**
 * The ground floor, all glass: the room inside (light by day, warm at night) with the far side's mullions and people
 * at tables along the window showing through, then the near pane's tint, sky reflected across it in slanting streaks,
 * its slender mullions and a thin steel sill.
 */
function glassFloor(r: R, pal: Palette) {
  const ctx = r.ctx, k = pal.diner, g0 = DRUM.glass;
  const [top, bottom] = r.night ? k.insideNight : k.inside;
  const room = ctx.createLinearGradient(0, Y(Z.canopy), 0, Y(0) + B(g0));
  room.addColorStop(0, top);
  room.addColorStop(1, bottom);
  side(ctx, g0, 0, Z.canopy);
  ctx.fillStyle = room;
  if (r.night) {
    ctx.save();
    ctx.shadowColor = top;
    ctx.shadowBlur = r.scale * 1.6;
    ctx.fill();
    ctx.restore();
  } else ctx.fill();
  ctx.save();
  side(ctx, g0, 0, Z.canopy);
  ctx.clip();
  // the far side, seen through the near pane
  mullions(ctx, g0, Math.PI + 0.15, Math.PI * 2, k.far, 0.05);
  // people at tables along the window
  ctx.fillStyle = k.figure;
  for (let i = 0; i < 9; i++) {
    const t = 0.35 + i * 0.3 + (i % 2) * 0.06, px = X + A(5.1) * Math.cos(t), py = Y(0) + B(5.1) * Math.sin(t);
    ctx.fillRect(px - 0.17, py - 1.2, 0.34, 0.9);
    ctx.beginPath();
    ctx.arc(px, py - 1.35, 0.17, 0, Math.PI * 2);
    ctx.fill();
  }
  // the near pane: a light tint, and the sky reflected across it in slanting streaks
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
  // a thin steel sill round its foot
  drum(ctx, g0 + 0.04, 0, 0.18, steel(ctx, pal, g0));
}

export function lower(r: R, pal: Palette) {
  const ctx = r.ctx, k = pal.diner;
  glassFloor(r, pal);
  // the canopy: its fascia in steel, the band of white light along its underside, two red neon lines round it
  drum(ctx, DRUM.canopy, Z.canopy, Z.deck, steel(ctx, pal, DRUM.canopy), k.steel[1]);
  line(r, DRUM.canopy - 0.05, Z.canopy + 0.12, k.band, 0.32, 1.4);
  line(r, DRUM.canopy + 0.01, Z.canopy + 0.75, k.red, 0.1, 0.5);
  line(r, DRUM.canopy + 0.01, Z.canopy + 1.08, k.red, 0.1, 0.5);
  // the deck's back half
  rail(ctx, pal, false);
  people(ctx, pal, false);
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
  people(ctx, pal, true);
  rail(ctx, pal, true);
}
