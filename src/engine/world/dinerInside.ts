// The people inside the diner's glass ground floor (dinerDrum.ts): some sitting at tables along the window, and a few
// walking round the room between them, stopping now and then. They are inside the ground floor's box, so as items of
// their own they couldn't be sorted: like the dock's storeroom (dockInterior.ts), they are drawn from the ground
// floor's live overlay, clipped to the glass, over the room and under the near pane.
//
// Only a ring along the window shows under the canopy (deeper in, the canopy hides them), so that is where they are.

import type { Activity } from '../activities/activity';
import { C, makeRng } from '../core';
import type { R } from '../draw';
import type { Palette } from '../palette';
import { Walker, type Step } from '../people/walker';
import { DRUM, glassShape, pane } from './dinerDrum';

/** the radii of the tables, of the people sitting at them, and of the walkers' ring by the window */
const TABLE = 4.1, SEAT = 4.9, WALK = 5.55;
/** the tables' angles round the front of the room, as seen on screen: 0 at its right edge, π/2 nearest, π at its left */
const TABLES = [0.5, 1.15, 1.95, 2.6];

/** The point `rad` from the axis at screen angle `t` (the world angle is a quarter turn less: the camera looks from +x +y). */
const at = (rad: number, t: number) => ({ x: DRUM.x + rad * Math.cos(t - Math.PI / 4), y: DRUM.y + rad * Math.sin(t - Math.PI / 4) });

/** A walk along the window's ring from angle a to b, in short straight steps, with a pause at the end. */
function arc(a: number, b: number, wait: number): Step[] {
  const n = Math.max(1, Math.ceil(Math.abs(b - a) / 0.3));
  return Array.from({ length: n }, (_, i) => ({ ...at(WALK, a + ((b - a) * (i + 1)) / n), wait: i === n - 1 ? wait : 0 }));
}

/** A small round table: a slim pedestal and a disc of a top, in the building's steel. */
function table(r: R, pal: Palette, x: number, y: number) {
  const ctx = r.ctx, X = (x - y) * C, Y = (x + y) * 0.5;
  ctx.fillStyle = pal.diner.steel[1];
  ctx.fillRect(X - 0.06, Y - 0.72, 0.12, 0.72);
  ctx.fillStyle = pal.diner.steel[0];
  ctx.beginPath();
  ctx.ellipse(X, Y - 0.74, 0.55, 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
}

export class DinerInside implements Activity {
  private readonly seated: Walker[] = [];
  private readonly walking: { w: Walker; ends: [number, number]; out: boolean }[] = [];
  private readonly rng: () => number;

  constructor(private readonly pal: Palette, seed: number) {
    // on a random stream of its own, so the rest of the scene stays as it was
    this.rng = makeRng(seed);
    for (const t of TABLES) {
      for (const dt of [-0.17, 0.17]) {
        if (this.rng() < 0.25) continue;
        const p = at(SEAT, t + dt), q = at(TABLE, t);
        const w = new Walker('person', pal, this.rng, p.x, p.y);
        w.stance = 'sit';
        w.face(q.x - p.x, q.y - p.y);
        this.seated.push(w);
      }
    }
    // three walking the ring, each over a stretch of its own, there and back
    for (const ends of [[0.3, 1.45], [1.05, 2.2], [1.75, 2.85]] as [number, number][]) {
      const k = this.rng();
      const p = at(WALK, ends[0] + (ends[1] - ends[0]) * k);
      const w = new Walker('person', pal, this.rng, p.x, p.y);
      w.go(arc(ends[0] + (ends[1] - ends[0]) * k, ends[1], 1 + this.rng() * 2));
      this.walking.push({ w, ends, out: true });
    }
  }

  update(dt: number) {
    for (const m of this.walking) {
      if (!m.w.steps.length && m.w.waitT <= 0) {
        // turn back along its stretch
        m.out = !m.out;
        const [a, b] = m.out ? m.ends : [m.ends[1], m.ends[0]];
        m.w.go(arc(a, b, 1 + this.rng() * 3));
      }
      m.w.update(dt);
    }
  }

  /** The tables and the people, back to front, clipped to the glass, then the near pane over them: call it from the
   * ground floor's live overlay. */
  draw(r: R) {
    const ctx = r.ctx;
    ctx.save();
    glassShape(ctx);
    ctx.clip();
    const all: { d: number; draw: () => void }[] = TABLES.map((t) => {
      const q = at(TABLE, t);
      return { d: q.x + q.y, draw: () => table(r, this.pal, q.x, q.y) };
    });
    for (const w of this.seated) all.push({ d: w.x + w.y, draw: () => w.draw(r) });
    for (const { w } of this.walking) all.push({ d: w.x + w.y, draw: () => w.draw(r) });
    all.sort((a, b) => a.d - b.d);
    for (const it of all) it.draw();
    ctx.restore();
    pane(r, this.pal);
  }
}
