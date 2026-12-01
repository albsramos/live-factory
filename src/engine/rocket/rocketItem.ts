// Drawing a Falcon 9 in a pose: where it stands, which way it faces, how far it is tipped over (lying on the
// strongback or standing), how far its legs and grid fins are out, and whether it is the clean full stack or a
// sooty returned booster. The legs and fins on the camera's side are drawn after the body, the rest before it.

import type { R } from '../draw';
import { drawMesh, type MatSlot, type Mesh } from '../mesh';
import type { Palette } from '../palette';
import { FALCON } from './falconMesh';
import { DIRS, finMesh, legMesh } from './legsFins';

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
  variant: 'stack' | 'booster';
  /** a returned booster, its skin streaked with soot */
  sooty: boolean;
}

/** A pose standing upright at a point, legs and fins stowed. */
export function standing(x: number, y: number, z: number, variant: FalconPose['variant']): FalconPose {
  return { x, y, z, hx: 1, hy: 0, tip: 0, legs: 0, fins: 0, variant, sooty: variant === 'booster' };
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
  FAR.length = 0;
  NEAR.length = 0;
  for (let k = 0; k < DIRS.length; k++) {
    const near = facesCamera(p, DIRS[k][0], DIRS[k][1]) ? NEAR : FAR;
    near.push(legMesh(k, p.legs), finMesh(k, p.fins));
  }
  const roll = p.tip === 0 ? undefined : p.tip;
  for (const f of FAR) drawMesh(r, f, p.x, p.y, p.z, p.hx, p.hy, m, roll, 0);
  drawMesh(r, FALCON[p.variant], p.x, p.y, p.z, p.hx, p.hy, m, roll, 0);
  for (const f of NEAR) drawMesh(r, f, p.x, p.y, p.z, p.hx, p.hy, m, roll, 0);
}
