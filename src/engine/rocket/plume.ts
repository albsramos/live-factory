// The engines' fire: out of each bell's mouth a short white-hot jet, the jets merging below into one blue-white plume
// that tapers away, nine engines' worth at lift-off and the centre one for a landing burn; the plume's hot core again
// over the smoke, so the smoke never hides it; and at night a glow it throws on the ground below.

import { C } from '../core';
import type { Ctx, R } from '../draw';
import { BELL, ENGINES } from './falconMesh';

/** The engines in screen offsets from the axis, back to front, so the nearer jets draw over the farther. */
const AT = [...ENGINES].map(([l, w]) => [(l - w) * C, (l + w) * 0.5]).sort((a, b) => a[1] - b[1]);
/** how far below the bells' mouths the front ones reach on the screen: the plume's core starts under them */
const FRONT = Math.max(...AT.map(([, y]) => y));

const flicker = (t: number) => 1 + 0.07 * Math.sin(t * 47) + 0.05 * Math.sin(t * 29 + 1.3);

/** A tongue of fire from (X, Y) down: `width` across at its top, `length` long, swelling a little and then tapering. */
function tongue(ctx: Ctx, X: number, Y: number, width: number, length: number, c0: string, c1: string, c2: string) {
  const g = ctx.createLinearGradient(X, Y, X, Y + length);
  g.addColorStop(0, c0);
  g.addColorStop(0.3, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(X - width / 2, Y);
  ctx.bezierCurveTo(X - width * 0.62, Y + length * 0.12, X - width * 0.5, Y + length * 0.55, X, Y + length);
  ctx.bezierCurveTo(X + width * 0.5, Y + length * 0.55, X + width * 0.62, Y + length * 0.12, X + width / 2, Y);
  ctx.closePath();
  ctx.fill();
}

/**
 * Draw the fire before the rocket, so the bells hang over the tops of their jets: under a rocket whose skirt's base is
 * at (x, y, z), `len` metres long below the bells (cut short where it reaches the ground, `floor` metres up), out of
 * all nine engines or the centre one.
 */
export function drawFlame(r: R, x: number, y: number, z: number, len: number, nine: boolean, floor = 0) {
  const ctx = r.ctx;
  const k = flicker(r.t);
  const exit = z + BELL.exit;
  const reach = Math.min(len * k, Math.max(0.2, exit - floor + 0.3));
  const X = (x - y) * C, Y = (x + y) * 0.5 - exit;
  // the merged plume, as wide as the engines at its top, and its hot core
  const w = nine ? 1.7 : 0.4;
  tongue(ctx, X, Y + 0.1, w, reach, 'rgba(200, 228, 255, 0.9)', 'rgba(92, 162, 255, 0.8)', 'rgba(60, 96, 255, 0)');
  tongue(ctx, X, Y + 0.2, w * 0.5, reach * 0.6, 'rgba(240, 250, 255, 0.95)', 'rgba(190, 228, 255, 0.85)', 'rgba(150, 205, 255, 0)');
  // each engine's jet out of its bell's mouth, white-hot, with the mouth's glowing rim
  const jl = Math.min(reach, (nine ? 2.6 : 2) * k);
  for (const [ox, oy] of nine ? AT : [[0, 0]]) {
    const sx = X + ox, sy = Y + oy;
    tongue(ctx, sx, sy, BELL.r * 1.9, jl, 'rgba(255, 255, 255, 1)', 'rgba(214, 238, 255, 0.95)', 'rgba(140, 195, 255, 0)');
    ctx.fillStyle = 'rgba(235, 246, 255, 0.95)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, BELL.r * 1.05, BELL.r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // where it hits the ground, a splash of light spreading sideways
  if (len * k > exit - floor) {
    const s = Math.min(1, (len * k - (exit - floor)) / 6);
    const gy = Y + (exit - floor);
    const g = ctx.createRadialGradient(X, gy, 0, X, gy, w * 4);
    g.addColorStop(0, `rgba(205, 232, 255, ${0.9 * s})`);
    g.addColorStop(1, 'rgba(80, 130, 255, 0)');
    ctx.fillStyle = g;
    ctx.save();
    ctx.translate(X, gy);
    ctx.scale(1, 0.5);
    ctx.translate(-X, -gy);
    ctx.fillRect(X - w * 4, gy - w * 4, w * 8, w * 8);
    ctx.restore();
  }
}

/**
 * The plume's hot core and a halo round it, added over the smoke once it is drawn (so a puff drifting across never
 * hides the fire), from just below the nearest bells' mouths so it never paints over the engines themselves.
 */
export function flameOver(r: R, x: number, y: number, z: number, len: number, nine: boolean, floor = 0) {
  const ctx = r.ctx;
  const k = flicker(r.t);
  const exit = z + BELL.exit;
  const reach = Math.min(len * k, Math.max(0.2, exit - floor + 0.3));
  const X = (x - y) * C, Y = (x + y) * 0.5 - exit + (nine ? FRONT : 0) + 0.15;
  const w = nine ? 1.7 : 0.4;
  if (reach < 0.5) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const hy = Y + reach * 0.25, hr = w * 2.4;
  const halo = ctx.createRadialGradient(X, hy, 0, X, hy, hr);
  halo.addColorStop(0, 'rgba(110, 170, 255, 0.4)');
  halo.addColorStop(1, 'rgba(60, 100, 255, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(X - hr, hy - hr, hr * 2, hr * 2);
  tongue(ctx, X, Y, w * 0.55, reach * 0.65, 'rgba(225, 242, 255, 0.8)', 'rgba(120, 180, 255, 0.5)', 'rgba(70, 110, 255, 0)');
  ctx.restore();
}

/** At night, the glow of a flame `h` metres above the ground at (x, y): wide and cool, fading as it climbs. */
export function flameGlow(ctx: Ctx, x: number, y: number, h: number, power: number) {
  const k = power / (1 + Math.max(0, h) / 14);
  if (k < 0.02) return;
  const X = (x - y) * C, Y = (x + y) * 0.5;
  const rad = 16 + Math.max(0, h) * 0.4;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(X, Y);
  ctx.scale(1, 0.5);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
  g.addColorStop(0, `rgba(120, 175, 255, ${0.5 * k})`);
  g.addColorStop(0.4, `rgba(80, 130, 255, ${0.2 * k})`);
  g.addColorStop(1, 'rgba(60, 100, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
  ctx.restore();
}
