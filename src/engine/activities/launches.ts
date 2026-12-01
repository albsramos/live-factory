// The launch site's activity: runs the clock (launchTimeline.ts) for the two pads and the two landing zones, poses
// their strongbacks and rockets (launchUnits.ts), and makes the smoke: the cloud out of the flame trench at lift-off,
// the trail a climbing rocket leaves, the vapour venting off a rocket waiting on the pad, and the dust a booster's
// engine raises as it lands. Rockets leave above the top of the world and boosters drop in from there, and between
// flights they are loaded and unloaded inside closed hangars, so nothing appears or vanishes in view.

import { rr } from '../core';
import type { Ctx } from '../draw';
import { hullPath } from '../ground';
import type { Item } from '../sort';
import { Puffs } from '../traffic/exhaust';
import type { Hangar } from '../rocket/hangar';
import { STANCE } from '../rocket/legsFins';
import { flameGlow } from '../rocket/plume';
import { BOOSTER_H, STACK_H } from '../rocket/falconMesh';
import type { FalconPose } from '../rocket/rocketItem';
import { ARMS, HINGE_Z } from '../rocket/strongback';
import type { Activity, Env } from './activity';
import { cycle, flightZ, MOUNT_Z, PAD_AT, PADS, padState, TOUCHDOWN, ZONE_AT, ZONES, zoneState } from './launchTimeline';
import { Flight, Unit } from './launchUnits';

/** a rocket is gone once its base is this far above the top of the world box (screen Y −5), flame and all */
const GONE_Y = -45;

export class Launches implements Activity {
  t = 0;
  readonly pads: Unit[];
  readonly zones: Unit[];
  readonly flights: (Flight | null)[] = [null, null];
  private readonly smoke: Puffs[];
  private readonly due = [0, 0, 0, 0, 0, 0, 0, 0];

  constructor(private readonly env: Env, launchHangars: Hangar[], recovery: Hangar) {
    const { pal } = env;
    const padUp = HINGE_Z - MOUNT_Z, zoneUp = HINGE_Z - STANCE;
    this.pads = PADS.map((p, i) => new Unit(pal, p.x, p.y, launchHangars[i], 0, ARMS.stack(padUp), padUp, 34, true));
    this.zones = ZONES.map((z, i) => new Unit(pal, z.x, z.y, recovery, i, ARMS.booster(zoneUp), zoneUp, 22, false));
    this.smoke = [new Puffs(pal), new Puffs(pal), new Puffs(pal), new Puffs(pal)];
  }

  /** How many puffs channel `k` should emit this step, at `rate` a second. */
  private count(k: number, rate: number, dt: number) {
    this.due[k] += rate * dt;
    const n = Math.floor(this.due[k]);
    this.due[k] -= n;
    return n;
  }

