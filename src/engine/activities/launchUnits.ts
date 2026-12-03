// What stands and moves at one pad, drawn as one item so its parts keep their order: the hold-down posts, the
// transporter, the strongback, and the rocket it holds (or a booster standing free on its legs). While any of it is
// through the factory's door at the end of the pad's tunnel, it is drawn clipped to the door (rocket/hangar.ts), and
// the item's box stops at the door so the sort puts it in front of the factory; parked inside with the door shut, it
// isn't drawn. A rocket in flight is an item of its own.

import { box, CLAY_EDGE, type R } from '../draw';
import type { Mesh } from '../mesh';
import type { Palette } from '../palette';
import type { Item } from '../sort';
import { clipToDoor, type Hangar } from '../rocket/hangar';
import { drawFlame, flameOver } from '../rocket/plume';
import { aboutHinge, type Box, drawFalcon, emptyBox, type FalconPose, growBox } from '../rocket/rocketItem';
import { BACK, drawArm, drawTransporter, HINGE_Z, transporterBox } from '../rocket/strongback';
import { MOUNT_Z, type PadState } from './launchTimeline';

/** the four hold-down posts round a pad's centre, between the legs of a booster landing there */
const POST = { r: 1.35, half: 0.16 };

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
  readonly len = 34;
  readonly rocket = pose('booster');
  readonly armPose = pose('stack');
  s: PadState | null = null;
  /** whether any of it is through the factory's door, and whether it is all inside with the door shut */
  private clip = false;
  hidden = false;

  constructor(
    readonly pal: Palette,
    /** the rocket's axis on the pad */
    readonly x: number,
    readonly y: number,
    /** where the hinge stops in the factory */
    parkY: number,
    /** the factory, and this pad's door in it */
    readonly factory: Hangar,
    readonly door: number,
    readonly armMesh: Mesh,
    /** the hinge's height above the rocket's base, in its frame */
    readonly up: number,
  ) {
    this.hingeY = y - BACK;
    this.travel = this.hingeY - parkY;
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
    else aboutHinge(p, this.x, hy, HINGE_Z, BACK, this.up, s.standing ? 0 : s.arm);
    this.hidden = s.back >= 1 && s.door <= 0;

    const b = emptyBox();
    grow(b, { x0: this.x - POST.r - POST.half, y0: this.y - POST.r - POST.half, z0: 0, x1: this.x + POST.r + POST.half, y1: this.y + POST.r + POST.half, z1: MOUNT_Z });
    if (!this.hidden) {
      grow(b, transporterBox(this.x, hy, this.len));
      growBox(b, this.armPose);
      if (s.rocket !== 'none') growBox(b, p);
    }
    // in front of the factory, as far as the sort is concerned
    this.clip = b.y0 < this.factory.y1;
    b.y0 = Math.max(b.y0, this.factory.y1);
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
    if (!this.hidden) {
      ctx.save();
      if (this.clip) clipToDoor(ctx, this.factory, this.door);
      drawTransporter(r, pal, this.x, this.hingeY - s.back * this.travel, this.len);
      drawArm(r, pal, this.armMesh, this.armPose);
      if (s.rocket !== 'none') {
        if (s.thrust > 0) flame(r, this.rocket, s.thrust, 0, s.rocket === 'stack');
        drawFalcon(r, pal, this.rocket);
      }
      ctx.restore();
    }
    this.posts(r, true);
  }
}

/**
 * The flame under a rocket, drawn before it: all nine engines (a launch), as wide as the skirt on the screen, or the
 * centre one (a landing burn).
 */
export function flame(r: R, p: FalconPose, thrust: number, floor: number, nine: boolean, over = false) {
  (over ? flameOver : drawFlame)(r, p.x, p.y, p.z + 0.4, 0.4 + (nine ? 16 : 7) * thrust, nine ? 2.2 : 0.85, floor);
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
