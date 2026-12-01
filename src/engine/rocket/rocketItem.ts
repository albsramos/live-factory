// Drawing a Falcon 9 in a pose: where it stands, which way it faces, how far it is tipped over (lying on the
// strongback or standing), how far its legs and grid fins are out, and whether it is the clean full stack or a
// sooty returned booster. The legs and fins on the camera's side are drawn after the body, the rest before it.

import type { R } from '../draw';
import { drawMesh, type MatSlot, type Mesh } from '../mesh';
import type { Palette } from '../palette';
import { BOOSTER_H, FAIRING_R, FALCON, R as BODY_R, STACK_H } from './falconMesh';
import { FIN_DIRS, finMesh, LEG_DIRS, legMesh, SPAN } from './legsFins';

export interface FalconPose {
  /** the base of the engine skirt, in the world */
  x: number;
  y: number;
  z: number;
  /** which way the rocket's l axis points on the ground */
  hx: number;
  hy: number;
  /** tipped over about its l axis at its base: 0 standing, π/2 lying along −w */
  tip: number;
  /** 0 stowed … 1 deployed */
  legs: number;
  fins: number;
  /** the whole rocket, the booster alone, or its head alone (no legs or fins) */
  variant: 'stack' | 'booster' | 'head';
  /** a returned booster, its skin streaked with soot */
  sooty: boolean;
}

const MATS: MatSlot[] = [];

function mats(pal: Palette, sooty: boolean): MatSlot[] {
  const k = pal.rocket;
  MATS[0] = k.body;
  MATS[1] = k.carbon;
  MATS[2] = k.bell;
  for (let i = 0; i < 3; i++) MATS[3 + i] = sooty ? k.soot[i] : k.body;
  return MATS;
}

/** Whether direction (ul, uw) of the rocket's frame points towards the camera once posed. */
function facesCamera(p: FalconPose, ul: number, uw: number) {
  const c = Math.cos(p.tip), s = Math.sin(p.tip);
  const w = uw * c, z = uw * s;
  const x = ul * p.hx - w * p.hy, y = ul * p.hy + w * p.hx;
  return x + y + z > 1e-6;
}

const FAR: Mesh[] = [];
const NEAR: Mesh[] = [];

/** Draw the rocket in its pose, in design space. */
export function drawFalcon(r: R, pal: Palette, p: FalconPose) {
  const m = mats(pal, p.sooty);
  const roll = p.tip === 0 ? undefined : p.tip;
  if (p.variant === 'head') {
    drawMesh(r, FALCON.head, p.x, p.y, p.z, p.hx, p.hy, m, roll, 0);
    return;
  }
  FAR.length = 0;
  NEAR.length = 0;
  for (let k = 0; k < 4; k++) {
    (facesCamera(p, LEG_DIRS[k][0], LEG_DIRS[k][1]) ? NEAR : FAR).push(legMesh(k, p.legs));
    (facesCamera(p, FIN_DIRS[k][0], FIN_DIRS[k][1]) ? NEAR : FAR).push(finMesh(k, p.fins));
  }
  for (const f of FAR) drawMesh(r, f, p.x, p.y, p.z, p.hx, p.hy, m, roll, 0);
  drawMesh(r, FALCON[p.variant], p.x, p.y, p.z, p.hx, p.hy, m, roll, 0);
  for (const f of NEAR) drawMesh(r, f, p.x, p.y, p.z, p.hx, p.hy, m, roll, 0);
}

export interface Box {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
}

/**
 * Grow `b` to hold the rocket in its pose (its body, and its legs as far as they are out). The rocket's frame is
 * assumed to face along x (hx 1), so it tips over towards −y, which is how every rocket on the launch site moves.
 */
export function growBox(b: Box, p: FalconPose) {
  const h = p.variant === 'booster' ? BOOSTER_H : STACK_H;
  const r = p.variant === 'head' ? FAIRING_R : Math.max(p.variant === 'stack' ? FAIRING_R : BODY_R + 0.9, BODY_R + (SPAN - BODY_R) * p.legs);
  const c = Math.cos(p.tip), s = Math.sin(p.tip);
  // the axis from the base (with the bells below it) to the top, tipped over towards −y
  for (const z of [p.variant === 'head' ? BOOSTER_H : -0.7, h]) {
    const y = p.y - z * s, zz = p.z + z * c;
    b.x0 = Math.min(b.x0, p.x - r);
    b.x1 = Math.max(b.x1, p.x + r);
    b.y0 = Math.min(b.y0, y - r);
    b.y1 = Math.max(b.y1, y + r);
    // deployed legs reach down to the ground below the base
    b.z0 = Math.min(b.z0, zz - r * s - (p.legs > 0 ? 1.2 * c : 0));
    b.z1 = Math.max(b.z1, zz + r * s);
  }
  return b;
}

/** An empty box to grow. */
export const emptyBox = (): Box => ({ x0: Infinity, y0: Infinity, z0: Infinity, x1: -Infinity, y1: -Infinity, z1: -Infinity });

/**
 * Where the rocket's base goes when it turns about a hinge: the strongback's, at (hx, hy, hz) in the world, which in
 * the rocket's frame sits `back` metres behind its axis (on −w, i.e. towards −y) and `up` metres above its base.
 * Standing (tip 0) the base is at (hx, hy + back, hz − up); lying (tip π/2) it lies along −y, `back` metres up.
 */
export function aboutHinge(p: FalconPose, hx: number, hy: number, hz: number, back: number, up: number, tip: number) {
  const c = Math.cos(tip), s = Math.sin(tip);
  // the base relative to the hinge, in (w, z), turned by the tip
  const w = back * c + up * s, z = back * s - up * c;
  p.x = hx;
  p.y = hy + w;
  p.z = hz + z;
  p.hx = 1;
  p.hy = 0;
  p.tip = tip;
  return p;
}
