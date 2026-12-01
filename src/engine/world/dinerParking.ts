// With the launch site (the `spaceport` option), a small car park for the diner (diner.ts), just north of it at the
// south end of the strip between the staff car park and the loading bay's truck lane (the rest of the strip stays
// lawn, apart from the factory): two short rows of stalls either side of an aisle, and a driveway out to the factory road, south of where the bay truck turns in. The cars stay (they need no routes, like the far
// west car park's), parked nose out to each side; the nearest stand 0.9 m clear of the bay truck's trailer, which
// comes no further west than x 35.1 there (measured over 15 minutes). The bare strip with the car park's east walk
// goes (outskirts.ts); the strip west of it is lawn.

import { type Ctx } from '../draw';
import { groundRect, lineW, rectShadow } from '../ground';
import { drawMesh } from '../mesh';
import { carMats, type Palette } from '../palette';
import { FnItem, type Static } from '../statics';
import { MESH } from '../traffic/meshes';

/** the lot, its two rows' centre lines (x), the aisle between them, the stalls' pitch and the driveway (y) */
const LOT = { x0: 21.8, x1: 34.3, y0: 118.4, y1: 136.4 };
const ROWS = [{ x: 24.2, hx: -1 }, { x: 31.9, hx: 1 }];
const PITCH = 3, FIRST = 120.2;
const DRIVE = { y0: 136.4, y1: 140 };

export function buildDinerParking(pal: Palette, statics: Static[]) {
  let k = 0;
  for (const row of ROWS) {
    for (let y = FIRST; y <= LOT.y1 - 1.6; y += PITCH, k++) {
      // a few stalls free, so it reads as a car park in use
      if (k % 7 === 3 || k % 11 === 5) continue;
      const paint = pal.paints[(k * 5 + (row.hx > 0 ? 2 : 0)) % pal.paints.length];
      const { x } = row, hx = row.hx;
      statics.push(
        new FnItem(x - 2.4, y - 1.05, 0, x + 2.4, y + 1.05, 1.65, (r) => drawMesh(r, MESH.suv, x, y, 0, hx, 0, carMats(pal, paint)), (ctx) =>
          rectShadow(ctx, x, y, hx, 0, 2.35, 0.98, 1.2),
        ).still(),
      );
    }
  }

  const ground = (ctx: Ctx) => {
    // lawn where the bare strip by the car park was, then the lot and its driveway
    ctx.fillStyle = pal.lawn;
    ctx.beginPath();
    groundRect(ctx, 19.2, 126, LOT.x0, 140);
    ctx.fill();
    ctx.fillStyle = pal.pad;
    ctx.beginPath();
    groundRect(ctx, LOT.x0, LOT.y0, LOT.x1, DRIVE.y1);
    groundRect(ctx, LOT.x1, DRIVE.y0, 44, DRIVE.y1);
    ctx.fill();
    // stall lines
    ctx.strokeStyle = pal.roadLine;
    ctx.lineWidth = 0.12;
    ctx.beginPath();
    for (const row of ROWS) {
      const [a, b] = row.hx < 0 ? [LOT.x0 + 0.2, row.x + 2.6] : [row.x - 2.6, LOT.x1 - 0.2];
      for (let y = FIRST - PITCH / 2; y <= LOT.y1 - 0.1; y += PITCH) lineW(ctx, a, y, 0, b, y, 0);
    }
    ctx.stroke();
  };
  return { ground };
}

/** Whether a tree at (x, y) would stand on the lot (it is cleared). */
export function onDinerParking(x: number, y: number) {
  return x > LOT.x0 - 1.6 && x < LOT.x1 + 1 && y > LOT.y0 - 1.6 && y < DRIVE.y1 + 1;
}
