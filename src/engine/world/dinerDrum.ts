// How the Tesla Diner (diner.ts) is drawn, after the real one: a round building in brushed steel. The ground floor is
// glass between broad steel columns, warm inside at night. Over it a thick canopy whose underside is one wide band of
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
  ctx.beginPath();
  ctx.moveTo(X - A(r), Y(z1));
  ctx.lineTo(X - A(r), Y(z0));
  ctx.ellipse(X, Y(z0), A(r), B(r), 0, Math.PI, 0, true);
  ctx.lineTo(X + A(r), Y(z1));
  ctx.ellipse(X, Y(z1), A(r), B(r), 0, 0, Math.PI, false);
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

export function lower(r: R, pal: Palette) {
  const ctx = r.ctx, k = pal.diner;
  // the ground floor: glass, warm inside at night, between broad steel columns
  const w = r.night ? pal.windowNight : pal.window;
  const g = ctx.createLinearGradient(X - A(DRUM.glass), 0, X + A(DRUM.glass), 0);
  g.addColorStop(0, w[0]);
  g.addColorStop(1, w[1]);
  drum(ctx, DRUM.glass, 0, Z.canopy, g);
  for (let t = 0.22; t < Math.PI; t += 0.52) {
    const cx = X + A(DRUM.glass) * Math.cos(t), cy = Y(0) + B(DRUM.glass) * Math.sin(t);
    const cw = 0.55 * Math.sin(t) + 0.15;
    const cg = ctx.createLinearGradient(cx - cw, 0, cx + cw, 0);
    cg.addColorStop(0, k.steel[0]);
    cg.addColorStop(0.4, k.sheen);
    cg.addColorStop(1, k.steel[2]);
    ctx.fillStyle = cg;
    ctx.fillRect(cx - cw, cy - Z.canopy, cw * 2, Z.canopy);
  }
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
