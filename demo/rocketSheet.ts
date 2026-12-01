// Debug view (?gallery=rocket, add &theme=dark for night): the Falcon 9 model sheet. Orthographic side, 45°, top
// and bottom views of the full stack and of a landed booster, the legs and fins deploying, and the engine's own
// isometric drawing at several headings, standing and lying on its strongback.
import type { R } from '../src/engine/draw';
import { lightT } from '../src/engine/core';
import type { MatSlot, Mesh } from '../src/engine/mesh';
import { darkPalette, lightPalette, type Palette } from '../src/engine/palette';
import { FALCON, STACK_H } from '../src/engine/rocket/falconMesh';
import { DIRS, finMesh, legMesh, SPAN, STANCE } from '../src/engine/rocket/legsFins';
import { drawFalcon, type FalconPose } from '../src/engine/rocket/rocketItem';

type View = 'side' | 'diag' | 'top' | 'bottom';

function matsFor(pal: Palette, sooty: boolean): MatSlot[] {
  const k = pal.rocket;
  return [k.body, k.carbon, k.bell, ...(sooty ? k.soot : [k.body, k.body, k.body])];
}

/** Every face of the posed meshes, projected for an orthographic view and painted back to front. */
function ortho(ctx: CanvasRenderingContext2D, meshes: Mesh[], mats: MatSlot[], view: View, ox: number, oy: number, k: number, lift = 0) {
  const a = view === 'diag' ? Math.PI / 4 : 0;
  // camera direction (towards the viewer) and the screen's right and down vectors, in the rocket's frame
  const cam = view === 'top' ? [0, 0, 1] : view === 'bottom' ? [0, 0, -1] : [Math.cos(a), Math.sin(a), 0];
  const right = view === 'top' || view === 'bottom' ? [0, 1, 0] : [-Math.sin(a), Math.cos(a), 0];
  const down = view === 'top' ? [1, 0, 0] : view === 'bottom' ? [-1, 0, 0] : [0, 0, -1];
  const faces: { d: number; pts: number[]; fill: string }[] = [];
  for (const m of meshes) {
    for (const f of m.faces) {
      if (f.nl * cam[0] + f.nw * cam[1] + f.nz * cam[2] <= 1e-9) continue;
      const pts: number[] = [];
      let d = 0;
      for (const i of f.idx) {
        const p = [m.v[i * 3], m.v[i * 3 + 1], m.v[i * 3 + 2] + lift];
        pts.push(ox + k * (p[0] * right[0] + p[1] * right[1] + p[2] * right[2]), oy + k * (p[0] * down[0] + p[1] * down[1] + p[2] * down[2]));
        d += p[0] * cam[0] + p[1] * cam[1] + p[2] * cam[2];
      }
      const s = mats[f.mat];
      const t = lightT(f.nl, f.nw, f.nz);
      faces.push({ d: d / f.idx.length, pts, fill: typeof s === 'string' ? s : 'at' in s ? s.at(t) : s.mat.at(t) });
    }
  }
  faces.sort((p, q) => p.d - q.d);
  ctx.lineWidth = 0.6;
  for (const f of faces) {
    ctx.beginPath();
    ctx.moveTo(f.pts[0], f.pts[1]);
    for (let i = 2; i < f.pts.length; i += 2) ctx.lineTo(f.pts[i], f.pts[i + 1]);
    ctx.closePath();
    ctx.fillStyle = f.fill;
    ctx.fill();
    ctx.strokeStyle = f.fill;
    ctx.stroke();
  }
}

function parts(variant: 'stack' | 'booster', legs: number, fins: number): Mesh[] {
  const out: Mesh[] = [FALCON[variant]];
  for (let k = 0; k < DIRS.length; k++) out.push(legMesh(k, legs), finMesh(k, fins));
  return out;
}

function label(ctx: CanvasRenderingContext2D, pal: Palette, text: string, x: number, y: number) {
  ctx.fillStyle = pal.night ? '#9a9da8' : '#6a6c76';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

/** The ground, a person (1.75 m) for scale and a dashed line at the factory's roof (15 m). */
function scaleMarks(ctx: CanvasRenderingContext2D, pal: Palette, x0: number, x1: number, gy: number, k: number) {
  ctx.strokeStyle = pal.night ? '#3a3c44' : '#c9cad1';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0, gy);
  ctx.lineTo(x1, gy);
  ctx.stroke();
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x0, gy - 15 * k);
  ctx.lineTo(x1, gy - 15 * k);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = pal.night ? '#6a6c76' : '#a0a1aa';
  ctx.fillRect(x1 - 0.5 * k - 6, gy - 1.75 * k, 0.5 * k, 1.75 * k);
}

