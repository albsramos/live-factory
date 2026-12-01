// What stands and moves at one pad, drawn as one item so its parts keep their order: the hold-down posts, the
// transporter, the strongback, the rocket it holds (or a booster standing free on its legs), and in the assembly hall
// the head on its way to the booster and the overhead crane carrying it. While the crane or the head is still in the
// production building, they are drawn clipped to its door (rocket/hangar.ts), and the item's box stops at the door
// so the sort puts it in front of the building. A rocket in flight is an item of its own.

import { box, CLAY_EDGE, type R } from '../draw';
import type { Mesh } from '../mesh';
import type { Palette } from '../palette';
import type { Item } from '../sort';
import { clipToDoor, type Hangar } from '../rocket/hangar';
import { BOOSTER_H } from '../rocket/falconMesh';
import { drawFlame } from '../rocket/plume';
import { aboutHinge, type Box, drawFalcon, emptyBox, type FalconPose, growBox } from '../rocket/rocketItem';
import { BACK, drawArm, drawTransporter, HINGE_Z, transporterBox } from '../rocket/strongback';
import { MOUNT_Z, type PadState } from './launchTimeline';

/** the four hold-down posts round a pad's centre, between the legs of a booster landing there */
const POST = { r: 1.35, half: 0.16 };
/** the overhead crane: the height of its bridge, and half its span */
const CRANE = { z: 8.4, half: 2.8 };
/** the head's middle, back from its base along the rocket */
const HEAD_MID = (36.4 - BOOSTER_H) / 2;

const pose = (variant: FalconPose['variant']): FalconPose => ({ x: 0, y: 0, z: 0, hx: 1, hy: 0, tip: 0, legs: 0, fins: 0, variant, sooty: true });

function setBox(it: Box, b: Box) {
  it.x0 = b.x0;
  it.y0 = b.y0;
  it.z0 = b.z0;
  it.x1 = b.x1;
  it.y1 = b.y1;
  it.z1 = b.z1;
}

function grow(b: Box, o: Box) {
  b.x0 = Math.min(b.x0, o.x0);
  b.y0 = Math.min(b.y0, o.y0);
  b.z0 = Math.min(b.z0, o.z0);
  b.x1 = Math.max(b.x1, o.x1);
  b.y1 = Math.max(b.y1, o.y1);
  b.z1 = Math.max(b.z1, o.z1);
}

export class Unit implements Item {
  x0 = 0; y0 = 0; z0 = 0; x1 = 0; y1 = 0; z1 = 0;
  /** the hinge's place at the pad, how far it travels into the hall, and the transporter's length */
  readonly hingeY: number;
  readonly travel: number;
  /** the booster's top when it lies parked in the hall: the crane's distances are counted from it */
  private readonly parkTop: number;
  readonly len = 34;
  readonly rocket = pose('booster');
  readonly armPose = pose('stack');
  readonly head = pose('head');
  s: PadState | null = null;
  /** where the crane's bridge is (y), or NaN while it is in the production building */
  private craneY = NaN;
  private clip = false;

  constructor(
    readonly pal: Palette,
    /** the rocket's axis on the pad */
    readonly x: number,
    readonly y: number,
    /** where the hinge stops in the assembly hall */
    parkY: number,
    /** the production building, and this lane's door in it */
    readonly prod: Hangar,
    readonly door: number,
    readonly armMesh: Mesh,
    /** the hinge's height above the rocket's base, in its frame */
    readonly up: number,
  ) {
    this.hingeY = y - BACK;
    this.travel = this.hingeY - parkY;
    // lying, the rocket's base is `up` metres on from the hinge (aboutHinge)
    this.parkTop = parkY + up - BOOSTER_H;
  }

