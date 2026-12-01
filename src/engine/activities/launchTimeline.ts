// The launch site's clock: what each pad is doing at any moment, as pure functions of the time into its own
// 60-second cycle. Each pad is a launch pad and a landing pad in one, and the three run a third of a cycle apart: a
// launch every 20 seconds, and a booster landing every 20 seconds, 10 seconds after each launch.
//
// A pad's cycle, from lift-off (u = 0):
//   0       the strongback, tilted back, lets go and the rocket climbs out of sight; the arm lays itself down
//   5       a returning booster drops into view above the same pad (well below the rocket that just left it), grid
//           fins out, and lights an engine to brake
//   11.4    it touches down on its legs, among the hold-down posts
//   12–15.5 the arm swings up to it, and holds it while its legs and fins fold (15.5–18)
//   18      the arm lays it down, and the transporter rolls it up the glass tunnel into the assembly hall (22.5–34.5)
//   35–40   in the hall an overhead crane brings a new upper stage and fairing (the "head") out of the production
//           building behind and slides it onto the booster; the crane goes back in (40.5–44.5)
//   42–54   the transporter rolls the whole rocket back out to the pad, and the arm swings it up (54–58.5)
//   59.2    the arm tilts back off it, the engines light (59.4), and at 60 it lifts off again.
// Every move eases in and out (a quintic, so even the acceleration starts and ends at nothing): no jolts.

import { STANCE } from '../rocket/legsFins';

/** the pads, in a row: the rocket's axis on each */
export const PADS = [{ x: 90, y: 16 }, { x: 110, y: 16 }, { x: 130, y: 16 }] as const;

export const PERIOD = 60;
/** when in the site's clock each pad launches */
export const PAD_AT = [0, 20, 40] as const;
/** the time into a cycle starting at `at`, at site time `t` */
export const cycle = (t: number, at: number) => (((t - at) % PERIOD) + PERIOD) % PERIOD;

/** the strongback's tilt back off a rocket about to lift off */
export const TILT = 0.1;
const DOWN = Math.PI / 2;
/** 0 → 1 between `a` and `b`, eased in and out with no jolt at either end */
export function ease(u: number, a: number, b: number) {
  const t = Math.min(1, Math.max(0, (u - a) / (b - a)));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** a rocket stands on the hold-down posts at the height a landed booster stands on its legs */
export const MOUNT_Z = STANCE;
/** the rocket's height in flight (its base), `s` seconds after lift-off: slow off the pad, then faster and faster */
export const flightZ = (s: number) => MOUNT_Z + 1.3 * s * s + 0.8 * s * s * s;

/** the landing: the booster drops into view, coasts down at 18 m/s, then brakes at 5 m/s² for 3.6 s */
const DROP_AT = 5, COAST = 2.8, BURN = 3.6, V0 = 18;
const BURN_Z = STANCE + (V0 * BURN) / 2;
export const TOUCHDOWN = DROP_AT + COAST + BURN;
/** the height a booster drops into view from (its base) */
export const DROP_Z = BURN_Z + V0 * COAST;
/** when the head is on and the booster becomes a whole rocket again */
export const MATED = 40;

export interface PadState {
  /** how far towards (and into) the assembly hall the transporter is: 0 at the pad … 1 parked in the hall */
  back: number;
  /** the strongback's tip: π/2 lying down, 0 upright */
  arm: number;
  /** what is at the pad or on the strongback: nothing, a booster (falling, landed or carried), or a whole rocket */
  rocket: 'none' | 'booster' | 'stack';
  /** a free-standing booster's base height (falling or landed), or −1 once the strongback holds it */
  z: number;
  legs: number;
  fins: number;
  /** the engines: 0 off … 1 (all nine at lift-off; the centre one braking for a landing) */
  thrust: number;
  /** seconds since lift-off while the rocket is in flight, or −1 */
  flight: number;
  /** how far (m) the head still is from the booster's top, on the crane; −1 while it is out of the way */
  head: number;
  /** where the crane is, as that same distance, empty, going back (−1 while it is in the production building) */
  crane: number;
  /** the production building's door for this lane, 0 shut … 1 open */
  door: number;
}

/** the head and the crane start and end this far from the booster's top: inside the production building */
export const HEAD_FAR = 19;

export function padState(u: number): PadState {
  const back = u < 22.5 ? 0 : u < 34.5 ? ease(u, 22.5, 34.5) : u < 42 ? 1 : 1 - ease(u, 42, 54);
  let arm: number;
  if (u < 0.6) arm = TILT;
  else if (u < 4.6) arm = TILT + (DOWN - TILT) * ease(u, 0.6, 4.6);
  else if (u < 12) arm = DOWN;
  else if (u < 15.5) arm = DOWN * (1 - ease(u, 12, 15.5));
  else if (u < 18) arm = 0;
  else if (u < 22.5) arm = DOWN * ease(u, 18, 22.5);
  else if (u < 54) arm = DOWN;
  else if (u < 58.5) arm = DOWN * (1 - ease(u, 54, 58.5));
  else if (u < 59.2) arm = 0;
  else arm = TILT * ease(u, 59.2, 59.8);

  // the landing
  let z = -1;
  if (u >= DROP_AT && u < DROP_AT + COAST) z = DROP_Z - V0 * (u - DROP_AT);
  else if (u >= DROP_AT + COAST && u < TOUCHDOWN) {
    const s = u - DROP_AT - COAST;
    z = BURN_Z - V0 * s + (0.5 * V0 * s * s) / BURN;
  } else if (u >= TOUCHDOWN && u < 15.5) z = STANCE;
  const fold = 1 - ease(u, 15.5, 18);
  const legs = u < TOUCHDOWN - 1.8 ? 0 : u < TOUCHDOWN ? ease(u, TOUCHDOWN - 1.8, TOUCHDOWN - 0.2) : fold;

  const rocket = u < DROP_AT ? 'none' : u < MATED ? 'booster' : 'stack';
  const burning = u >= DROP_AT + COAST && u < TOUCHDOWN;
  const thrust = burning ? 1 : u >= 59.4 ? (u - 59.4) / 0.6 : 0;
  const head = u >= 35 && u < MATED ? HEAD_FAR * (1 - ease(u, 35, MATED)) : -1;
  const crane = head >= 0 ? head : u >= 40.5 && u < 44.5 ? HEAD_FAR * ease(u, 40.5, 44.5) : u >= MATED && u < 40.5 ? 0 : -1;
  const door = u < 33.5 ? 0 : u < 35 ? ease(u, 33.5, 35) : u < 44.5 ? 1 : u < 46 ? 1 - ease(u, 44.5, 46) : 0;
  return { back, arm, rocket, z, legs, fins: u < DROP_AT ? 0 : fold, thrust, flight: u < 9 ? u : -1, head, crane, door };
}
