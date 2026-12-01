// The engines' flame: a flickering tongue of fire under the base of a rocket, nine engines' worth at lift-off and one
// engine's for a landing burn, and at night a glow it throws on the ground below.

import { C } from '../core';
import type { Ctx, R } from '../draw';

/**
 * Draw the flame before the rocket, from a little inside its engine skirt so that the skirt's round bottom edge (and
 * the bells under it) make the flame's top: from (x, y, z), `len` metres long (it is cut short where it reaches the
 * ground, `floor` metres up) and `w` wide at the nozzles.
 */
export function drawFlame(r: R, x: number, y: number, z: number, len: number, w: number, floor = 0) {
  const ctx = r.ctx;
  const t = r.t;
  const k = 1 + 0.07 * Math.sin(t * 47) + 0.05 * Math.sin(t * 29 + 1.3);
  const reach = Math.min(len * k, Math.max(0.2, z - floor + 0.3));
  const X = (x - y) * C, Y = (x + y) * 0.5 - z;
  const tongue = (width: number, length: number, c0: string, c1: string, c2: string) => {
    const g = ctx.createLinearGradient(X, Y, X, Y + length);
    g.addColorStop(0, c0);
    g.addColorStop(0.35, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(X - width / 2, Y);
    ctx.quadraticCurveTo(X - width * 0.62, Y + length * 0.45, X, Y + length);
    ctx.quadraticCurveTo(X + width * 0.62, Y + length * 0.45, X + width / 2, Y);
    ctx.closePath();
    ctx.fill();
  };
  // the outer flame, then its hot core
  tongue(w, reach, 'rgba(255, 236, 190, 0.95)', 'rgba(255, 168, 82, 0.8)', 'rgba(255, 120, 50, 0)');
  tongue(w * 0.55, reach * 0.62, 'rgba(255, 255, 250, 1)', 'rgba(255, 238, 186, 0.9)', 'rgba(255, 210, 140, 0)');
  // where it hits the ground, a splash of light spreading sideways
  if (len * k > z - floor) {
    const s = Math.min(1, (len * k - (z - floor)) / 6);
    const gy = Y + (z - floor);
    const g = ctx.createRadialGradient(X, gy, 0, X, gy, w * 3);
    g.addColorStop(0, `rgba(255, 228, 170, ${0.9 * s})`);
    g.addColorStop(1, 'rgba(255, 150, 70, 0)');
    ctx.fillStyle = g;
    ctx.save();
    ctx.translate(X, gy);
    ctx.scale(1, 0.5);
    ctx.translate(-X, -gy);
    ctx.fillRect(X - w * 3, gy - w * 3, w * 6, w * 6);
    ctx.restore();
  }
}

/** At night, the glow of a flame `h` metres above the ground at (x, y): wide and warm, fading as it climbs. */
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
  g.addColorStop(0, `rgba(255, 176, 96, ${0.55 * k})`);
  g.addColorStop(0.4, `rgba(255, 140, 70, ${0.22 * k})`);
  g.addColorStop(1, 'rgba(255, 120, 60, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
  ctx.restore();
}
