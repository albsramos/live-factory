// The launch site's coast (the `spaceport` option): sand round the site, low scrub scattered on it, and the sea past
// the third pad and the east road, where the street now stops. The sea is painted into
// the cached ground (shallows by the shore, deepening out to sea), and what moves on it is drawn every frame
// (`surface`): lines of surf rolling in towards the shore, breaking into foam, and running up the beach as a thin
// sheet of swash that leaves the sand wet behind it; and glints of light twinkling on the water.
//
// Only the strip inside the world box shows (frame.ts `WORLD`): the shore is placed so that the sea fills the
// bottom-right corner of wide views, past the third pad and north of the street.

import type { Env } from '../activities/activity';
import { C } from '../core';
import type { Ctx, R } from '../draw';
import { blobShadow } from '../ground';
import { FnItem } from '../statics';
import { CORNER } from './eastSide';

/** the site's paved ground ends here, just past the ring road's fence (launchSite.ts RING), and the sand begins */
const SITE_X1 = 146;
/** the pavement's width along the street, and along the east road, either side of the corner */
const PAVE = [3.8, 2.0];

/**
 * the shoreline, from past the south of the view up along the east road (the street stops at it) and on north past
 * the third pad, every 2 m along it
 */
const SHORE_PTS = [[157, 260], [155, 120], [155.5, 70], [156.5, 54], [158.5, 44], [160, 38.2], [156.5, 20], [154, 2], [152.5, -16], [153.5, -40], [157, -70], [162, -110]];
/** the sea's far side, well past the edge of the world */
const FAR = 300;

