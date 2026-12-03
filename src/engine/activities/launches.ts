// The launch site's activity: runs the clock (launchTimeline.ts) for the three pads, poses their transporters,
// strongbacks and rockets (launchUnits.ts), opens and shuts the factory's doors, and makes the smoke: the cloud out of
// the flame trench at lift-off, the trail a climbing rocket leaves, the vapour venting off a rocket waiting on the
// pad, and the dust a booster's engine raises as it lands. Rockets leave above the top of the world and boosters drop
// in from there; in between, everything moves in sight up the glass tunnels, and a booster is only given its head
// inside the factory with the door shut.

import { rr } from '../core';
import type { Ctx, R } from '../draw';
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
import { cycle, flightZ, PAD_AT, PADS, padState, TOUCHDOWN } from './launchTimeline';
import { flame, Flight, Unit } from './launchUnits';

/** a rocket is gone once its base is this far above the top of the world box (screen Y −5), flame and all */
const GONE_Y = -45;
/** how far from a pad's centre its flame trench comes out, towards +x */
export const TRENCH = 8.2;
/** how thick the launch site's smoke is at its thickest: thin enough that it doesn't take the eye off the rockets */
const SMOKE = 0.5;
/** how far the nine engines' flame reaches below the skirt at full thrust, in metres (launchUnits.ts `flame`): a climbing
 * rocket's trail starts below it */
const FLAME = 16.6;

export class Launches implements Activity {
  t = 0;
  readonly pads: Unit[];
  readonly flights: (Flight | null)[] = PADS.map(() => null);
  private readonly smoke: Puffs[];
  private readonly due: number[] = PADS.flatMap(() => [0, 0, 0, 0, 0]);

  /** `parkY`: where the hinges stop in the factory; `factory`: the factory, with a door per pad */
  constructor(private readonly env: Env, parkY: number, factory: Hangar) {
    const { pal } = env;
    const up = HINGE_Z - STANCE;
    const arm = ARMS.stack(up);
    this.pads = PADS.map((p, i) => new Unit(pal, p.x, p.y, parkY, factory, i, arm, up));
    this.smoke = PADS.map(() => new Puffs(pal, SMOKE));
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
      unit.factory.open[i] = s.door;
      unit.place(s);
      const puff = this.smoke[i].emit;
      const { x, y } = unit;
      const ch = i * 5;
      let z = -1;
      if (s.flight >= 0) {
        z = flightZ(s.flight);
        const gone = (x + y) * 0.5 - z < GONE_Y;
        const f = gone ? null : (this.flights[i] ??= new Flight(this.env.pal, x, y));
        f?.place(z);
        this.flights[i] = f;
        // the trail of smoke it leaves as it climbs, from the tip of its flame down, so the fire stays clear of it
        if (!gone && z > FLAME) for (let n = this.count(ch, 12, dt); n > 0; n--) puff(x + rr(rng, -0.4, 0.4), y + rr(rng, -0.4, 0.4), z - FLAME - rr(rng, 0, 4), 0.8, rr(rng, 1.8, 2.8), rr(rng, 2.6, 4), rr(rng, -0.5, 0.5), rr(rng, -0.5, 0.5), rr(rng, -1.2, 0.3));
      } else this.flights[i] = null;
      // the cloud out of the trench and round the pad, from ignition until the rocket is well clear
      const igniting = s.rocket === 'stack' && s.thrust > 0;
      if (igniting || (z >= 0 && z < 40)) {
        const k = z < 0 ? s.thrust : 1 - z / 40;
        for (let n = this.count(ch + 1, 20 * k, dt); n > 0; n--) {
          puff(x + TRENCH, y + rr(rng, -1, 1), 0.7, 1, rr(rng, 2.6, 4.6), rr(rng, 3.5, 6), rr(rng, 5, 10), rr(rng, -3.5, 3.5), rr(rng, 0.4, 2));
        }
        for (let n = this.count(ch + 2, 8 * k, dt); n > 0; n--) {
          const a = rr(rng, 0, Math.PI * 2);
          puff(x + Math.cos(a) * 2, y + Math.sin(a) * 2, 0.8, 0.9, rr(rng, 2.4, 4), rr(rng, 3, 5), Math.cos(a) * rr(rng, 2, 5), Math.sin(a) * rr(rng, 2, 5), rr(rng, 0.3, 1.4));
        }
      }
      // vapour venting off the upper stage while it waits on the pad
      if (u >= 58.5 && u < 59.4) {
        for (let n = this.count(ch + 3, 5, dt); n > 0; n--) puff(x - 0.9, y + rr(rng, -0.4, 0.4), STANCE + 25.5, 0.25, 1.2, 1.6, -1.4, 0.6, -0.8);
      }
      // dust blown off the pad by the landing burn, and a ring of it at touchdown
      const landing = s.rocket === 'booster' && s.thrust > 0;
      const low = landing ? Math.max(0, 1 - s.z / 14) : u >= TOUCHDOWN && u < TOUCHDOWN + 0.15 ? 2.5 : 0;
      for (let n = this.count(ch + 4, 28 * low, dt); n > 0; n--) {
        const a = rr(rng, 0, Math.PI * 2), v = rr(rng, 4, 8);
        puff(x + Math.cos(a) * 1.2, y + Math.sin(a) * 1.2, 0.3, 0.6, rr(rng, 1.8, 3), rr(rng, 1.8, 2.8), Math.cos(a) * v, Math.sin(a) * v, rr(rng, 0.1, 0.8));
      }
    });
    for (const p of this.smoke) p.update(dt);
  }

  items(out: Item[]) {
    for (const u of this.pads) out.push(u);
    for (const f of this.flights) if (f) out.push(f);
  }

  private readonly puffs: Item[] = [];

  /**
   * The smoke, drawn over everything else once the scene's items are drawn (in the depth sort, puffs drifting past a
   * lightning tower's tall box swapped in front of and behind it from frame to frame), back to front among itself;
   * then the flames' hot cores over it.
   */
  over(r: R) {
    const all = this.puffs;
    all.length = 0;
    for (const p of this.smoke) p.items(all);
    all.sort((a, b) => a.x0 + a.y0 + a.z0 - (b.x0 + b.y0 + b.z0));
    for (const p of all) p.draw(r);
    // then the engines' fire again, its core over the smoke
    this.pads.forEach((u, i) => {
      const f = this.flights[i], s = u.s;
      if (f) flame(r, f.rocket, 1, 0, true, true);
      else if (s && s.thrust > 0 && s.rocket !== 'none' && !u.hidden) flame(r, u.rocket, s.thrust, 0, s.rocket === 'stack', true);
    });
  }

  shadows(ctx: Ctx) {
    for (const u of this.pads) {
      if (u.s && u.s.rocket !== 'none') column(ctx, u.rocket, u.s.rocket === 'stack' ? STACK_H : BOOSTER_H);
      column(ctx, u.armPose, 33, 0.5);
    }
    for (const f of this.flights) if (f && f.rocket.z < 70) column(ctx, f.rocket, STACK_H);
  }

  /** At night, the engines' light on the ground. */
  lights(ctx: Ctx) {
    this.pads.forEach((u, i) => {
      const f = this.flights[i], s = u.s;
      if (f) flameGlow(ctx, u.x, u.y, f.rocket.z - STANCE, 1);
      else if (s && s.thrust > 0) flameGlow(ctx, u.x, u.y, s.rocket === 'stack' ? 0 : s.z, s.rocket === 'stack' ? s.thrust : 0.7);
    });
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
