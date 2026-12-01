// What stands and moves at one pad or one landing zone, drawn as one item so its parts keep their order: the
// transporter, the launch mount (at a pad), the strongback and the rocket it holds; and a rocket in flight, an item
// of its own. While any of it is through a hangar's door it is drawn clipped to the door (rocket/hangar.ts), and its
// box is cut at the door so the sort puts it in front of the hangar.

import { box, CLAY_EDGE, type R } from '../draw';
import type { Mesh } from '../mesh';
import type { Palette } from '../palette';
import type { Item } from '../sort';
import { clipToDoor, type Hangar } from '../rocket/hangar';
import { drawFlame } from '../rocket/plume';
import { aboutHinge, type Box, drawFalcon, emptyBox, type FalconPose, growBox } from '../rocket/rocketItem';
import { BACK, drawArm, drawTransporter, HINGE_Z, transporterBox } from '../rocket/strongback';

/** the launch mount: a block over the flame trench, its top just under a standing rocket's engines */
const MOUNT = { half: 1.4, z: 1.95 };

const pose = (variant: FalconPose['variant']): FalconPose => ({ x: 0, y: 0, z: 0, hx: 1, hy: 0, tip: 0, legs: 0, fins: 0, variant, sooty: variant === 'booster' });

function setBox(it: Box, b: Box) {
  it.x0 = b.x0;
  it.y0 = b.y0;
  it.z0 = b.z0;
  it.x1 = b.x1;
  it.y1 = b.y1;
  it.z1 = b.z1;
}

/** A strongback on its transporter, the rocket it may hold, and (at a pad) the mount. */
export class Unit implements Item {
  x0 = 0; y0 = 0; z0 = 0; x1 = 0; y1 = 0; z1 = 0;
  /** where the hinge stands when the transporter is out at the pad or zone */
  readonly hingeY: number;
  /** the transporter's travel, and its length */
  readonly travel: number;
  /** what the strongback holds, and the arm itself, posed alike */
  readonly rocket: FalconPose;
  readonly armPose: FalconPose;
  back = 1;
  arm = Math.PI / 2;
  carry = false;
  /** a free-standing rocket's base height (a landed booster before the arm holds it), or −1 */
  standZ = -1;
  thrust = 0;
  /** whether the transporter is out of sight in its hangar */
  hidden = true;
  /** whether any of it (the rocket's nose reaches past the transporter's tail) is still inside the hangar */
  private through = false;

  constructor(
    readonly pal: Palette,
    readonly x: number,
    /** the rocket's axis when it stands at the pad or zone */
    readonly y: number,
    readonly hangar: Hangar,
    readonly door: number,
    readonly armMesh: Mesh,
    /** the hinge's height above the rocket's base, in its frame (negative: below it) */
    readonly up: number,
    readonly len: number,
    readonly mount: boolean,
  ) {
    this.hingeY = y - BACK;
    // parked, the hinge stands a metre inside the door
    this.travel = this.hingeY - (hangar.y1 - 1);
    this.rocket = pose(mount ? 'stack' : 'booster');
    this.armPose = pose(mount ? 'stack' : 'booster');
  }

  /** Pose everything for the current state, and work out the box. */
  place() {
    const hy = this.hingeY - this.back * this.travel;
    aboutHinge(this.armPose, this.x, hy, HINGE_Z, BACK, this.up, this.arm);
    if (this.standZ >= 0) {
      const p = this.rocket;
      p.x = this.x;
      p.y = this.y;
      p.z = this.standZ;
      p.tip = 0;
    } else if (this.carry) aboutHinge(this.rocket, this.x, hy, HINGE_Z, BACK, this.up, this.mount && this.arm < 0.2 ? 0 : this.arm);
    this.hidden = this.back >= 1 && this.hangar.open[this.door] <= 0;
    const b = emptyBox();
    if (this.mount) Object.assign(b, { x0: this.x - MOUNT.half, y0: this.y - MOUNT.half, z0: 0, x1: this.x + MOUNT.half, y1: this.y + MOUNT.half, z1: MOUNT.z });
    if (!this.hidden) {
      const t = transporterBox(this.x, hy, this.len);
      b.x0 = Math.min(b.x0, t.x0);
      b.y0 = Math.min(b.y0, t.y0);
      b.z0 = Math.min(b.z0, t.z0);
      b.x1 = Math.max(b.x1, t.x1);
      b.y1 = Math.max(b.y1, t.y1);
      growBox(b, this.armPose);
    }
    if (this.hasRocket()) growBox(b, this.rocket);
    // in front of the hangar, as far as the sort is concerned
    this.through = !this.hidden && b.y0 < this.hangar.y1;
    b.y0 = Math.max(b.y0, this.hangar.y1);
    setBox(this, b);
  }

  private hasRocket() {
    return this.standZ >= 0 || (this.carry && !this.hidden);
  }

  draw(r: R) {
    const { pal } = this;
    const ctx = r.ctx;
    const through = this.through;
    if (!this.hidden) {
      ctx.save();
      if (through) clipToDoor(ctx, this.hangar, this.door);
      drawTransporter(r, pal, this.x, this.hingeY - this.back * this.travel, this.len);
      ctx.restore();
    }
    if (this.mount) {
      box(r, this.x - MOUNT.half, this.y - MOUNT.half, 0, this.x + MOUNT.half, this.y + MOUNT.half, MOUNT.z, pal.concrete, { edge: CLAY_EDGE });
    }
    if (this.hidden && !this.hasRocket()) return;
    ctx.save();
    if (through) clipToDoor(ctx, this.hangar, this.door);
    if (!this.hidden) drawArm(r, pal, this.armMesh, this.armPose);
    if (this.hasRocket()) {
      if (this.thrust > 0) flame(r, this.rocket, this.thrust, this.mount ? MOUNT.z : 0, this.mount);
      drawFalcon(r, pal, this.rocket);
    }
    ctx.restore();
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
  readonly rocket: FalconPose;
  constructor(readonly pal: Palette, x: number, y: number) {
    this.rocket = pose('stack');
    this.rocket.x = x;
    this.rocket.y = y;
    this.rocket.sooty = false;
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
