// With the launch site (the `spaceport` option), a Loop tunnel for the staff car park's service road (x −5.8…−0.2):
// below the car parks the road turns west along a walled ramp down into a lit tunnel mouth, facing east (towards the
// camera), and the road south of it is gone. The car park's cars come up out of the tunnel and turn north into it,
// and leave by turning west down the ramp and diving in (outskirts.ts). They are hidden while in the tunnel, so they
// never stop or appear in the open.

import { C } from '../core';
import { box, CLAY_EDGE, type Ctx, type R } from '../draw';
import { blobShadow, groundRect } from '../ground';
import type { Palette } from '../palette';
import { BoxItem, FnItem, type Static } from '../statics';
import type { Vehicle } from '../traffic/vehicle';

/** the tunnel road along x: its edges (y), the mouth, where the ramp starts down, and where it meets the service road */
export const LOOP = { y0: 138, y1: 144, mouth: -16, ramp: -7, road: -5.8 };
/** the lanes: eastbound out of the tunnel (to the car park), westbound into it */
export const LOOP_IN_Y = 142.4, LOOP_OUT_Y = 139.6;
const HEAD = 3, H = 4.4;

/** Whether a vehicle is inside the tunnel, out of sight (until the whole of it is out of the mouth). */
export function inTunnel(v: Vehicle) {
  return v.x < LOOP.mouth + 2.6 && v.y > LOOP.y0 - 2 && v.y < LOOP.y1 + 2;
}

export function buildLoopTunnel(pal: Palette, statics: Static[]) {
  const { y0, y1, mouth, ramp } = LOOP;
  // the ramp's walls, low where it starts down and taller towards the mouth
  for (const [ya, yb] of [[y0 - 0.5, y0], [y1, y1 + 0.5]]) {
    for (let k = 0; k < 4; k++) {
      const xa = mouth + (k * (ramp - mouth)) / 4, xb = mouth + ((k + 1) * (ramp - mouth)) / 4;
      statics.push(new BoxItem(xa, ya, 0, xb, yb, 1.9 - k * 0.45, pal.concrete, { edge: CLAY_EDGE }));
    }
  }
  // the portal: a block over the road, the lit mouth in its east face
  const portal = new FnItem(mouth - HEAD, y0 - 1.5, 0, mouth, y1 + 1.5, H, (r) => {
    box(r, mouth - HEAD, y0 - 1.5, 0, mouth, y1 + 1.5, H, pal.white, { edge: CLAY_EDGE });
  }, (ctx) => blobShadow(ctx, mouth - 1, (y0 + y1) / 2 - 1, 3.2, H)).still();
  portal.overlay = (r: R) => drawMouth(r, pal);
  statics.push(portal);

  const ground = (ctx: Ctx) => {
    // the tunnel road from the service road to the mouth, its floor darkening as the ramp goes down
    ctx.fillStyle = pal.road;
    ctx.beginPath();
    groundRect(ctx, ramp, y0, LOOP.road, y1);
    ctx.fill();
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      ctx.fillStyle = t < 0.34 ? pal.road : t < 0.67 ? pal.concrete.right : pal.dark.right;
      ctx.beginPath();
      groundRect(ctx, ramp - t * (ramp - mouth) - (ramp - mouth) / steps, y0, ramp - t * (ramp - mouth), y1);
      ctx.fill();
    }
  };
  return { ground };
}

/** The tunnel mouth in the portal's east face: dark by day, lit warm inside at night. */
function drawMouth(r: R, pal: Palette) {
  const ctx = r.ctx;
  const { y0, y1, mouth } = LOOP;
  const P = (y: number, z: number) => [(mouth - y) * C, (mouth + y) * 0.5 - z];
  const a = P(y0 + 0.4, 0), b = P(y1 - 0.4, 0), c = P(y1 - 0.4, 3.0), d = P(y0 + 0.4, 3.0);
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(d[0], d[1]);
  ctx.quadraticCurveTo((d[0] + c[0]) / 2, (d[1] + c[1]) / 2 - 1.3, c[0], c[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.closePath();
  if (r.night) {
    const g = ctx.createLinearGradient(0, a[1], 0, d[1]);
    g.addColorStop(0, '#ffe0a8');
    g.addColorStop(1, '#c98a3c');
    ctx.fillStyle = g;
  } else ctx.fillStyle = pal.dark.right;
  ctx.fill();
}