function page(root: HTMLElement, W: number, H: number, pal: Palette) {
  const dpr = 2;
  const c = document.createElement('canvas');
  c.width = W * dpr;
  c.height = H * dpr;
  c.style.width = W + 'px';
  c.style.height = H + 'px';
  c.style.display = 'block';
  root.appendChild(c);
  const ctx = c.getContext('2d')!;
  ctx.scale(dpr, dpr);
  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, 0, W, H);
  return ctx;
}

export function rocketSheet(root: HTMLElement, dark: boolean) {
  const pal = dark ? darkPalette() : lightPalette();
  document.body.style.margin = '0';
  document.body.style.background = pal.ground;

  // ------------------------------------------------------------------ orthographic views
  const ctx = page(root, 1600, 980, pal);
  const k = 22, gy = 900;
  const stackM = matsFor(pal, false), boosterM = matsFor(pal, true);
  const cols: [string, Mesh[], MatSlot[], View, number, number][] = [
    ['stack · side', parts('stack', 0, 0), stackM, 'side', 120, 0],
    ['stack · 45°', parts('stack', 0, 0), stackM, 'diag', 300, 0],
    ['landed booster · side', parts('booster', 1, 1), boosterM, 'side', 560, STANCE],
    ['landed booster · 45°', parts('booster', 1, 1), boosterM, 'diag', 870, STANCE],
  ];
  scaleMarks(ctx, pal, 30, 1040, gy, k);
  for (const [name, meshes, mats, view, x, lift] of cols) {
    ortho(ctx, meshes, mats, view, x, gy, k, lift);
    label(ctx, pal, name, x, gy + 40);
  }
  // top and bottom of the landed booster, and the stack from above
  const kk = 34;
  ortho(ctx, parts('booster', 1, 1), boosterM, 'top', 1300, 230, kk);
  label(ctx, pal, `booster · top (legs ${(SPAN * 2).toFixed(1)} m across)`, 1300, 230 + SPAN * kk + 36);
  ortho(ctx, parts('booster', 1, 1), boosterM, 'bottom', 1300, 650, kk);
  label(ctx, pal, 'booster · bottom (nine engines)', 1300, 650 + SPAN * kk + 36);
  label(ctx, pal, `half scale: stack ${STACK_H} m, booster stands ${STANCE.toFixed(2)} m up on its legs; dashed line = factory roof (15 m)`, 520, 30);

  // ------------------------------------------------------------------ deploy strip and the engine's isometric drawing
  const iso = page(root, 1600, 900, pal);
  for (let i = 0; i <= 4; i++) {
    const f = i / 4, x = 110 + i * 150;
    ortho(iso, parts('booster', f, Math.min(1, f * 1.6)), boosterM, 'side', x, 340, 13, STANCE * f);
    label(iso, pal, `legs ${Math.round(f * 100)} %`, x, 370);
  }
  const s = 13;
  const r: R = { ctx: iso, t: 0, hair: 0.7 / s, scale: s, night: pal.night };
  const at = (X: number, Y: number) => iso.setTransform(s * 2, 0, 0, s * 2, X * 2, Y * 2);
  const pose = (variant: FalconPose['variant'], a: number, legs: number, tip = 0): FalconPose => ({
    x: 0, y: 0, z: variant === 'booster' ? STANCE * legs : 0, hx: Math.cos(a), hy: Math.sin(a), tip, legs, fins: legs, variant, sooty: variant === 'booster',
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    at(840 + i * 80, 820);
    drawFalcon(r, pal, pose('stack', a, 0));
    at(1130 + i * 115, 820);
    drawFalcon(r, pal, pose('booster', a, 1));
  }
  // lying flat, as on the strongback in and out of the hangar
  at(90, 640);
  drawFalcon(r, pal, pose('stack', 0, 0, Math.PI / 2));
  at(90, 850);
  drawFalcon(r, pal, pose('booster', 0, 0, Math.PI / 2));
  iso.setTransform(2, 0, 0, 2, 0, 0);
  label(iso, pal, 'the engine\u2019s isometric drawing: stack and landed booster at four headings', 1150, 885);
  label(iso, pal, 'lying on the strongback: stack, and booster with legs folded', 330, 885);
}
