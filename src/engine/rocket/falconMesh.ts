// The Falcon 9 at half scale, built in its own frame: z up its length from the base of the booster's engine skirt
// (z 0), l and w across it. Two variants share the booster: the full stack (second stage and fairing on top, as it
// rolls out and launches) and the booster alone (open above the interstage, as it comes back to land). The legs and
// grid fins are separate meshes per deploy angle (legsFins.ts), so they can swing out.
//
// Material slots: 0 white skin, 1 carbon (interstage, skirt), 2 engine bells, 3–5 the booster's three bands from the
// top down (white on a clean booster, soot on a returned one).

import { MeshBuilder, type Mesh } from '../mesh';

/** the booster's radius and its sections (z, m) */
export const R = 0.92;
export const SKIRT = 0.9;
export const INTERSTAGE = [20.8, 23.2] as const;
/** the fairing's radius, wider than the body as on the real one */
export const FAIRING_R = 1.3;
/** the full stack's height, and the booster's alone */
export const STACK_H = 36.4;
export const BOOSTER_H = INTERSTAGE[1];
/** where the booster's bands change: soot is heaviest near the top */
const BANDS = [13.6, 6.4] as const;

export const SLOT = { white: 0, carbon: 1, bell: 2, bandTop: 3, bandMid: 4, bandLow: 5 } as const;

/** A ring of `n` points of radius `r`, offset half a step so a face, not an edge, faces each axis. */
export function ring(r: number, n = 16, cx = 0, cy = 0): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}

/** The nine Merlin bells under the skirt (l, w): one in the middle, then eight round the edge. */
export const ENGINES: readonly (readonly [number, number])[] = [
  [0, 0],
  ...Array.from({ length: 8 }, (_, i) => [Math.cos((i / 8) * Math.PI * 2) * 0.6, Math.sin((i / 8) * Math.PI * 2) * 0.6] as const),
];
/** a bell's mouth: how far below the skirt's base it opens, and its radius */
export const BELL = { exit: -0.62, r: 0.19 } as const;

function engines(b: MeshBuilder) {
  for (const [cl, cw] of ENGINES) b.frustum(ring(BELL.r, 8, cl, cw), BELL.exit, ring(0.09, 8, cl, cw), 0.02, SLOT.bell, SLOT.bell, true);
}

/** The booster from its skirt to the top of the interstage (its top dark where the second stage has gone). */
function booster(b: MeshBuilder) {
  const body = ring(R);
  b.frustum(body, 0, body, SKIRT, SLOT.carbon, SLOT.carbon, true);
  b.frustum(body, SKIRT, body, BANDS[1], SLOT.bandLow, SLOT.bandLow);
  b.frustum(body, BANDS[1], body, BANDS[0], SLOT.bandMid, SLOT.bandMid);
  b.frustum(body, BANDS[0], body, INTERSTAGE[0], SLOT.bandTop, SLOT.bandTop);
  b.frustum(body, INTERSTAGE[0], body, INTERSTAGE[1], SLOT.carbon, SLOT.carbon);
}

/** The second stage and the fairing: an adapter flaring out to the fairing's width, then its ogive nose. */
function upper(b: MeshBuilder) {
  const body = ring(R);
  b.frustum(body, INTERSTAGE[1], body, 29.6, SLOT.white, SLOT.white);
  b.frustum(ring(R + 0.02), 29.6, ring(FAIRING_R), 30.1, SLOT.white, SLOT.white);
  b.frustum(ring(FAIRING_R), 30.1, ring(FAIRING_R), 32.6, SLOT.white, SLOT.white);
  // a tangent ogive in five steps, ending in a small rounded tip
  const z0 = 32.6, z1 = STACK_H - 0.12, steps = 5;
  let rPrev = FAIRING_R, zPrev = z0;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const r = Math.max(0.12, FAIRING_R * Math.sqrt(1 - t * t * 0.985));
    const z = z0 + (z1 - z0) * t;
    b.frustum(ring(rPrev), zPrev, ring(r), z, SLOT.white, SLOT.white);
    rPrev = r;
    zPrev = z;
  }
  b.frustum(ring(rPrev), zPrev, ring(0.04), STACK_H, SLOT.white, SLOT.white);
}

function build(variant: 'stack' | 'booster' | 'head'): Mesh {
  const b = new MeshBuilder();
  if (variant !== 'head') {
    engines(b);
    booster(b);
  }
  if (variant !== 'booster') upper(b);
  return b.build();
}

/**
 * The rocket's body without legs or fins, built once: the whole stack, the booster alone, and the head alone (the
 * second stage and fairing, in the same frame, so it is posed like the booster it goes onto).
 */
export const FALCON = { stack: build('stack'), booster: build('booster'), head: build('head') };