  update(dt: number) {
    this.t += dt;
    const { rng } = this.env;
    this.pads.forEach((unit, i) => {
      const u = cycle(this.t, PAD_AT[i]);
      const s = padState(u);
      unit.hangar.open[0] = s.open;
      unit.back = s.back;
      unit.arm = s.arm;
      unit.carry = s.carry;
      unit.thrust = s.carry ? s.thrust : 0;
      unit.place();
      const puff = this.smoke[i].emit;
      const { x, y } = unit;
      let z = -1;
      if (s.flight >= 0) {
        z = flightZ(s.flight);
        const gone = (x + y) * 0.5 - z < GONE_Y;
        const f = gone ? null : (this.flights[i] ??= new Flight(this.env.pal, x, y));
        f?.place(z);
        this.flights[i] = f;
        // the trail of smoke it leaves as it climbs
        if (!gone) for (let n = this.count(i * 4, 20, dt); n > 0; n--) puff(x + rr(rng, -0.4, 0.4), y + rr(rng, -0.4, 0.4), z - rr(rng, 0.6, 7), 1, rr(rng, 2.2, 3.4), rr(rng, 3, 4.6), rr(rng, -0.5, 0.5), rr(rng, -0.5, 0.5), rr(rng, -1.2, 0.3));
      } else this.flights[i] = null;
      // the cloud out of the trench and round the mount, from ignition until the rocket is well clear
      if (unit.thrust > 0 || (z >= 0 && z < 40)) {
        const k = z < 0 ? unit.thrust : 1 - z / 40;
        for (let n = this.count(i * 4 + 1, 34 * k, dt); n > 0; n--) {
          puff(x + 7.4, y + rr(rng, -1, 1), 0.7, 1.1, rr(rng, 3, 5.5), rr(rng, 4, 7), rr(rng, 5, 10), rr(rng, -3.5, 3.5), rr(rng, 0.4, 2));
        }
        for (let n = this.count(i * 4 + 2, 14 * k, dt); n > 0; n--) {
          const a = rr(rng, 0, Math.PI * 2);
          puff(x + Math.cos(a) * 2, y + Math.sin(a) * 2, 1.2, 0.9, rr(rng, 2.4, 4), rr(rng, 3, 5), Math.cos(a) * rr(rng, 2, 5), Math.sin(a) * rr(rng, 2, 5), rr(rng, 0.3, 1.4));
        }
      }
      // vapour venting off the upper stage while it waits on the pad
      if (u >= 38 && u < 39.4) {
        for (let n = this.count(i * 4 + 3, 5, dt); n > 0; n--) puff(x - 0.9, y + rr(rng, -0.4, 0.4), MOUNT_Z + 25.5, 0.25, 1.2, 1.6, -1.4, 0.6, -0.8);
      }
    });
    this.zones.forEach((unit, i) => {
      const u = cycle(this.t, ZONE_AT[i]);
      const s = zoneState(u);
      unit.hangar.open[i] = s.open;
      unit.back = s.back;
      unit.arm = s.arm;
      unit.standZ = s.booster ? s.z : -1;
      unit.carry = s.booster && s.z < 0;
      unit.rocket.legs = s.legs;
      unit.rocket.fins = s.fins;
      unit.thrust = s.thrust;
      unit.place();
      // dust blown off the zone by the landing burn, and a ring of it at touchdown
      const puff = this.smoke[2 + i].emit;
      const { x, y } = unit;
      const low = s.thrust > 0 ? Math.max(0, 1 - s.z / 14) : u >= TOUCHDOWN && u < TOUCHDOWN + 0.15 ? 2.5 : 0;
      for (let n = this.count(4 + i * 2, 40 * low, dt); n > 0; n--) {
        const a = rr(rng, 0, Math.PI * 2), v = rr(rng, 4, 8);
        puff(x + Math.cos(a) * 1.2, y + Math.sin(a) * 1.2, 0.3, 0.6, rr(rng, 1.8, 3), rr(rng, 1.8, 2.8), Math.cos(a) * v, Math.sin(a) * v, rr(rng, 0.1, 0.8));
      }
    });
    for (const p of this.smoke) p.update(dt);
  }

  items(out: Item[]) {
    for (const u of this.pads) out.push(u);
    for (const u of this.zones) out.push(u);
    for (const f of this.flights) if (f) out.push(f);
    for (const p of this.smoke) p.items(out);
  }

  shadows(ctx: Ctx) {
    for (const u of [...this.pads, ...this.zones]) {
      if (u.standZ >= 0 || (u.carry && !u.hidden)) column(ctx, u.rocket, u.mount ? STACK_H : BOOSTER_H);
      if (!u.hidden) column(ctx, u.armPose, u.mount ? 33 : 21, 0.5);
    }
    for (const f of this.flights) if (f && f.rocket.z < 70) column(ctx, f.rocket, STACK_H);
  }

  /** At night, the engines' light on the ground. */
  lights(ctx: Ctx) {
    this.pads.forEach((u, i) => {
      const f = this.flights[i];
      if (f) flameGlow(ctx, u.x, u.y, f.rocket.z - MOUNT_Z, 1);
      else if (u.thrust > 0) flameGlow(ctx, u.x, u.y, 0, u.thrust);
    });
    for (const u of this.zones) if (u.thrust > 0) flameGlow(ctx, u.x, u.y, u.standZ, 0.7);
  }
}

const SH: number[] = [];

/** The shadow of something long and round (a rocket, a strongback) along its axis, `h` metres long, `rad` thick. */
function column(ctx: Ctx, p: FalconPose, h: number, rad = 0.9) {
  const c = Math.cos(p.tip), s = Math.sin(p.tip);
  SH.length = 0;
  for (const k of [0, h]) {
    const x = p.x, y = p.y - k * s, z = Math.max(0, p.z + k * c);
    const sx = x + 0.55 * z, sy = y - 0.25 * z;
    SH.push(sx - rad, sy - rad, sx + rad, sy - rad, sx + rad, sy + rad, sx - rad, sy + rad);
  }
  hullPath(ctx, SH);
}