function densify(pts: number[][], step: number) {
  const out: number[][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 0; k < n; k++) out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

const SHORE = densify(SHORE_PTS, 2);
/** each shore point's normal, pointing out to sea (+x, more or less) */
const NORMAL = SHORE.map((_, i) => {
  const a = SHORE[Math.max(0, i - 1)], b = SHORE[Math.min(SHORE.length - 1, i + 1)];
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  const nx = -dy / d, ny = dx / d;
  return nx < 0 ? [-nx, -ny] : [nx, ny];
});

const X = (x: number, y: number) => (x - y) * C;
const Y = (x: number, y: number) => (x + y) * 0.5;

/** A line along the shore, `off(i)` metres out to sea at point i (negative: up the beach). */
function along(ctx: Ctx, off: (i: number) => number, from = 0, to = SHORE.length) {
  for (let i = from; i < to; i++) {
    const [x, y] = SHORE[i], [nx, ny] = NORMAL[i], d = off(i);
    const px = x + nx * d, py = y + ny * d;
    if (i === from) ctx.moveTo(X(px, py), Y(px, py));
    else ctx.lineTo(X(px, py), Y(px, py));
  }
}

/** a bit of hash noise, steady per index */
const noise = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** the glints on the water: where they are, out to sea, and their phase */
const GLINTS = Array.from({ length: 70 }, (_, k) => ({ i: Math.floor(noise(k) * SHORE.length), d: 3 + noise(k + 99) * 26, ph: noise(k + 7) * 6.28, len: 0.6 + noise(k + 3) * 0.9 }));

/** the scrub clumps on the sand: x, y, size */
const SCRUB: number[][] = [];
{
  let k = 0;
  const put = (x0: number, y0: number, x1: number, y1: number, n: number, keep: (x: number, y: number) => boolean) => {
    for (let j = 0, added = 0; j < n * 3 && added < n; j++, k++) {
      const x = x0 + (x1 - x0) * noise(k * 2 + 1), y = y0 + (y1 - y0) * noise(k * 2 + 2);
      if (!keep(x, y)) continue;
      SCRUB.push([x, y, 0.55 + noise(k + 500) * 0.9]);
      added++;
    }
  };
  // along the street, south of the pads, and along the back of the beach
  put(80.5, 31, 151, 37.4, 20, (x) => x < 128 || x > 142);
  // (clear of the ring road round the pads and its fence)
  put(SITE_X1 + 1, -22, 158, 37, 42, (x, y) => x < shoreAt(y) - 4.5);
}

/** where the shore is, at a given y */
function shoreAt(y: number) {
  for (let i = 0; i < SHORE_PTS.length - 1; i++) {
    const [ax, ay] = SHORE_PTS[i], [bx, by] = SHORE_PTS[i + 1];
    if ((y <= ay && y >= by) || (y >= ay && y <= by)) return ax + ((bx - ax) * (y - ay)) / (by - ay || 1);
  }
  return SHORE_PTS[SHORE_PTS.length - 1][0];
}

export interface Coast {
  /** the sand round the site, the beach and the sea, painted into the cached ground */
  ground(ctx: Ctx): void;
  /** the surf, swash and glints, every frame */
  surface(r: R): void;
}

export function buildCoast(env: Env): Coast {
  const { pal, statics: S } = env;

  // the scrub: low, rounded clumps, baked
  for (const [x, y, s] of SCRUB) {
    const draw = (r: R) => {
      const ctx = r.ctx;
      const px = X(x, y), py = Y(x, y) - 0.45 * s;
      ctx.fillStyle = pal.coast.scrub[1];
      ctx.beginPath();
      ctx.ellipse(px + 0.15, py + 0.25, 1.25 * s, 0.72 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.coast.scrub[0];
      ctx.beginPath();
      ctx.ellipse(px - 0.25, py, 0.95 * s, 0.56 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(px + 0.55 * s, py + 0.08, 0.6 * s, 0.38 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    S.push(new FnItem(x - s, y - s, 0, x + s, y + s, 0.9 * s, draw, (ctx) => blobShadow(ctx, x, y, 0.7 * s, 0.8 * s)).still());
  }

  const ground = (ctx: Ctx) => {
    const k = pal.coast;
    // sand: along the street south of the pads, and east of the site up to the beach
    ctx.fillStyle = k.sand;
    ctx.beginPath();
    for (const [x0, y0, x1, y1] of [[79.6, 30.2, 260, 38.2], [SITE_X1, -140, 260, 30.2]]) {
      ctx.moveTo(X(x0, y0), Y(x0, y0));
      ctx.lineTo(X(x1, y0), Y(x1, y0));
      ctx.lineTo(X(x1, y1), Y(x1, y1));
      ctx.lineTo(X(x0, y1), Y(x0, y1));
      ctx.closePath();
    }
    // and round the street's corner into the east road, past a pavement that narrows smoothly through the bend, from
    // the street's 3.8 m to the road's 2 m
    const { x: cx, y: cy, r } = CORNER;
    ctx.moveTo(X(cx, cy - r - PAVE[0]), Y(cx, cy - r - PAVE[0]));
    for (let k = 0; k <= 24; k++) {
      const t = k / 24, a = -Math.PI / 2 + (t * Math.PI) / 2, w = PAVE[0] + (PAVE[1] - PAVE[0]) * t * t * (3 - 2 * t);
      const px = cx + (r + w) * Math.cos(a), py = cy + (r + w) * Math.sin(a);
      ctx.lineTo(X(px, py), Y(px, py));
    }
    ctx.lineTo(X(cx + r + PAVE[1], 260), Y(cx + r + PAVE[1], 260));
    ctx.lineTo(X(260, 260), Y(260, 260));
    ctx.lineTo(X(260, cy - r - PAVE[0]), Y(260, cy - r - PAVE[0]));
    ctx.closePath();
    ctx.fill();
    // the wet sand the swash leaves, a band up the beach
    ctx.fillStyle = k.wet;
    ctx.beginPath();
    along(ctx, () => -2.6);
    for (let i = SHORE.length - 1; i >= 0; i--) {
      const [x, y] = SHORE[i];
      ctx.lineTo(X(x, y), Y(x, y));
    }
    ctx.closePath();
    ctx.fill();
    // the sea, its shallows and then the deep water, in bands out from the shore
    for (const [d, col] of [[0, k.shallow], [5, k.sea], [16, k.deep]] as const) {
      ctx.fillStyle = col;
      ctx.beginPath();
      along(ctx, () => d);
      const ly = SHORE[SHORE.length - 1][1];
      ctx.lineTo(X(FAR, ly), Y(FAR, ly));
      ctx.lineTo(X(FAR, SHORE[0][1]), Y(FAR, SHORE[0][1]));
      ctx.closePath();
      ctx.fill();
    }
  };

  const surface = (r: R) => {
    const ctx = r.ctx, t = r.t, k = pal.coast;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // the swash: a thin sheet of water running up the beach and back, its edge a line of foam
    const swash = (i: number) => -1.1 - 1.1 * Math.sin(t * 0.85 + i * 0.09) - 0.25 * Math.sin(t * 1.9 + i * 0.31);
    ctx.fillStyle = k.shallow;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    along(ctx, swash);
    for (let i = SHORE.length - 1; i >= 0; i--) {
      const [x, y] = SHORE[i], [nx, ny] = NORMAL[i];
      ctx.lineTo(X(x + nx * 1.2, y + ny * 1.2), Y(x + nx * 1.2, y + ny * 1.2));
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = k.foam;
    ctx.lineWidth = 0.22;
    ctx.beginPath();
    along(ctx, swash);
    ctx.stroke();
    // lines of surf rolling in, every few seconds, steepening and whitening as they near the shore and break
    const PERIOD = 5.2, OUT = 22;
    for (let w = 0; w < 4; w++) {
      const u = (((t / PERIOD + w / 4) % 1) + 1) % 1;
      const d = OUT * (1 - u) * (1 - u) + 0.6;
      const a = Math.min(1, u * 3) * (d < 2.2 ? Math.max(0, (d - 0.6) / 1.6) : 1);
      if (a <= 0.01) continue;
      ctx.globalAlpha = a * (0.35 + 0.55 * u);
      ctx.lineWidth = 0.14 + 0.34 * u;
      ctx.strokeStyle = k.foam;
      ctx.beginPath();
      along(ctx, (i) => d + 0.35 * Math.sin(i * 0.55 + w * 2.1 + t * 0.6) + 0.2 * Math.sin(i * 1.7 + w));
      ctx.stroke();
      // the white water a breaking wave leaves behind it
      if (d < 6) {
        ctx.globalAlpha = a * 0.35 * (1 - d / 6);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        along(ctx, (i) => d + 0.7 + 0.3 * Math.sin(i * 0.8 + t));
        ctx.stroke();
      }
    }
    // glints of light on the water, twinkling
    ctx.strokeStyle = k.glint;
    ctx.lineWidth = 0.12;
    for (const g of GLINTS) {
      const a = Math.max(0, Math.sin(t * 1.3 + g.ph));
      if (a < 0.35) continue;
      const [x, y] = SHORE[g.i], [nx, ny] = NORMAL[g.i];
      const px = X(x + nx * g.d, y + ny * g.d), py = Y(x + nx * g.d, y + ny * g.d);
      ctx.globalAlpha = (a - 0.35) * 1.4;
      ctx.beginPath();
      ctx.moveTo(px - g.len, py);
      ctx.lineTo(px + g.len, py);
      ctx.stroke();
    }
    ctx.restore();
  };

  return { ground, surface };
}
