// The test track's roadsters (testTrack.ts): four of them lapping without end, evenly spaced at one steady speed. The
// track is a long loop whose ends are off the view, so what shows is its east straight running down the field, a
// roadster coming in off the top edge every few seconds and leaving off the left one. Half way down the straight, on
// every other lap of its own, a roadster lifts on its thrusters, does its trick in the air as it flies on along the
// straight (a barrel roll, a corkscrew, or a flat spin) and sets down again, raising smoke as it lifts and lands.

import type { Activity, Env } from '../activities/activity';
import { C, rr, smooth } from '../core';
import type { Ctx, R } from '../draw';
import { blobShadow, rectShadow } from '../ground';
import { drawMesh } from '../mesh';
import type { Item } from '../sort';
import { drawJets, Puffs } from '../traffic/exhaust';
import { ROLL_Z } from '../traffic/hop';
import { MESH } from '../traffic/meshes';
import type { Vehicle } from '../traffic/vehicle';

/** the track's centre, its straights' half length (along y), the racing line's radius round the ends, and its width */
export const TRACK = { x: -63, y: 86, a: 59, b: 14, w: 7 };
/** where on the east straight (y) the roadsters lift off, and where they set down again: south of the factory, which
 * hides the straight's north half behind it */
export const FLIP = { up: 80, down: 112 };
export const LAP = 4 * TRACK.a + 2 * Math.PI * TRACK.b;
const SPEED = 16;

/** Where a car is `s` metres round the racing line, and which way it faces: down the east straight (+y), round the
 * south end, up the west straight, round the north end. */
export function along(s: number) {
  const { x, y, a, b } = TRACK;
  let u = ((s % LAP) + LAP) % LAP;
  if (u < 2 * a) return { x: x + b, y: y - a + u, hx: 0, hy: 1, east: true };
  u -= 2 * a;
  if (u < Math.PI * b) {
    const t = u / b;
    return { x: x + b * Math.cos(t), y: y + a + b * Math.sin(t), hx: -Math.sin(t), hy: Math.cos(t), east: false };
  }
  u -= Math.PI * b;
  if (u < 2 * a) return { x: x - b, y: y + a - u, hx: 0, hy: -1, east: false };
  u -= 2 * a;
  const t = Math.PI + u / b;
  return { x: x + b * Math.cos(t), y: y - a + b * Math.sin(t), hx: -Math.sin(t), hy: Math.cos(t), east: false };
}

type Trick = 'roll' | 'corkscrew' | 'spin';

interface Car {
  x: number; y: number; z: number; hx: number; hy: number; roll: number; id: number;
  hop: { down: number; back: number };
  s: number; lap: number; trick: Trick; paint: number; item: Item;
}

export function buildTrackCars(env: Env): Activity & { glow(ctx: Ctx): void } {
  const { pal, rng } = env;
  const puffs = new Puffs(pal);
  const cars: Car[] = (['roll', 'corkscrew', 'spin', 'roll'] as const).map((trick, i) => {
    const car: Car = {
      x: 0, y: 0, z: 0, hx: 0, hy: 1, roll: 0, id: 90 + i, hop: { down: 0, back: 0 },
      s: (i * LAP) / 4, lap: i, trick, paint: [0, 3, 1, 2][i],
      item: { x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0, draw: () => undefined },
    };
    car.item.draw = (r: R) => {
      const v = { ...car, pal } as unknown as Vehicle;
      const mats = [pal.paints[car.paint % pal.paints.length], pal.tintGlass, pal.tyre, pal.headlight, pal.taillight, pal.white, pal.robot, pal.robotHead];
      drawJets(r, v, 'under');
      drawMesh(r, MESH.roadster, car.x, car.y, car.z, car.hx, car.hy, mats, car.roll, ROLL_Z);
      drawJets(r, v, 'over');
    };
    return car;
  });

  const place = (car: Car, dt: number) => {
    const p = along(car.s);
    let z = 0, roll = 0, turn = 0, down = 0, back = 0;
    const k = (p.y - FLIP.up) / (FLIP.down - FLIP.up);
    if (p.east && k > 0 && k < 1 && car.lap % 2 === 0) {
      // up (0–0.2), the trick (0.2–0.8), down (0.8–1), flying on along the straight all the while
      const lift = k < 0.2 ? smooth(k / 0.2) : k > 0.8 ? 1 - smooth((k - 0.8) / 0.2) : 1;
      const m = smooth((k - 0.2) / 0.6);
      z = (car.trick === 'spin' ? 3.2 : car.trick === 'roll' ? 4.4 : 5.2) * lift;
      if (car.trick !== 'spin') roll = Math.PI * 2 * m;
      if (car.trick !== 'roll') turn = Math.PI * 2 * m;
      down = k < 0.2 || k > 0.8 ? 1 : 0.5;
      back = 0.7;
      if ((k < 0.12 || k > 0.88) && rng() < dt * 30) {
        const a = rng() * Math.PI * 2, sp = rr(rng, 0.6, 1.4);
        puffs.emit(p.x + Math.cos(a) * 0.8, p.y + Math.sin(a) * 0.8, 0.2, 0.25, rr(rng, 0.9, 1.5), rr(rng, 1.2, 2), Math.cos(a) * sp, Math.sin(a) * sp, 0.35);
      }
    }
    const h = Math.atan2(p.hy, p.hx) + turn;
    Object.assign(car, { x: p.x, y: p.y, z, roll, hx: Math.cos(h), hy: Math.sin(h) });
    car.hop.down = down;
    car.hop.back = back;
  };

  return {
    update(dt: number) {
      for (const car of cars) {
        car.s += SPEED * dt;
        if (car.s >= LAP) {
          car.s -= LAP;
          car.lap++;
        }
        place(car, dt);
      }
      puffs.update(dt);
    },
    items(out: Item[]) {
      for (const car of cars) {
        // its box: turned any way and rolled, a body reaches about 2.5 m round its centre
        const up = car.z > 0.05;
        const rx = up ? 2.7 : Math.abs(car.hx) * 2.3 + Math.abs(car.hy) * 1.0;
        const ry = up ? 2.7 : Math.abs(car.hy) * 2.3 + Math.abs(car.hx) * 1.0;
        Object.assign(car.item, { x0: car.x - rx, x1: car.x + rx, y0: car.y - ry, y1: car.y + ry, z0: car.z, z1: car.z + 1.4 + (car.roll ? 1.2 : 0) });
        out.push(car.item);
      }
      puffs.items(out);
    },
    shadows(ctx: Ctx) {
      for (const car of cars) {
        if (car.z < 0.05) rectShadow(ctx, car.x, car.y, car.hx, car.hy, 2.2, 0.95, 1.1);
        else blobShadow(ctx, car.x, car.y, Math.max(0.9, 2.2 - car.z * 0.25), 1);
      }
    },
    /** at night, the cars' headlights on the track ahead of them (not while they fly) */
    glow(ctx: Ctx) {
      for (const car of cars) {
        if (car.z > 0.3) continue;
        const px = car.x + car.hx * 6, py = car.y + car.hy * 6;
        ctx.save();
        ctx.translate((px - py) * C, (px + py) * 0.5);
        ctx.scale(1, 0.5);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 5);
        g.addColorStop(0, 'rgba(255, 238, 200, 0.35)');
        g.addColorStop(1, 'rgba(255, 238, 200, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(-5, -5, 10, 10);
        ctx.restore();
      }
    },
  };
}
