// The launch site's lightning towers: a tall tapering lattice with a white mast on top, and an aviation beacon at the
// mast's tip, a small red light by day that glows and blinks at night. The lattice is baked; the beacon is drawn live
// over it, each tower blinking a little out of step with the others.

import { C } from '../core';
import type { Ctx, R } from '../draw';
import { blobShadow } from '../ground';
import type { Palette } from '../palette';
import { FnItem } from '../statics';

/** the lattice's height, the mast's on top of it, and the lattice's half width at the foot and the top */
const H = 30, MAST = 5, W0 = 1.3, W1 = 0.45;

const sx = (x: number, y: number) => (x - y) * C;
const sy = (x: number, y: number, z: number) => (x + y) * 0.5 - z;

function lattice(r: R, pal: Palette, x: number, y: number) {
  const ctx = r.ctx;
  const ring = (z: number) => {
    const w = W0 + (W1 - W0) * (z / H);
    return [[x - w, y - w], [x + w, y - w], [x + w, y + w], [x - w, y + w]].map(([px, py]) => [sx(px, py), sy(px, py, z)]);
  };
  const levels: number[][][] = [];
  for (let z = 0; z <= H + 0.01; z += 2.5) levels.push(ring(z));
  ctx.lineCap = 'round';
  // the legs and the bracing, the far side fainter
  for (const far of [true, false]) {
    ctx.strokeStyle = pal.steel.right;
    ctx.globalAlpha = far ? 0.45 : 1;
    ctx.lineWidth = far ? 0.08 : 0.12;
    ctx.beginPath();
    for (let i = 0; i < levels.length - 1; i++) {
      const a = levels[i], b = levels[i + 1];
      // corners 0,1 face away from the camera (−y); 1,2 and 2,3 face it
      for (const c of far ? [0, 1, 3] : [1, 2]) {
        const d = (c + 1) % 4;
        ctx.moveTo(a[c][0], a[c][1]);
        ctx.lineTo(b[d][0], b[d][1]);
        ctx.moveTo(a[c][0], a[c][1]);
        ctx.lineTo(b[c][0], b[c][1]);
        ctx.moveTo(b[c][0], b[c][1]);
        ctx.lineTo(b[d][0], b[d][1]);
      }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // the mast
  ctx.strokeStyle = pal.steel.right;
  ctx.lineWidth = 0.42;
  ctx.beginPath();
  ctx.moveTo(sx(x, y), sy(x, y, H));
  ctx.lineTo(sx(x, y), sy(x, y, H + MAST));
  ctx.stroke();
  ctx.strokeStyle = pal.white.top;
  ctx.lineWidth = 0.26;
  ctx.stroke();
}

function beacon(r: R, x: number, y: number, phase: number) {
  const ctx = r.ctx;
  const X = sx(x, y), Y = sy(x, y, H + MAST + 0.2);
  if (r.night) {
    // on for most of each 1.6 s, then off
    const on = ((r.t + phase) % 1.6) < 1.15;
    if (!on) return;
    const g = ctx.createRadialGradient(X, Y, 0, X, Y, 2.4);
    g.addColorStop(0, 'rgba(255, 90, 78, 0.75)');
    g.addColorStop(1, 'rgba(255, 90, 78, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(X - 2.4, Y - 2.4, 4.8, 4.8);
  }
  ctx.fillStyle = r.night ? '#ff6a5e' : '#e0574d';
  ctx.beginPath();
  ctx.arc(X, Y, 0.32, 0, Math.PI * 2);
  ctx.fill();
}

/** A lightning tower standing at (x, y), its beacon `phase` seconds out of step. */
export function lightningTower(pal: Palette, x: number, y: number, phase: number) {
  const it = new FnItem(x - W0, y - W0, 0, x + W0, y + W0, H + MAST + 0.6, (r) => lattice(r, pal, x, y), (ctx: Ctx) => {
    // a long thin shadow, as a lattice throws: the legs' shadow fading out along the light
    blobShadow(ctx, x + 4, y - 2, 0.6, H * 0.7);
  }).still();
  it.overlay = (r: R) => beacon(r, x, y, phase);
  return it;
}
