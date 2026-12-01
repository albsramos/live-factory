// The launch site's clock: what each pad and each landing zone is doing at any moment, as pure functions of the time
// into its own 40-second cycle. The two pads run half a cycle apart, and so do the two zones, a little behind the
// pads: a launch every 20 seconds, and a booster landing every 20 seconds between them.
//
// A pad's cycle, from lift-off (u = 0): the strongback lets go and the rocket climbs out of sight; the arm lays itself
// down (1–5 s) and the transporter rolls back into the hangar (5–13 s), whose door closes (13–15 s). Inside, out of
// sight, the next rocket is loaded onto it. The door opens again (23–25 s), the transporter rolls the rocket out to
// the pad (25–33 s), the arm swings it up onto the mount (33–38 s), it vents for a while, the arm tilts back a little
// (39.3 s) and the engines light (39.4 s), with the hold-down until lift-off.
//
// A zone's cycle, from when the booster drops into view (u = 0): it falls with its grid fins out, lights an engine to
// brake (1.8 s), puts its legs down and touches down (5.4 s). The door behind opens (6.5–8 s), the transporter rolls
// out to it (8–14 s), the arm comes up to it (14–17.5 s) and holds it while its legs and fins fold (17.7–19.3 s),
// lays it down (19.5–24.5 s) and rolls it in (24.5–31 s), and the door closes (31–33 s).

import { smooth } from '../core';
import { STANCE } from '../rocket/legsFins';

/** the launch pads (the rocket's axis on its mount) and the landing zones (where a booster's axis comes down) */
export const PADS = [{ x: 111.5, y: 22 }, { x: 131.5, y: 22 }] as const;
export const ZONES = [{ x: 87.5, y: -12 }, { x: 100, y: -12 }] as const;

export const PERIOD = 40;
/** when in the site's clock each pad launches, and each zone's booster drops into view */
export const PAD_AT = [0, 20] as const;
export const ZONE_AT = [7, 27] as const;
/** the time into a cycle starting at `at`, at site time `t` */
export const cycle = (t: number, at: number) => (((t - at) % PERIOD) + PERIOD) % PERIOD;

/** the strongback's tilt back off a rocket about to lift off */
export const TILT = 0.1;
const DOWN = Math.PI / 2;
/** 0 → 1 between `a` and `b`, eased */
const ramp = (u: number, a: number, b: number) => smooth((u - a) / (b - a));

export interface PadState {
  /** the hangar door, 0 shut … 1 open */
  open: number;
  /** how far back towards (and into) the hangar the transporter is, 0 at the pad … 1 parked inside */
  back: number;
  /** the strongback's tip: π/2 lying down, 0 upright */
  arm: number;
  /** whether a rocket is on the strongback (or standing on the mount, held down) */
  carry: boolean;
  /** the engines, 0 off … 1 at full thrust */
  thrust: number;
  /** seconds since lift-off while the rocket is in flight, or −1 */
  flight: number;
}

export function padState(u: number): PadState {
  const open = u < 13 ? 1 : u < 15 ? 1 - ramp(u, 13, 15) : u < 23 ? 0 : u < 25 ? ramp(u, 23, 25) : 1;
  const back = u < 5 ? 0 : u < 13 ? ramp(u, 5, 13) : u < 25 ? 1 : u < 33 ? 1 - ramp(u, 25, 33) : 0;
  const arm =
    u < 1 ? TILT : u < 5 ? TILT + (DOWN - TILT) * ramp(u, 1, 5) : u < 33 ? DOWN : u < 38 ? DOWN * (1 - ramp(u, 33, 38)) : u < 39.3 ? 0 : TILT * ramp(u, 39.3, 39.9);
  const thrust = u >= 39.4 ? (u - 39.4) / 0.6 : u < 9 ? 1 : 0;
  // the next rocket goes on a second after the door has shut
  return { open, back, arm, carry: u >= 16, thrust, flight: u < 9 ? u : -1 };
}

/** the height a rocket stands at on its mount */
export const MOUNT_Z = 2.6;
/** the rocket's height in flight (its base), `s` seconds after lift-off: slow off the mount, then faster and faster */
export const flightZ = (s: number) => MOUNT_Z + 1.3 * s * s + 0.8 * s * s * s;

/** coasting down at 18 m/s, then braking at 5 m/s² for 3.6 s to stand on its legs */
const COAST = 1.8, BURN = 3.6, V0 = 18;
const BURN_Z = STANCE + (V0 * BURN) / 2;
export const TOUCHDOWN = COAST + BURN;
/** the height a booster drops into view from (its base) */
export const DROP_Z = BURN_Z + V0 * COAST;

export interface ZoneState {
  open: number;
  back: number;
  arm: number;
  /** whether there is a booster at the zone (falling, standing or on the strongback) */
  booster: boolean;
  /** its base's height while it stands free (falling or landed), or −1 once the strongback holds it */
  z: number;
  legs: number;
  fins: number;
  thrust: number;
}

export function zoneState(u: number): ZoneState {
  const open = u < 6.5 ? 0 : u < 8 ? ramp(u, 6.5, 8) : u < 31 ? 1 : u < 33 ? 1 - ramp(u, 31, 33) : 0;
  const back = u < 8 ? 1 : u < 14 ? 1 - ramp(u, 8, 14) : u < 24.5 ? 0 : u < 31 ? ramp(u, 24.5, 31) : 1;
  const arm = u < 14 ? DOWN : u < 17.5 ? DOWN * (1 - ramp(u, 14, 17.5)) : u < 19.5 ? 0 : u < 24.5 ? DOWN * ramp(u, 19.5, 24.5) : DOWN;
  let z = -1;
  if (u < COAST) z = DROP_Z - V0 * u;
  else if (u < TOUCHDOWN) {
    const s = u - COAST;
    z = BURN_Z - V0 * s + (0.5 * V0 * s * s) / BURN;
  } else if (u < 19.5) z = STANCE;
  const fold = 1 - ramp(u, 17.7, 19.3);
  const legs = u < TOUCHDOWN - 1.8 ? 0 : u < TOUCHDOWN - 0.2 ? ramp(u, TOUCHDOWN - 1.8, TOUCHDOWN - 0.2) : fold;
  const thrust = u >= COAST && u < TOUCHDOWN ? 1 : 0;
  // (and the booster comes off a second after the door has shut)
  return { open, back, arm, booster: u < 34, z, legs, fins: fold, thrust };
}
