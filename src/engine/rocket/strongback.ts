// The strongback: the lattice arm on a wheeled transporter that rolls a rocket out of its hangar on rails, swings it
// up to stand on the launch mount, and lets go at lift-off; and its twin at each landing zone, which comes up to a
// landed booster, holds it while the legs fold, lays it down and takes it in. The arm is built in the rocket's frame
// (falconMesh.ts) so it is drawn in the same pose as the rocket it holds: two rails `back` metres behind the rocket's
// axis, cross ties and braces between them, and clamp arms reaching to the rocket. The transporter is a long low deck
// on bogies, drawn as boxes.

import { CLAY_EDGE, box, type R } from '../draw';
import { drawMesh, MeshBuilder, type MatSlot, type Mesh } from '../mesh';
import type { Palette } from '../palette';
import { R as BODY_R } from './falconMesh';
import { beam, type V3 } from './legsFins';
import type { FalconPose } from './rocketItem';

/** how far behind the rocket's axis the arm's rails run */
export const BACK = 1.5;
/** the hinge's height above the ground, on the transporter's front end */
export const HINGE_Z = 2.0;
/** the transporter's deck: half its width, and the height of its top */
export const DECK = { half: 1.7, z0: 0.5, z1: 1.72 };

/** The arm from `z0` to `z1` up the rocket's frame, with clamp arms at the heights in `clamps`. */
function arm(z0: number, z1: number, clamps: number[]): Mesh {
  const b = new MeshBuilder();
  const w = -BACK, half = 0.6, bar = 0.2;
  const s: V3 = [1, 0, 0];
  const up: V3 = [0, 0, 1];
  // braces first, then the rails over them, then the clamp arms on top
  let left = true;
  for (let z = z0 + 0.3; z + 2.4 < z1; z += 2.4) {
    beam(b, [left ? -half : half, w, z], [left ? half : -half, w, z + 2.4], [0, 1, 0], 0.1, 0.1, 0.1, 0);
    left = !left;
  }
  for (let z = z0 + 0.3; z < z1; z += 2.4) beam(b, [-half, w, z], [half, w, z], up, 0.14, 0.14, 0.14, 0);
  for (const l of [-half, half]) beam(b, [l, w, z0], [l, w, z1], s, bar, bar, bar, 0);
  for (const z of clamps) beam(b, [0, w, z], [0, -BODY_R - 0.04, z], up, 0.26, 0.2, 0.18, 0);
  return b.build();
}

/** the launch strongback, the full stack's height, and the recovery one, the booster's */
export const ARMS = {
  stack: (up: number) => arm(up + 0.12, 33.4, [8, 16, 23.8, 28.6]),
  booster: (up: number) => arm(up + 0.12, 21.6, [7, 13.5, 20]),
};

const MATS: MatSlot[] = [];

/** Draw the arm in the pose of the rocket it holds (or would hold). */
export function drawArm(r: R, pal: Palette, m: Mesh, p: FalconPose) {
  MATS[0] = pal.steel;
  drawMesh(r, m, p.x, p.y, p.z, p.hx, p.hy, MATS, p.tip === 0 ? undefined : p.tip, 0);
}

/**
 * The transporter, its front end (the hinge) at (x, y), running `len` metres back along −y: bogies, the deck, and a
 * hinge block at the front that the arm turns on.
 */
export function drawTransporter(r: R, pal: Palette, x: number, y: number, len: number) {
  const { half, z0, z1 } = DECK;
  // bogies from the back, so the nearer ones stand in front
  for (let k = Math.floor(len / 5.5); k >= 0; k--) {
    const by = Math.max(y - len + 0.2, y - 1.2 - k * 5.5);
    box(r, x - half + 0.1, by - 1.6, 0, x + half - 0.1, by, z0, pal.dark);
  }
  box(r, x - half, y - len, z0, x + half, y, z1, pal.concrete, { edge: CLAY_EDGE });
  box(r, x - 0.9, y - 0.9, z1, x + 0.9, y, HINGE_Z + 0.1, pal.steel);
}

/** The transporter's box, for sorting. */
export function transporterBox(x: number, y: number, len: number) {
  return { x0: x - DECK.half, y0: y - len, z0: 0, x1: x + DECK.half, y1: y, z1: HINGE_Z + 0.1 };
}
