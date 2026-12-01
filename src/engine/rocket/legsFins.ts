// The booster's four landing legs and four grid fins, in the rocket's frame (falconMesh.ts), each a mesh of its own
// per deploy step so the drawing can put the ones on the camera's side in front of the body and the rest behind it.
//
// A leg is hinged at the foot of the body. Stowed, it lies flat up the side with its foot at the top; deploying, it
// swings out and down through 115° until its foot pad rests on the ground below the engines, pushed by a telescoping
// strut from higher up the body. A grid fin is hinged at the interstage: stowed, it lies flat up against it;
// deployed, it sticks straight out, a lattice panel the air flows through.

import { MeshBuilder, type Mesh } from '../mesh';
import { R, SLOT } from './falconMesh';

/** deploy steps cached per leg and fin (0 stowed … STEPS deployed) */
export const STEPS = 48;
/** the grid fins point along l, w, −l and −w; the legs between them, on the diagonals, as on the real one (which also
 * leaves the −w side clear between two legs for the recovery strongback to come up to a landed booster) */
const D = Math.SQRT1_2;
export const FIN_DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
export const LEG_DIRS = [[D, D], [-D, D], [-D, -D], [D, -D]] as const;

const LEG = { hingeZ: 1.0, hingeR: R + 0.06, len: 4.8, open: (115 / 180) * Math.PI, w0: 0.5, w1: 0.28, thick: 0.16 };
const STRUT = { z: 4.3, at: 0.6, w: 0.13 };
const FIN = { hingeZ: 22.35, hingeR: R + 0.08, len: 0.78, w: 0.62, thick: 0.14, bar: 0.075 };

const PAD = 0.12;
/** How far below the base of the skirt a deployed leg's foot pad reaches: the height the booster stands at. */
export const STANCE = -(LEG.hingeZ + LEG.len * Math.cos(LEG.open)) + PAD / 2;
/** how far out a deployed foot reaches from the centre line */
export const SPAN = LEG.hingeR + LEG.len * Math.sin(LEG.open);

export type V3 = [number, number, number];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => {
  const d = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / d, a[1] / d, a[2] / d];
};

/** A straight bar from p0 to p1, `w0` → `w1` wide along `s` and `t` thick across it: one convex part. */
export function beam(b: MeshBuilder, p0: V3, p1: V3, s: V3, w0: number, w1: number, t: number, mat: number) {
  const n = unit(cross(s, unit([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]])));
  const corners = (p: V3, w: number) =>
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => {
      const q = add(add(p, s, (a * w) / 2), n, (c * t) / 2);
      return b.vert(q[0], q[1], q[2]);
    });
  const a = corners(p0, w0), c = corners(p1, w1);
  for (let i = 0; i < 4; i++) b.face([a[i], a[(i + 1) % 4], c[(i + 1) % 4], c[i]], mat);
  b.face(a.slice(), mat);
  b.face(c.slice(), mat);
  b.group();
}

/** The leg pointing along LEG_DIRS[k], swung out by `f` (0 stowed, 1 deployed). */
function leg(k: number, f: number): Mesh {
  const b = new MeshBuilder();
  const [ul, uw] = LEG_DIRS[k];
  const th = LEG.open * f;
  const dir: V3 = [ul * Math.sin(th), uw * Math.sin(th), Math.cos(th)];
  const s: V3 = [-uw, ul, 0];
  const hinge: V3 = [ul * LEG.hingeR, uw * LEG.hingeR, LEG.hingeZ];
  const foot = add(hinge, dir, LEG.len);
  // the strut first, so it stands behind the leg it pushes
  if (f > 0.12) {
    const top: V3 = [ul * (R - 0.04), uw * (R - 0.04), STRUT.z];
    beam(b, top, add(hinge, dir, LEG.len * STRUT.at), s, STRUT.w, STRUT.w, STRUT.w, SLOT.carbon);
  }
  beam(b, hinge, foot, s, LEG.w0, LEG.w1, LEG.thick, SLOT.carbon);
  // the foot pad: a plate that lies flat on the ground once the leg is fully down
  // (its long axis turns with the leg, at the angle that is level when the leg is down)
  const tilt = th - LEG.open + Math.PI / 2;
  const along: V3 = [ul * Math.sin(tilt), uw * Math.sin(tilt), Math.cos(tilt)];
  beam(b, add(foot, along, -0.34), add(foot, along, 0.3), s, 0.5, 0.5, PAD, SLOT.carbon);
  return b.build();
}

/** The grid fin pointing along FIN_DIRS[k], opened by `f` (0 folded up, 1 straight out): a frame with a 3 × 3 lattice. */
function fin(k: number, f: number): Mesh {
  const b = new MeshBuilder();
  const [ul, uw] = FIN_DIRS[k];
  const th = (Math.PI / 2) * f;
  const dir: V3 = [ul * Math.sin(th), uw * Math.sin(th), Math.cos(th)];
  const s: V3 = [-uw, ul, 0];
  const hinge: V3 = [ul * FIN.hingeR, uw * FIN.hingeR, FIN.hingeZ];
  const at = (a: number, c: number) => add(add(hinge, dir, a), s, c);
  const { len: L, w: W, bar, thick } = FIN;
  for (const c of [-W / 2 + bar / 2, -W / 6, W / 6, W / 2 - bar / 2]) beam(b, at(0, c), at(L, c), s, bar, bar, thick, SLOT.carbon);
  for (const a of [bar / 2, L / 3, (2 * L) / 3, L - bar / 2]) beam(b, at(a, -W / 2), at(a, W / 2), dir, bar, bar, thick, SLOT.carbon);
  return b.build();
}

const legCache: Mesh[][] = LEG_DIRS.map(() => []);
const finCache: Mesh[][] = FIN_DIRS.map(() => []);
const step = (f: number) => Math.round(Math.min(1, Math.max(0, f)) * STEPS);

/** Leg `k` at deploy fraction `f`, from the cache. */
export function legMesh(k: number, f: number): Mesh {
  const i = step(f);
  return (legCache[k][i] ??= leg(k, i / STEPS));
}

/** Grid fin `k` at deploy fraction `f`, from the cache. */
export function finMesh(k: number, f: number): Mesh {
  const i = step(f);
  return (finCache[k][i] ??= fin(k, i / STEPS));
}
