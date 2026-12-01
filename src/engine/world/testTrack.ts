// With the launch site (the `spaceport` option), a roadster test track in the lawn west of the factory and its car
// park: a long loop with red-and-white kerbs whose two ends lie off the view, so what shows is its east straight,
// running the length of the field (its north half behind the factory), and a stretch of the west one by the left
// edge. South of the factory, on the east straight, is the flip zone: chevrons on the track and a gantry over it where the roadsters (trackCars.ts) take off, and a set-
// down box further on. A grandstand on the infield looks onto it, with staff and Optimus watching, and a paddock
// garage stands further down. Floodlights line the straights and glow at night, with the cars' headlights.
//
// Nothing that moves comes near the grandstand, the gantry's posts or the paddock: the cars keep to the track and the
// spectators sit still, each on its own tier, outside every other item's box.

import type { Activity, Env } from '../activities/activity';
import { C } from '../core';
import { box, CLAY_EDGE, type Ctx, onFaceX, type R } from '../draw';
import { groundPoly, groundRect } from '../ground';
import { Walker } from '../people/walker';
import { BoxItem, FnItem, type Static } from '../statics';
import { buildTrackCars, FLIP, TRACK } from './trackCars';

export { TRACK } from './trackCars';

/** the grandstand on the infield, its front tier facing the flip zone; the paddock garage; the take-off gantry (y) */
const STAND = { x: -54, y0: 84, y1: 110, tiers: 4, step: 0.9, rise: 0.45 };
const PADDOCK = { x0: -68, y0: 66, x1: -60, y1: 78 };
const GANTRY = 74;
/** floodlights along the outside of each straight */
const LIGHTS: [number, number][] = [];
for (let y = 40; y <= 136; y += 16) LIGHTS.push([TRACK.x + TRACK.b + TRACK.w / 2 + 2.3, y], [TRACK.x - TRACK.b - TRACK.w / 2 - 2.3, y]);

/** A stadium outline round the track's centre at radius `r`, as x, y pairs. */
function stadium(r: number, steps = 18) {
  const { x, y, a } = TRACK;
  const out: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI;
    out.push(x + r * Math.cos(t), y + a + r * Math.sin(t));
  }
  for (let i = 0; i <= steps; i++) {
    const t = Math.PI + (i / steps) * Math.PI;
    out.push(x + r * Math.cos(t), y - a + r * Math.sin(t));
  }
  return out;
}

const inRect = (px: number, py: number, x0: number, y0: number, x1: number, y1: number, m: number) => px > x0 - m && px < x1 + m && py > y0 - m && py < y1 + m;

/** Whether a tree at (px, py) would stand on the track, its verges and lights, the grandstand or the paddock (it is
 * cleared). Trees on the rest of the infield stay. */
export function onTrack(px: number, py: number) {
  const { x, y, a, b, w } = TRACK;
  const d = Math.hypot(px - x, Math.max(0, Math.abs(py - y) - a));
  return Math.abs(d - b) < w / 2 + 4.6
    || inRect(px, py, STAND.x - STAND.tiers * STAND.step, STAND.y0, STAND.x, STAND.y1, 2.5)
    || inRect(px, py, PADDOCK.x0, PADDOCK.y0, PADDOCK.x1, PADDOCK.y1, 2.5);
}

