// With the launch site (the `spaceport` option), a Loop tunnel for the staff car park's service road (x −5.8…−0.2):
// below the car parks the road turns west along a walled ramp down into a lit tunnel mouth, facing east (towards the
// camera), and the road south of it is gone. The car park's cars come up out of the tunnel and turn north into it,
// and leave by turning west down the ramp and diving in (outskirts.ts). Going in or coming out, a car is drawn clipped
// to what the portal leaves in sight: in front of its face, or through the mouth, so it slides in and out of the
// tunnel. Once all of it is deep enough in for the mouth's sides and top to hide it, it isn't drawn at all, so cars
// never stop or appear in the open.

import { C } from '../core';
import { box, CLAY_EDGE, type Ctx, type R } from '../draw';
import { blobShadow, groundRect } from '../ground';
import type { Palette } from '../palette';
import type { Item } from '../sort';
import { BoxItem, FnItem, type Static } from '../statics';
import type { Vehicle } from '../traffic/vehicle';

/** the tunnel road along x: its edges (y), the mouth, where the ramp starts down, and where it meets the service road */
export const LOOP = { y0: 138, y1: 144, mouth: -16, ramp: -7, road: -5.8 };
/** the lanes: eastbound out of the tunnel (to the car park), westbound into it */
export const LOOP_IN_Y = 142.4, LOOP_OUT_Y = 139.6;
const HEAD = 3, H = 4.4;

/**
 * How far in past the mouth anything on the tunnel's floor still shows through it. Looking in, the camera sees down
 * towards -x -y, so the tunnel's near wall (+y) and its roof soon hide what lies further in: about 2.2 m in for the
 * far side of a car in the westbound lane, less for the rest of it.
 */
const SEEN = 2.4;
const inBand = (y: number) => y > LOOP.y0 - 2 && y < LOOP.y1 + 2;

/** Whether a vehicle is inside the tunnel and all of it out of sight. */
export function inTunnel(v: Vehicle) {
  return inBand(v.y) && v.bodies.every((b) => b.x + b.hl < LOOP.mouth - SEEN);
}

/** A vehicle's item while it is partly in the tunnel: drawn clipped to what the portal leaves in sight, and sorted as
 * if it stood just in front of the portal's face (it is all drawn after the portal, the mouth included). */
class InMouth implements Item {
  x0 = 0; x1 = 0; y0 = 0; y1 = 0; z0 = 0; z1 = 0;
  constructor(readonly it: Item, readonly pal: Palette) {}
  sync() {
    const { it } = this, m = LOOP.mouth;
    this.x0 = Math.max(it.x0, m);
    this.x1 = Math.max(it.x1, m + 0.05);
    this.y0 = it.y0;
    this.y1 = it.y1;
    this.z0 = it.z0;
    this.z1 = it.z1;
    return this;
  }
  draw(r: R) {
    const ctx = r.ctx;
    ctx.save();
    ctx.beginPath();
    // everything, less the portal's block, plus its mouth (even-odd)
    ctx.rect(-1e4, -1e4, 2e4, 2e4);
    portalOutline(ctx);
    mouthPath(ctx);
    ctx.clip('evenodd');
    this.it.draw(r);
    // by day, what is past the mouth fades into the dark of the tunnel, deeper in the darker: its colour over the mouth,
    // where the part past the face shows (over the tunnel itself it changes nothing). At night the tunnel is lit, and
    // a car in it shows as it is. Either way the clip alone hides each part of it just when the tunnel's walls and roof
    // would: anything in the tunnel lands on screen where its line of sight leaves the mouth.
    const { it } = this, m = LOOP.mouth;
    if (it.x0 < m && !r.night) {
      ctx.beginPath();
      mouthPath(ctx);
      ctx.clip();
      // in slabs, each over what lies further in than the last, so the deepest is all but the tunnel's colour
      ctx.fillStyle = this.pal.dark.right;
      ctx.globalAlpha = 0.38;
      for (let k = 0; k < 5 && it.x0 < m - k * 0.5; k++) {
        ctx.save();
        ctx.beginPath();
        boxOutline(ctx, it.x0, it.y0, it.z0, m - k * 0.5, it.y1, it.z1);
        ctx.clip();
        ctx.fillRect(-1e4, -1e4, 2e4, 2e4);
        ctx.restore();
      }
    }
    ctx.restore();
  }
}
const wrapped = new WeakMap<Item, InMouth>();

/** For the traffic's `wrap`: a vehicle's item in place, or clipped (InMouth) while it reaches past the mouth. */
export function tunnelItem(pal: Palette) {
  return (it: Item): Item => {
    if (it.x0 >= LOOP.mouth || !inBand((it.y0 + it.y1) / 2)) return it;
    let w = wrapped.get(it);
    if (!w) wrapped.set(it, (w = new InMouth(it, pal)));
    return w.sync();
  };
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
    // (on a little past the service road's kerb: the lawn's soft edge reaches over it, and left a seam of green)
    groundRect(ctx, ramp, y0, LOOP.road + 0.8, y1);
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

const P = (x: number, y: number, z: number) => [(x - y) * C, (x + y) * 0.5 - z];

/** The mouth in the portal's east face, an arch over the road, as a closed subpath. */
function mouthPath(ctx: Ctx) {
  const { y0, y1, mouth } = LOOP;
  const a = P(mouth, y0 + 0.4, 0), b = P(mouth, y1 - 0.4, 0), c = P(mouth, y1 - 0.4, 3.0), d = P(mouth, y0 + 0.4, 3.0);
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(d[0], d[1]);
  ctx.quadraticCurveTo((d[0] + c[0]) / 2, (d[1] + c[1]) / 2 - 1.3, c[0], c[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.closePath();
}

/** The outline of a box on screen, as a closed subpath. */
function boxOutline(ctx: Ctx, xa: number, ya: number, za: number, xb: number, yb: number, zb: number) {
  const pts = [P(xa, ya, zb), P(xb, ya, zb), P(xb, ya, za), P(xb, yb, za), P(xa, yb, za), P(xa, yb, zb)];
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
}

/** The outline of the portal's block on screen. */
const portalOutline = (ctx: Ctx) => boxOutline(ctx, LOOP.mouth - HEAD, LOOP.y0 - 1.5, 0, LOOP.mouth, LOOP.y1 + 1.5, H);

/** The tunnel mouth in the portal's east face: dark by day, lit warm inside at night. */
function drawMouth(r: R, pal: Palette) {
  const ctx = r.ctx;
  ctx.beginPath();
  mouthPath(ctx);
  ctx.fillStyle = mouthStyle(r, pal);
  ctx.fill();
}

/** What the tunnel looks like through its mouth: dark by day, lit warm at night (brighter low down). */
function mouthStyle(r: R, pal: Palette) {
  const ctx = r.ctx;
  const a = P(LOOP.mouth, LOOP.y0 + 0.4, 0), d = P(LOOP.mouth, LOOP.y0 + 0.4, 3.0);
  if (r.night) {
    const g = ctx.createLinearGradient(0, a[1], 0, d[1]);
    g.addColorStop(0, '#ffe0a8');
    g.addColorStop(1, '#c98a3c');
    return g;
  }
  return pal.dark.right;
}
