// A roadster test track in the lawn west of the factory and its car park, where the factory tries out its roadsters: a long loop, its kerbs in white and dark grey, whose two ends lie
// off the view, so what shows is its east straight running the length of the field (its north half behind the
// factory), and a stretch of the west one by the left edge. South of the factory, on the east straight, is the flip
// zone: chevrons up to a take-off line where the roadsters (trackCars.ts) lift off, and a set-down box further on. On
// the infield stands a test garage, or with the launch site (the `spaceport` option), which has the pavilion's land by
// the street east of the avenue, the glass pavilion (buildings.ts) moved here, glowing warm at night like the factory.
// Floodlights line the straights and glow at night, with the cars' headlights.

import type { Activity, Env } from '../activities/activity';
import { C } from '../core';
import { box, CLAY_EDGE, type Ctx, onFaceX, type R } from '../draw';
import { windowSpill } from '../details';
import { groundPoly, groundRect } from '../ground';
import { BoxItem, FnItem, type Static } from '../statics';
import { pavilion, pavilionFaces } from './buildings';
import { buildTrackCars, FLIP, TRACK } from './trackCars';

export { TRACK } from './trackCars';

/** the pavilion on the infield: how far it is moved from where it stands without the launch site (x 80…97, y 26…38),
 * and its footprint here, its upper storey and roof slab included */
const PAV = { dx: -151.5, dy: 38, x0: -72.1, y0: 62.5, x1: -54.5, y1: 76.7 };
/** the test garage on the infield, without the launch site */
const GARAGE = { x0: -68, y0: 66, x1: -60, y1: 78 };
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

/** Whether a tree at (px, py) would stand on the track, its verges and lights, or the garage, or with the launch site
 * the pavilion or in front of its glass (it is cleared: a tall tree up to 9 m before it hides it). Trees on the rest of
 * the infield stay. */
export function onTrack(px: number, py: number, spaceport: boolean) {
  const { x, y, a, b, w } = TRACK;
  const d = Math.hypot(px - x, Math.max(0, Math.abs(py - y) - a));
  if (Math.abs(d - b) < w / 2 + 4.6) return true;
  return spaceport ? inRect(px, py, PAV.x0, PAV.y0, PAV.x1, PAV.y1 + 9, 3) : inRect(px, py, GARAGE.x0, GARAGE.y0, GARAGE.x1, GARAGE.y1, 2.5);
}

export function buildTestTrack(env: Env, statics: Static[], edge: string, spaceport: boolean) {
  const { pal } = env;
  const { x, b, w } = TRACK;
  const east = x + b, half = w / 2;

  if (spaceport) statics.push(...pavilion(pal, edge, PAV.dx, PAV.dy));
  else {
    // the test garage: a long low building, its doors open onto the infield's east side
    const G = GARAGE;
    statics.push(new BoxItem(G.x0, G.y0, 0, G.x1, G.y1, 3.4, pal.white, { edge: CLAY_EDGE }, (r) => {
      onFaceX(r, G.x1, G.y0, G.y1, 3.4, (ctx, wd) => {
        ctx.fillStyle = r.night ? pal.windowNight[1] : pal.dark.right;
        for (let u = 0.6; u + 2.4 < wd; u += 3) ctx.fillRect(u, 1.0, 2.4, 2.4);
        ctx.fillStyle = pal.dark.left;
        ctx.fillRect(0, 0, wd, 0.3);
      });
    }));
  }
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
    // kerbs in white and a mid grey that reads against the asphalt in either theme
    const kerb = pal.night ? '#5f626c' : '#8b8e98';
    for (const [rad, col, width, dash] of [[b + half, kerb, 0.5, []], [b + half, '#ffffff', 0.5, [1.2, 1.2]], [b - half, kerb, 0.4, []], [b - half, '#ffffff', 0.4, [1.2, 1.2]], [b, pal.roadLine, 0.15, [2, 2]]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.setLineDash([...dash]);
      ctx.beginPath();
      groundPoly(ctx, stadium(rad));
      ctx.closePath();
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // the flip zone: chevrons up to the take-off line, and the set-down box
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
    // the pavilion's glass lights the grass round it at night
    if (spaceport && pal.night) windowSpill(ctx, pavilionFaces(PAV.dx, PAV.dy));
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