export function buildTestTrack(env: Env, statics: Static[]) {
  const { pal } = env;
  const { x, b, w } = TRACK;
  const east = x + b, half = w / 2;

  // the grandstand: tiers stepping up away from the track, each with people and robots sitting on it
  for (let k = 0; k < STAND.tiers; k++) {
    const x1 = STAND.x - k * STAND.step, x0 = x1 - STAND.step, h = STAND.rise * (k + 1);
    statics.push(new BoxItem(x0, STAND.y0, 0, x1, STAND.y1, h, pal.concrete, { edge: CLAY_EDGE }));
    for (let y = STAND.y0 + 0.9; y < STAND.y1 - 0.5; y += 1.3) {
      if (env.rng() < 0.35) continue;
      const s = new Walker(env.rng() < 0.2 ? 'robot' : 'person', pal, env.rng, (x0 + x1) / 2, y);
      s.z = h;
      s.stance = 'sit';
      s.face(1, 0);
      env.crowd.add(s);
    }
  }
  // the paddock garage: a long low building, its doors open onto the infield's east side
  const P = PADDOCK;
  statics.push(new BoxItem(P.x0, P.y0, 0, P.x1, P.y1, 3.4, pal.white, { edge: CLAY_EDGE }, (r) => {
    onFaceX(r, P.x1, P.y0, P.y1, 3.4, (ctx, wd) => {
      ctx.fillStyle = r.night ? pal.windowNight[1] : pal.dark.right;
      for (let u = 0.6; u + 2.4 < wd; u += 3) ctx.fillRect(u, 1.0, 2.4, 2.4);
      ctx.fillStyle = pal.dark.left;
      ctx.fillRect(0, 0, wd, 0.3);
    });
  }));
  // the take-off gantry over the east straight: two posts and a beam with a row of lights, well above any car
  const gx0 = east - half - 1, gx1 = east + half + 1;
  for (const gx of [gx0, gx1]) statics.push(new BoxItem(gx - 0.2, GANTRY - 0.2, 0, gx + 0.2, GANTRY + 0.2, 5.8, pal.steel));
  const beam = new FnItem(gx0 - 0.25, GANTRY - 0.3, 5.8, gx1 + 0.25, GANTRY + 0.3, 6.5, (r) => box(r, gx0 - 0.25, GANTRY - 0.3, 5.8, gx1 + 0.25, GANTRY + 0.3, 6.5, pal.dark)).still();
  beam.overlay = (r: R) => {
    // five lights along the beam's +y face: white by day, glowing at night
    const ctx = r.ctx;
    for (let i = 0; i < 5; i++) {
      const lx = gx0 + ((i + 0.5) / 5) * (gx1 - gx0), X = (lx - GANTRY - 0.3) * C, Y = (lx + GANTRY + 0.3) * 0.5 - 6.15;
      if (r.night) {
        const g = ctx.createRadialGradient(X, Y, 0, X, Y, 1.1);
        g.addColorStop(0, 'rgba(255, 244, 220, 0.95)');
        g.addColorStop(1, 'rgba(255, 244, 220, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(X - 1.1, Y - 1.1, 2.2, 2.2);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(X, Y, 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  statics.push(beam);
  // floodlights on posts along the straights
  for (const [lx, ly] of LIGHTS) {
    const it = new FnItem(lx - 0.35, ly - 0.35, 0, lx + 0.35, ly + 0.35, 6.4, (r) => {
      box(r, lx - 0.12, ly - 0.12, 0, lx + 0.12, ly + 0.12, 6, pal.concrete);
      box(r, lx - 0.35, ly - 0.35, 6, lx + 0.35, ly + 0.35, 6.3, pal.steel);
    }).still();
    it.overlay = (r: R) => {
      if (!r.night) return;
      const X = (lx - ly) * C, Y = (lx + ly) * 0.5 - 6.1;
      const g = r.ctx.createRadialGradient(X, Y, 0, X, Y, 2);
      g.addColorStop(0, 'rgba(255, 236, 196, 0.85)');
      g.addColorStop(1, 'rgba(255, 236, 196, 0)');
      r.ctx.fillStyle = g;
      r.ctx.fillRect(X - 2, Y - 2, 4, 4);
    };
    statics.push(it);
  }

  const cars = buildTrackCars(env);
  const act: Activity = cars;

  const ground = (ctx: Ctx) => {
    // the track, the infield back over its middle, the kerbs and the centre line
    ctx.fillStyle = pal.road;
    ctx.beginPath();
    groundPoly(ctx, stadium(b + half));
    ctx.fill();
    ctx.fillStyle = pal.lawn;
    ctx.beginPath();
    groundPoly(ctx, stadium(b - half));
    ctx.fill();
    ctx.lineJoin = 'round';
    for (const [rad, col, width, dash] of [[b + half, '#e05a4f', 0.5, []], [b + half, '#ffffff', 0.5, [1.2, 1.2]], [b - half, '#e05a4f', 0.4, []], [b - half, '#ffffff', 0.4, [1.2, 1.2]], [b, pal.roadLine, 0.15, [2, 2]]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.setLineDash([...dash]);
      ctx.beginPath();
      groundPoly(ctx, stadium(rad));
      ctx.closePath();
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // the flip zone: chevrons up to the take-off line under the gantry, and the set-down box
    ctx.fillStyle = pal.roadLine;
    for (let y = FLIP.up - 10; y < FLIP.up - 1; y += 2.2) {
      ctx.beginPath();
      groundPoly(ctx, [east - 2.4, y, east, y + 1.2, east + 2.4, y, east + 2.4, y + 0.6, east, y + 1.8, east - 2.4, y + 0.6]);
      ctx.fill();
    }
    ctx.beginPath();
    groundRect(ctx, east - half + 0.4, FLIP.up - 0.3, east + half - 0.4, FLIP.up + 0.3);
    ctx.fill();
    ctx.strokeStyle = pal.roadLine;
    ctx.lineWidth = 0.18;
    ctx.setLineDash([1, 0.8]);
    ctx.beginPath();
    groundPoly(ctx, [east - 2.6, FLIP.down - 4, east + 2.6, FLIP.down - 4, east + 2.6, FLIP.down + 4, east - 2.6, FLIP.down + 4]);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
  };

  /** at night, the cars' headlights, and pools under the floodlights */
  const glow = (ctx: Ctx) => {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    cars.glow(ctx);
    for (const [lx, ly] of LIGHTS) {
      ctx.save();
      ctx.translate((lx - ly) * C, (lx + ly) * 0.5);
      ctx.scale(1, 0.5);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 7);
      g.addColorStop(0, 'rgba(255, 238, 200, 0.12)');
      g.addColorStop(1, 'rgba(255, 238, 200, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(-7, -7, 14, 14);
      ctx.restore();
    }
    ctx.restore();
  };

  return { act, ground, glow };
}
