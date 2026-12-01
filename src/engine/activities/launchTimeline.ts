// The launch site's clock: what each pad is doing at any moment, as pure functions of the time into its own
// 60-second cycle. Each pad is a launch pad and a landing pad in one, and the three run a third of a cycle apart: a
// launch every 20 seconds, and a booster landing every 20 seconds, each pad's about 24 seconds after its own launch
// (time enough, in the scene, for the rocket to have gone up and its booster to come back).
//
// A pad's cycle, from lift-off (u = 0):
//   0       the strongback, tilted back, lets go and the rocket climbs out of sight; the arm lays itself down
//   18      a returning booster drops into view above the same pad, grid fins out, and lights an engine to brake
//   24.4    it touches down on its legs, among the hold-down posts
//   25–28   the arm swings up to it, and holds it while its legs and fins fold (28–30)
//   30–33.5 the arm lays it down, and the transporter rolls it up the glass tunnel and in through the factory's door
//           (34–42), which shuts behind it (42.5–43.5)
//   45      inside, out of sight, it has been given a new upper stage and fairing (the "head")
//   46.5–54.5 the door opens (45.5–46.5), the transporter rolls the whole rocket back out to the pad, the door shuts
//           (54.6–55.6) and the arm swings the rocket up (54.5–58.5); from there it stands on the posts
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
const DROP_AT = 18, COAST = 2.8, BURN = 3.6, V0 = 18;
const BURN_Z = STANCE + (V0 * BURN) / 2;
export const TOUCHDOWN = DROP_AT + COAST + BURN;
/** the height a booster drops into view from (its base) */
export const DROP_Z = BURN_Z + V0 * COAST;
/** when the head is on and the booster becomes a whole rocket again, inside the factory with its door shut */
export const MATED = 45;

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
  /** the factory's door at the end of this pad's tunnel, 0 shut … 1 open */
  door: number;
  /** the rocket stands upright on the posts by itself (the arm, upright too, may tilt back off it) */
  standing: boolean;
}

export function padState(u: number): PadState {
  const back = u < 34 ? 0 : u < 42 ? ease(u, 34, 42) : u < 46.5 ? 1 : 1 - ease(u, 46.5, 54.5);
  let arm: number;
  if (u < 0.6) arm = TILT;
  else if (u < 4.6) arm = TILT + (DOWN - TILT) * ease(u, 0.6, 4.6);
  else if (u < 25) arm = DOWN;
  else if (u < 28) arm = DOWN * (1 - ease(u, 25, 28));
  else if (u < 30) arm = 0;
  else if (u < 33.5) arm = DOWN * ease(u, 30, 33.5);
  else if (u < 54.5) arm = DOWN;
  else if (u < 58.5) arm = DOWN * (1 - ease(u, 54.5, 58.5));
  else if (u < 59.2) arm = 0;
  else arm = TILT * ease(u, 59.2, 59.8);

  // the landing
  let z = -1;
  if (u >= DROP_AT && u < DROP_AT + COAST) z = DROP_Z - V0 * (u - DROP_AT);
  else if (u >= DROP_AT + COAST && u < TOUCHDOWN) {
    const s = u - DROP_AT - COAST;
    z = BURN_Z - V0 * s + (0.5 * V0 * s * s) / BURN;
  } else if (u >= TOUCHDOWN && u < 28) z = STANCE;
  const fold = 1 - ease(u, 28, 30);
  const legs = u < TOUCHDOWN - 1.8 ? 0 : u < TOUCHDOWN ? ease(u, TOUCHDOWN - 1.8, TOUCHDOWN - 0.2) : fold;

  const rocket = u < DROP_AT ? 'none' : u < MATED ? 'booster' : 'stack';
  const burning = u >= DROP_AT + COAST && u < TOUCHDOWN;
  const thrust = burning ? 1 : u >= 59.4 ? (u - 59.4) / 0.6 : 0;
  // open while the transporter goes in and comes out, shut while the head goes on
  const door = u < 33 ? 0 : u < 34 ? ease(u, 33, 34) : u < 42.5 ? 1 : u < 43.5 ? 1 - ease(u, 42.5, 43.5) : u < 45.5 ? 0 : u < 46.5 ? ease(u, 45.5, 46.5) : u < 54.6 ? 1 : u < 55.6 ? 1 - ease(u, 54.6, 55.6) : 0;
  // once the arm has it upright, the rocket stands on the posts: the arm may then tilt back off it
  const standing = rocket === 'stack' && u >= 58.5;
  return { back, arm, rocket, z, legs, fins: u < DROP_AT ? 0 : fold, thrust, flight: u < 9 ? u : -1, door, standing };
}
