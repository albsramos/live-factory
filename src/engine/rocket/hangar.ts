// The launch site's hangars: long boxes with roll-up doors in their +y face (the face the camera sees), through which
// the strongbacks roll their rockets in and out. A rocket half through a door is drawn after the hangar, clipped so
// that the part inside shows only through the open door.

import { C } from '../core';
import { onFaceY, type Ctx, type R } from '../draw';
import type { Palette } from '../palette';

export interface Door {
  x0: number;
  x1: number;
  h: number;
}

export interface Hangar {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  h: number;
  doors: Door[];
  /** how far each door is rolled up, 0 … 1 */
  open: number[];
}

/** The doors on the hangar's front, drawn over its baked box: the dark inside below a door, its ribbed panel above. */
export function drawDoor(r: R, pal: Palette, hg: Hangar) {
  onFaceY(r, hg.x0, hg.x1, hg.y1, hg.h, (ctx) => {
    hg.doors.forEach((d, i) => {
      const u0 = d.x0 - hg.x0, w = d.x1 - d.x0, top = hg.h - d.h;
      const up = d.h * hg.open[i];
      // the frame round the opening
      ctx.fillStyle = pal.white.right;
      ctx.fillRect(u0 - 0.25, top - 0.3, w + 0.5, d.h + 0.3);
      // what shows of the inside, under the rolled-up door
      if (up > 0) {
        ctx.fillStyle = r.night ? '#3a3226' : pal.interiorWall;
        ctx.fillRect(u0, hg.h - up, w, up);
        ctx.fillStyle = pal.interiorFloor;
        ctx.fillRect(u0, hg.h - Math.min(up, 0.9), w, Math.min(up, 0.9));
      }
      // the door's panel, rolled up into the top of the opening
      const panel = d.h - up;
      if (panel > 0) {
        ctx.fillStyle = pal.concrete.left;
        ctx.fillRect(u0, top, w, panel);
        ctx.fillStyle = pal.concrete.right;
        for (let v = top + 0.45; v < top + panel - 0.05; v += 0.45) ctx.fillRect(u0, v, w, 0.06);
      }
    });
  });
}

/** The screen outline of the hangar's box, as world points (x, y, z). */
function outline(hg: Hangar) {
  const { x0, y0, x1, y1, h } = hg;
  return [[x0, y0, h], [x1, y0, h], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], [x0, y1, h]];
}

const sx = (p: number[]) => (p[0] - p[1]) * C;
const sy = (p: number[]) => (p[0] + p[1]) * 0.5 - p[2];

/**
 * Clip the canvas to everything but the hangar's outline, except the open part of door `i`: something half through
 * the door then shows in front of the hangar, and through the opening, but not through its walls or roof.
 */
export function clipToDoor(ctx: Ctx, hg: Hangar, i: number) {
  ctx.beginPath();
  ctx.rect(-1e4, -1e4, 2e4, 2e4);
  const o = outline(hg);
  ctx.moveTo(sx(o[0]), sy(o[0]));
  for (let k = 1; k < o.length; k++) ctx.lineTo(sx(o[k]), sy(o[k]));
  ctx.closePath();
  const d = hg.doors[i], up = d.h * hg.open[i];
  if (up > 0) {
    const pts = [[d.x0, hg.y1, up], [d.x1, hg.y1, up], [d.x1, hg.y1, 0], [d.x0, hg.y1, 0]];
    ctx.moveTo(sx(pts[0]), sy(pts[0]));
    for (let k = 1; k < 4; k++) ctx.lineTo(sx(pts[k]), sy(pts[k]));
    ctx.closePath();
  }
  ctx.clip('evenodd');
}