  /** Pose everything for the pad's state, and work out the box. */
  place(s: PadState) {
    this.s = s;
    const hy = this.hingeY - s.back * this.travel;
    aboutHinge(this.armPose, this.x, hy, HINGE_Z, BACK, this.up, s.arm);
    const p = this.rocket;
    p.variant = s.rocket === 'stack' ? 'stack' : 'booster';
    p.legs = s.legs;
    p.fins = s.fins;
    if (s.z >= 0) Object.assign(p, { x: this.x, y: this.y, z: s.z, hx: 1, hy: 0, tip: 0 });
    // (on the pad the rocket stands on the posts while the arm tilts back off it)
    else aboutHinge(p, this.x, hy, HINGE_Z, BACK, this.up, s.rocket === 'stack' && s.back === 0 && s.arm < 0.2 ? 0 : s.arm);
    // the head lies on the same line as the booster, `head` metres further along it, and the crane holds it by its middle
    if (s.head >= 0) Object.assign(this.head, { x: p.x, y: p.y - s.head, z: p.z, hx: 1, hy: 0, tip: p.tip });
    this.craneY = s.crane >= 0 ? this.parkTop - s.crane - HEAD_MID : NaN;

    const b = emptyBox();
    grow(b, { x0: this.x - POST.r - POST.half, y0: this.y - POST.r - POST.half, z0: 0, x1: this.x + POST.r + POST.half, y1: this.y + POST.r + POST.half, z1: MOUNT_Z });
    grow(b, transporterBox(this.x, hy, this.len));
    growBox(b, this.armPose);
    if (s.rocket !== 'none') growBox(b, p);
    if (s.head >= 0) growBox(b, this.head);
    if (!isNaN(this.craneY)) grow(b, { x0: this.x - CRANE.half, y0: this.craneY - 0.4, z0: CRANE.z, x1: this.x + CRANE.half, y1: this.craneY + 0.4, z1: CRANE.z + 0.6 });
    // in front of the production building, as far as the sort is concerned
    this.clip = b.y0 < this.prod.y1;
    b.y0 = Math.max(b.y0, this.prod.y1);
    setBox(this, b);
  }

  private posts(r: R, near: boolean) {
    const { x, y } = this;
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      if (dx + dy > 0 !== near) continue;
      const px = x + dx * POST.r, py = y + dy * POST.r;
      box(r, px - POST.half, py - POST.half, 0, px + POST.half, py + POST.half, MOUNT_Z, this.pal.concrete, { edge: CLAY_EDGE });
    }
  }

  draw(r: R) {
    const { pal, s } = this;
    if (!s) return;
    const ctx = r.ctx;
    this.posts(r, false);
    drawTransporter(r, pal, this.x, this.hingeY - s.back * this.travel, this.len);
    drawArm(r, pal, this.armMesh, this.armPose);
    if (s.rocket !== 'none') {
      if (s.thrust > 0) flame(r, this.rocket, s.thrust, 0, s.rocket === 'stack');
      drawFalcon(r, pal, this.rocket);
    }
    if (s.head >= 0 || !isNaN(this.craneY)) {
      ctx.save();
      if (this.clip) clipToDoor(ctx, this.prod, this.door);
      if (s.head >= 0) drawFalcon(r, pal, this.head);
      if (!isNaN(this.craneY)) this.crane(r, s.head >= 0);
      ctx.restore();
    }
    this.posts(r, true);
  }

  /** The crane's bridge across the lane, its trolley, and the hoist lines down to the head while it carries one. */
  private crane(r: R, carrying: boolean) {
    const { pal, x } = this;
    const y = this.craneY;
    box(r, x - CRANE.half, y - 0.3, CRANE.z, x + CRANE.half, y + 0.3, CRANE.z + 0.6, pal.steel, { edge: CLAY_EDGE });
    box(r, x - 0.7, y - 0.5, CRANE.z - 0.5, x + 0.7, y + 0.5, CRANE.z, pal.dark);
    const ctx = r.ctx;
    const C = 0.8660254037844386;
    const low = carrying ? this.head.z + 1.3 : CRANE.z - 1.6;
    ctx.strokeStyle = pal.dark.right;
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    for (const dy of [-2.2, 2.2]) {
      const X = (x - (y + dy)) * C, Y = (x + y + dy) * 0.5;
      ctx.moveTo(X, Y - (CRANE.z - 0.5));
      ctx.lineTo(X, Y - low);
    }
    ctx.stroke();
  }
}

/**
 * The flame under a rocket, drawn before it: all nine engines (a launch), as wide as the skirt on the screen, or the
 * centre one (a landing burn).
 */
export function flame(r: R, p: FalconPose, thrust: number, floor: number, nine: boolean) {
  drawFlame(r, p.x, p.y, p.z + 0.4, 0.4 + (nine ? 16 : 7) * thrust, nine ? 2.2 : 0.85, floor);
}

/** A rocket in flight, from lift-off until it is out of sight above the top of the world. */
export class Flight implements Item {
  x0 = 0; y0 = 0; z0 = 0; x1 = 0; y1 = 0; z1 = 0;
  readonly rocket = pose('stack');
  constructor(readonly pal: Palette, x: number, y: number) {
    this.rocket.x = x;
    this.rocket.y = y;
  }
  place(z: number) {
    this.rocket.z = z;
    const b = growBox(emptyBox(), this.rocket);
    b.z0 = Math.max(0, z - 17);
    setBox(this, b);
  }
  draw(r: R) {
    flame(r, this.rocket, 1, 0, true);
    drawFalcon(r, this.pal, this.rocket);
  }
}
