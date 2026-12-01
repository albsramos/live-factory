// With the launch site (the `spaceport` option), a Megapack farm on the strip between the factory road's pavement
// (x 53.5) and the avenue's (x 66.5), south of the construction site: the batteries that store the site's power. At
// its north end a fenced substation (a transformer with its radiator fins and bushings, a gantry the lines come in
// on, and a small control house); south of it four columns of Megapacks, in back-to-back pairs either side of a
// service aisle with a cable trench down it, where an Optimus walks its rounds. A low fence keeps the walkers on
// their pavements. At night each Megapack shows a green status light and the substation is lit.
//
// Everything stands clear of the pavements' walk lines and of the aisle the robot walks, so nothing that moves is
// ever inside another item's box.

import { Looper } from '../activities/looper';
import type { Activity, Env } from '../activities/activity';
import { C } from '../core';
import { box, CLAY_EDGE, type Ctx, onFaceX, onFaceY, type R } from '../draw';
import { groundRect } from '../ground';
import { BoxItem, FnItem } from '../statics';

/** the farm's fenced land, the substation's south edge, and where the Megapack rows start and stop (y) */
export const FARM = { x0: 54.8, x1: 65.3, y0: 102, sub: 111.5, rows: 113, end: 162 };
/** the columns of Megapacks (x0, x1): two back-to-back pairs either side of the aisle, which runs down x 60 */
const COLS = [[55.3, 56.9], [57.15, 58.75], [61.25, 62.85], [63.1, 64.7]];
const AISLE = 60;
/** a Megapack's length along y, the gap between them, and its height */
const LEN = 5.1, GAP = 0.75, H = 2.45;

/** A Megapack's doors and vents, on its long +x face and its short +y end. */
function packFaces(r: R, x1: number, y0: number, y1: number, x0: number, dark: string, line: string) {
  onFaceX(r, x1, y0, y1, H, (ctx, w) => {
    // six doors, a vent band under the roof, and a dark louvre low on each
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.04;
    ctx.beginPath();
    for (let k = 1; k < 6; k++) {
      ctx.moveTo((w * k) / 6, 0.32);
      ctx.lineTo((w * k) / 6, H - 0.12);
    }
    ctx.stroke();
    ctx.fillStyle = dark;
    ctx.fillRect(0.12, 0.08, w - 0.24, 0.16);
    for (let k = 0; k < 6; k++) ctx.fillRect((w * k) / 6 + 0.22, H - 0.75, w / 6 - 0.44, 0.38);
  });
  onFaceY(r, x0, x1, y1, H, (ctx, w) => {
    ctx.fillStyle = dark;
    ctx.fillRect(0.18, 0.5, w - 0.36, 1.3);
  });
}

/** The substation: the transformer, the gantry and the control house. */
function substation(env: Env) {
  const { pal, statics: S } = env;
  // the control house, white with a dark band of windows
  S.push(new BoxItem(55.4, 103, 0, 57.8, 106.4, 2.8, pal.white, { edge: CLAY_EDGE }, (r) => {
    onFaceX(r, 57.8, 103, 106.4, 2.8, (ctx, w) => {
      ctx.fillStyle = r.night ? pal.windowNight[0] : pal.dark.right;
      ctx.fillRect(0.4, 0.7, w - 0.8, 0.55);
    });
  }));
  // the transformer: a dark tank with radiator fins down its sides, three bushings on top
  S.push(new BoxItem(58.9, 104, 0, 61.6, 107.6, 2.3, pal.steel, { edge: CLAY_EDGE }, (r) => {
    for (const [face, w0] of [[0, 3.6], [1, 2.7]] as const) {
      const fin = (ctx: Ctx, w: number) => {
        ctx.strokeStyle = pal.night ? 'rgba(0, 0, 0, 0.35)' : 'rgba(110, 114, 126, 0.5)';
        ctx.lineWidth = 0.09;
        ctx.beginPath();
        for (let u = 0.25; u < w - 0.1; u += 0.3) {
          ctx.moveTo(u, 0.35);
          ctx.lineTo(u, 2.1);
        }
        ctx.stroke();
      };
      if (face === 0) onFaceX(r, 61.6, 104, 104 + w0, 2.3, fin);
      else onFaceY(r, 58.9, 58.9 + w0, 107.6, 2.3, fin);
    }
  }));
  const bushings = [104.9, 105.8, 106.7];
  S.push(new FnItem(59.9, 104.6, 2.3, 60.7, 107.1, 3.7, (r) => {
    for (const y of bushings) {
      box(r, 60.15, y - 0.12, 2.3, 60.45, y + 0.12, 3.4, pal.white);
      box(r, 60.1, y - 0.17, 3.4, 60.5, y + 0.17, 3.55, pal.steel);
    }
  }).still());
  // the gantry the lines come in on, and the lines down to the bushings
  const gx = 63.6, gy = [103.6, 108.4], top = 6.2;
  for (const y of gy) S.push(new BoxItem(gx - 0.15, y - 0.15, 0, gx + 0.15, y + 0.15, top, pal.steel));
  S.push(new FnItem(gx - 0.15, gy[0] - 0.15, top, gx + 0.15, gy[1] + 0.15, top + 0.3, (r) => box(r, gx - 0.15, gy[0] - 0.15, top, gx + 0.15, gy[1] + 0.15, top + 0.3, pal.steel)).still());
  const wires = new FnItem(60.3, 104.6, 3.5, gx, 107.1, top, (r) => {
    const ctx = r.ctx;
    ctx.strokeStyle = pal.night ? 'rgba(160, 166, 180, 0.6)' : 'rgba(96, 100, 112, 0.6)';
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    for (const y of bushings) {
      const a = [(gx - y) * C, (gx + y) * 0.5 - top + 0.05], b = [(60.3 - y) * C, (60.3 + y) * 0.5 - 3.55];
      ctx.moveTo(a[0], a[1]);
      ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.5, b[0], b[1]);
    }
    ctx.stroke();
  }).still();
  S.push(wires);
}

