// With the launch site (the `spaceport` option), a vehicle test track in the lawn west of the factory wing: a
// stadium-shaped loop with red-and-white kerbs, a paddock building on its infield and lights round it, where a few
// cars lap without end. The cars are scripted, not traffic (nothing else comes near the track): they keep their
// spacing round the loop, slowing a little through the turns. Their headlights light the track at night.

import type { Activity } from '../activities/activity';
import { C } from '../core';
import { box, CLAY_EDGE, type Ctx, type R } from '../draw';
import { groundPoly, rectShadow } from '../ground';
import { drawMesh } from '../mesh';
import { carMats, type Palette } from '../palette';
import type { Item } from '../sort';
import { FnItem, type Static } from '../statics';
import { MESH } from '../traffic/meshes';

/** the track's centre, its straights' half length (along y), the loop's radius at the racing line, and its width */
export const TRACK = { x: -61, y: 92, a: 20, b: 9.5, w: 6.4 };
const LIGHT_R = TRACK.b + 5.2;

/** A stadium outline round the track's centre at radius `r`, as x, y pairs. */
function stadium(r: number, steps = 14) {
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

/** Whether a point lies on the track's ground (the track, its verges and the lights' ring): trees there are cleared. */
export function onTrack(px: number, py: number) {
  const { x, y, a } = TRACK;
  const dy = Math.max(0, Math.abs(py - y) - a);
  return Math.hypot(px - x, dy) < LIGHT_R + 2.5;
}

/** Where a car is `s` metres round the loop's racing line, and which way it faces (anticlockwise on the ground). */
function along(s: number, r: number) {
  const { x, y, a } = TRACK;
  const L = 4 * a + 2 * Math.PI * r;
  let u = ((s % L) + L) % L;
  // up the east straight (−y), round the north end, down the west straight (+y), round the south end
  if (u < 2 * a) return { x: x + r, y: y + a - u, hx: 0, hy: -1, turn: false };
  u -= 2 * a;
  if (u < Math.PI * r) {
    const t = u / r;
    return { x: x + r * Math.cos(t), y: y - a - r * Math.sin(t), hx: -Math.sin(t), hy: -Math.cos(t), turn: true };
  }
  u -= Math.PI * r;
  if (u < 2 * a) return { x: x - r, y: y - a + u, hx: 0, hy: 1, turn: false };
  u -= 2 * a;
  const t = u / r;
  return { x: x - r * Math.cos(t), y: y + a + r * Math.sin(t), hx: Math.sin(t), hy: Math.cos(t), turn: true };
}

class TrackCar implements Item {
  x0 = 0; y0 = 0; z0 = 0; x1 = 0; y1 = 0; z1 = 1.7;
  x = 0; y = 0; hx = 0; hy = 1;
  constructor(readonly pal: Palette, readonly paint: number, public s: number) {}
  place(r: number) {
    const p = along(this.s, r);
    this.x = p.x;
    this.y = p.y;
    this.hx = p.hx;
    this.hy = p.hy;
    this.x0 = p.x - 2.4;
    this.x1 = p.x + 2.4;
    this.y0 = p.y - 2.4;
    this.y1 = p.y + 2.4;
    return p.turn;
  }
  draw(r: R) {
    drawMesh(r, MESH.suv, this.x, this.y, 0, this.hx, this.hy, carMats(this.pal, this.pal.paints[this.paint % this.pal.paints.length]));
  }
}

export function buildTestTrack(pal: Palette, statics: Static[]) {
  const { x, y, a, b, w } = TRACK;
  // the paddock on the infield: a long low building with a dark band of glass
  statics.push(
    new FnItem(x - 2, y - 9, 0, x + 2, y + 9, 3.3, (r) => {
      box(r, x - 2, y - 9, 0, x + 2, y + 9, 3, pal.white, { edge: CLAY_EDGE });
      box(r, x - 2, y - 9, 3, x + 2, y + 9, 3.3, pal.dark);
    }, (ctx) => rectShadow(ctx, x, y, 0, 1, 9, 2, 3)).still(),
  );
  // lights on posts round the outside of the track, glowing at night
  const lights: number[][] = [];
  const ring = stadium(LIGHT_R, 3);
  for (let i = 0; i < ring.length; i += 2) lights.push([ring[i], ring[i + 1]]);
  for (const [lx, ly] of lights) {
    const it = new FnItem(lx - 0.15, ly - 0.15, 0, lx + 0.15, ly + 0.15, 6.4, (r) => {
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

  // four cars, evenly spaced, at a steady pace that eases through the turns
  const L = 4 * a + 2 * Math.PI * b;
  const cars = [0, 1, 2, 3].map((i) => new TrackCar(pal, [0, 3, 1, 2][i], (i * L) / 4));
  let speed = 14;
  const act: Activity = {
    update(dt) {
      let turning = false;
      for (const c of cars) turning = c.place(b) || turning;
      // all at one speed, so they keep their spacing: a little slower while the leader is in a turn
      speed += ((turning ? 11 : 15) - speed) * Math.min(1, dt * 1.5);
      for (const c of cars) c.s += speed * dt;
    },
    items(out: Item[]) {
      for (const c of cars) out.push(c);
    },
    shadows(ctx: Ctx) {
      for (const c of cars) rectShadow(ctx, c.x, c.y, c.hx, c.hy, 2.35, 0.98, 1.2);
    },
  };

  const ground = (ctx: Ctx) => {
    // the track, its kerbs, the centre line, and the infield
    ctx.fillStyle = pal.road;
    ctx.beginPath();
    groundPoly(ctx, stadium(b + w / 2));
    ctx.fill();
    ctx.fillStyle = pal.lawn;
    ctx.beginPath();
    groundPoly(ctx, stadium(b - w / 2));
    ctx.fill();
    ctx.lineJoin = 'round';
    // red and white kerbs along the outside edge, and a dashed centre line
    for (const [rad, col, width, dash] of [[b + w / 2, '#e05a4f', 0.5, []], [b + w / 2, '#ffffff', 0.5, [1.2, 1.2]], [b, pal.roadLine, 0.15, [2, 2]]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.setLineDash([...dash]);
      ctx.beginPath();
      groundPoly(ctx, stadium(rad));
      ctx.closePath();
      ctx.stroke();
    }
    ctx.setLineDash([]);
  };

  /** at night, the cars' headlights on the track ahead of them, and pools under the track lights */
  const glow = (ctx: Ctx) => {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pool = (px: number, py: number, rad: number, alpha: number) => {
      const X = (px - py) * C, Y = (px + py) * 0.5;
      ctx.save();
      ctx.translate(X, Y);
      ctx.scale(1, 0.5);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
      g.addColorStop(0, `rgba(255, 238, 200, ${alpha})`);
      g.addColorStop(1, 'rgba(255, 238, 200, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
      ctx.restore();
    };
    for (const c of cars) pool(c.x + c.hx * 6, c.y + c.hy * 6, 5, 0.35);
    for (const [lx, ly] of lights) pool(lx, ly, 6, 0.12);
    ctx.restore();
  };

  return { act, ground, glow };
}