/** A low fence on posts along x = `x`, from y0 to y1. */
function fence(env: Env, x: number, y0: number, y1: number) {
  const { pal, statics: S } = env;
  S.push(new FnItem(x - 0.05, y0, 0, x + 0.05, y1, 1.6, (r) => {
    const ctx = r.ctx;
    const P = (y: number, z: number) => [(x - y) * C, (x + y) * 0.5 - z];
    ctx.strokeStyle = pal.steel.right;
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    for (let y = y0; y <= y1 + 0.01; y += 2.5) {
      const [a, b] = [P(y, 0), P(y, 1.5)];
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
    }
    for (const z of [0.55, 1.45]) {
      const [a, b] = [P(y0, z), P(y1, z)];
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
    }
    ctx.stroke();
    // the mesh between the rails, faint
    ctx.fillStyle = pal.night ? 'rgba(120, 126, 140, 0.12)' : 'rgba(150, 154, 166, 0.14)';
    const [a, b, c, d] = [P(y0, 0.1), P(y1, 0.1), P(y1, 1.45), P(y0, 1.45)];
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.lineTo(d[0], d[1]);
    ctx.fill();
  }).still());
}

export function buildMegapackFarm(env: Env): { acts: Activity[]; ground(ctx: Ctx): void } {
  const { pal, statics: S } = env;
  substation(env);
  // the Megapacks: white cabinets in columns, a green status light on each at night
  for (const [x0, x1] of COLS) {
    for (let y = FARM.rows; y + LEN <= FARM.end; y += LEN + GAP) {
      const y0 = y, y1 = y + LEN;
      const b = new BoxItem(x0, y0, 0, x1, y1, H, pal.white, { edge: CLAY_EDGE }, (r) => packFaces(r, x1, y0, y1, x0, r.night ? pal.dark.left : pal.dark.right, r.night ? 'rgba(0, 0, 0, 0.35)' : 'rgba(120, 124, 136, 0.35)'));
      b.live((r) => {
        if (!r.night) return;
        const ctx = r.ctx, X = (x1 - (y1 - 0.4)) * C, Y = (x1 + y1 - 0.4) * 0.5 - (H - 0.16);
        const g = ctx.createRadialGradient(X, Y, 0, X, Y, 0.5);
        g.addColorStop(0, 'rgba(120, 255, 160, 0.95)');
        g.addColorStop(1, 'rgba(120, 255, 160, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(X - 0.5, Y - 0.5, 1, 1);
      });
      S.push(b);
    }
  }
  fence(env, FARM.x0, FARM.y0, FARM.end + 1);
  fence(env, FARM.x1, FARM.y0, FARM.end + 1);
  // an Optimus walking the aisle, stopping to look over the cabinets either side
  const stops = [116, 127.5, 139, 150.5];
  const rounds = new Looper(env, 'robot', () => [
    ...stops.map((y, i) => ({ x: AISLE, y, wait: 2.5, face: [i % 2 ? 1 : -1, 0] as [number, number] })),
    ...stops.slice(0, -1).reverse().map((y, i) => ({ x: AISLE, y, wait: 2, face: [i % 2 ? -1 : 1, 0] as [number, number] })),
  ], AISLE, stops[0]);

  const ground = (ctx: Ctx) => {
    // the farm's gravel, the substation's pad, and the cable trench down the aisle with its cover plates
    ctx.fillStyle = pal.pad;
    ctx.beginPath();
    groundRect(ctx, FARM.x0, FARM.y0, FARM.x1, FARM.end + 1);
    ctx.fill();
    ctx.fillStyle = pal.concrete.top;
    ctx.beginPath();
    groundRect(ctx, 55.2, 102.6, 64.9, 109.4);
    ctx.fill();
    ctx.fillStyle = pal.concrete.right;
    ctx.beginPath();
    groundRect(ctx, AISLE - 0.9, 107.6, AISLE - 0.3, FARM.end);
    groundRect(ctx, AISLE + 0.3, 107.6, AISLE + 0.9, FARM.end);
    ctx.fill();
    ctx.strokeStyle = pal.pad;
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    for (let y = 108.4; y < FARM.end; y += 1.2) {
      for (const x of [AISLE - 0.9, AISLE + 0.3]) {
        ctx.moveTo((x - y) * C, (x + y) * 0.5);
        ctx.lineTo((x + 0.6 - y) * C, (x + 0.6 + y) * 0.5);
      }
    }
    ctx.stroke();
    if (pal.night) {
      // the substation's floodlight on its pad
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate((60 - 106) * C, (60 + 106) * 0.5);
      ctx.scale(1, 0.5);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 9);
      g.addColorStop(0, 'rgba(255, 228, 180, 0.22)');
      g.addColorStop(1, 'rgba(255, 228, 180, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(-9, -9, 18, 18);
      ctx.restore();
    }
  };
  return { acts: [rounds], ground };
}
