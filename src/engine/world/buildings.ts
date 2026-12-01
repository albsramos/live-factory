// The buildings: the factory and its dock wing, the battery yard by the docks, the pavilion, the robotaxi shelter,
// the home beside the loading bay, and the construction site.

import { C } from '../core';
import { boxShadow, rectShadow } from '../ground';
import { box, onFaceX, onFaceY } from '../draw';
import { drawMesh } from '../mesh';
import { megapacks } from '../blocks';
import { solarRoof, windowGlow, windowsX, windowsY, type Band, type LitFace } from '../details';
import { BoxItem, FnItem, type Static } from '../statics';
import { MESH } from '../traffic/meshes';
import { charger } from './chargers';
import { ENTRANCE, drawEntrance, entrancePillars } from './entrance';
import { drawLettering, type Branding } from './lettering';
import type { DockInterior } from './dockInterior';
import { TERRACE_AREA, drawRoofTerrace, factoryFront } from './plaza';
import { solarRows } from './solarRows';
import { Crane } from '../activities/crane';
import { Looper } from '../activities/looper';
import type { TruckYard } from '../activities/truckYard';
import type { Activity, Env } from '../activities/activity';
import { carMats, type Palette } from '../palette';

/**
 * The factory and its dock wing: two loading docks and the charging bay (a lamp by each shows the yard's state), the
 * bay's chargers and battery bank on a kerbed island the semis can't drive over, and pallets by the wall.
 */
export function factory(env: Env, edge: string, yard: TruckYard, branding: Branding, inside: DockInterior) {
  const { pal, statics: S } = env;
  // the ground floor, either side of the recessed entrance (entrance.ts; u runs from the face's y 72 end)
  const eu0 = 72 - ENTRANCE.y1, eu1 = 72 - ENTRANCE.y0;
  const groundFloor: Band = { top: 9.2, bot: 12.7, every: 1.5, spans: [[0.5, eu0 - 0.4], [eu1 + 0.4, 35.5]] };
  const factoryBandsX: Band[] = [{ top: 1.2, bot: 3.8, every: 1.5 }, { top: 5.2, bot: 7.8, every: 1.5 }, groundFloor];
  // with the lettering on, the panel band it sits on is wider all along this face: the window ribbons above and below
  // it step back 0.4 m, so the letters have room above and below
  const letteredBandsX: Band[] = [{ top: 1.2, bot: 3.4, every: 1.5 }, { top: 5.6, bot: 7.8, every: 1.5 }, groundFloor];
  const factoryBandsY: Band[] = [
    { top: 1.2, bot: 3.8, every: 1.5, spans: [[0.5, 65.5]] },
    { top: 5.2, bot: 7.8, every: 1.5, spans: [[0.5, 65.5]] },
    { top: 9.2, bot: 12.7, every: 1.5, spans: [[0.5, 65.5]] },
  ];
  S.push(
    new BoxItem(-40, 36, 0, 26, 72, 13, pal.factory, { edge }, (r) => {
      windowsX(r, pal, 26, 36, 72, 13, branding.isOn ? letteredBandsX : factoryBandsX);
      windowsY(r, pal, -40, 26, 72, 13, factoryBandsY);
      drawRoofTerrace(r, pal);
      drawEntrance(r, pal, edge);
      // the opt-in lettering, centred like the entrance on this face (u 12 to 24 of its 36 m) and in its widened panel
      // band (3.4 to 5.6)
      if (branding.isOn) onFaceX(r, 26, 36, 72, 13, (ctx) => drawLettering(r, pal, ctx, 18, 3.9));
    }),
  );
  S.push(...entrancePillars(pal, edge), ...factoryFront(pal, edge));
  // the roof's solar panels, in rows tilted at 45° that stop short of the roof terrace
  S.push(...solarRows(pal, { x0: -40, y0: 36, x1: 26, y1: 72, z: 13, inset: 1.2, skip: TERRACE_AREA }));

  // dock wing with roll-up doors (one open garage, dockInterior.ts) and its face open to the glass extension over the
  // compute platform
  const dockDoors = [...yard.docks.map((d) => d.y), yard.bay.y];
  S.push(
    new BoxItem(-30, 0, 0, 30, 36, 10, pal.factory, { edge }, (r) => {
      onFaceX(r, 30, 0, 36, 10, (ctx) => {
        for (const y of dockDoors) {
          const u = 36 - y;
          ctx.fillStyle = pal.dockDoor;
          ctx.fillRect(u - 1.65, 6.0, 3.3, 3.98);
          ctx.strokeStyle = pal.night ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.16)';
          ctx.lineWidth = 0.05;
          ctx.beginPath();
          for (let v = 6.3; v < 9.9; v += 0.32) {
            ctx.moveTo(u - 1.6, v);
            ctx.lineTo(u + 1.6, v);
          }
          ctx.stroke();
        }
      });
      windowsX(r, pal, 30, 0, 36, 10, [{ top: 1.4, bot: 3.0, every: 1.2, spans: [[10.4, 35.6]] }]);
    }).live((r) => {
      // the factory open to its glass extension, with Optimus robots at work inside, and the open garage by the docks
      inside.draw(r);
      inside.drawGarage(r);
      // a lamp beside each dock: green while a trailer is loading (or charging, at the bay), amber while one is coming
      // or going, off when free
      onFaceX(r, 30, 0, 36, 10, (ctx) => {
        for (const y of dockDoors) {
          const d = [...yard.docks, yard.bay].find((k) => k.y === y);
          const loading = d ? d.loading : true;
          const busy = d ? d.taken : true;
          const pulse = loading && d ? 0.65 + 0.35 * Math.sin(r.t * 3 + y) : 1;
          ctx.fillStyle = loading ? pal.led : busy ? pal.ledWarm : pal.night ? '#2a2c33' : '#c3c4cc';
          ctx.globalAlpha = pulse;
          ctx.fillRect(36 - y + 2.05, 5.15, 0.34, 0.24);
          ctx.globalAlpha = 1;
        }
      });
    }),
  );
  // the dock wing's solar panels, in rows tilted at 45°
  S.push(...solarRows(pal, { x0: -30, y0: 0, x1: 30, y1: 36, z: 10, inset: 1.0 }));
  // a charger beside every spot a semi parks, each on a kerbed island just outside the semis' sweep (measured: the
  // gap beside the second dock is the tightest), and the battery bank that feeds them where the fourth dock used to
  // be. The kerbs are drawn with the ground (CHARGER_ISLANDS).
  megapacks(S, pal, edge, [[31.4, 37.2], [38.0, 43.8]], [21.0, 23.4], 7);
  for (const [spot, py] of [[yard.docks[0], 6.9], [yard.docks[1], 12.55], [yard.bay, 19.4]] as const) {
    S.push(charger(pal, 45.8, py, [46.7, spot.y + 1.3, 1.1], spot));
  }
  // pallets in the gaps between docks, by the wall
  for (const [x, y, n] of [[33.4, 13.5, 2], [36.6, 7.5, 1], [32.2, 1.0, 1]] as const) {
    S.push(
      new FnItem(x - 0.6, y - 0.6, 0, x + 0.6, y + 0.6, n * 0.95, (r) => {
        for (let i = 0; i < n; i++) drawMesh(r, MESH.crate, x, y, i * 0.95, 1, 0, [pal.crate, pal.carGlass, pal.concrete.right]);
      }, (ctx) => boxShadow(ctx, x - 0.55, y - 0.55, x + 0.55, y + 0.55, n * 0.95)).still(),
    );
  }
}
/** The battery yard by the docks, the pavilion, the robotaxi shelter and the home beside the loading bay. */
export function buildings(env: Env, edge: string, spaceport = false) {
  const { pal, statics: S } = env;
  // ------------------------------------------------------------------------------------------------- battery yard
  // north of the docks with a clear apron in front of every one of them, and clear of the yard lane
  megapacks(S, pal, edge, [[44.4, 50.2], [51.8, 57.6]], [-6.4, -9.2, -12, -14.8, -17.6, -20.4, -23.2]);
  S.push(
    new BoxItem(62.2, 0.4, 0, 64.8, 2.8, 2.1, pal.factory, { edge }, (r) => {
      onFaceY(r, 62.2, 64.8, 2.8, 2.1, (ctx, w) => {
        ctx.strokeStyle = pal.night ? 'rgba(0,0,0,0.3)' : 'rgba(90,92,104,0.25)';
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        for (let u = 0.3; u < w; u += 0.3) {
          ctx.moveTo(u, 0.2);
          ctx.lineTo(u, 1.9);
        }
        ctx.stroke();
      });
    }),
  );

  // ------------------------------------------------------------------------------------------------- pavilion
  // (not with the launch site, which has its land: it stands on the test track's infield instead, testTrack.ts)
  if (!spaceport) S.push(...pavilion(pal, edge));

  // ------------------------------------------------------------------------------------------------- robotaxi shelter
  S.push(new BoxItem(84.2, 60.0, 0, 84.45, 66.0, 2.5, pal.white, { edge }));
  S.push(new BoxItem(83.25, 60.6, 0, 83.95, 65.4, 0.46, pal.white, { edge }));
  S.push(new BoxItem(82.0, 59.8, 2.5, 84.7, 66.2, 2.72, pal.white, { edge }));

  // ------------------------------------------------------------------------------------------------- home: solar roof, batteries, carport charging
  // on the left, between the factory corner and the loading bay
  S.push(
    new BoxItem(20.4, 75.6, 0, 28.8, 84.2, 3.2, pal.white, { edge }, (r) => {
      windowsY(r, pal, 20.4, 28.8, 84.2, 3.2, [{ top: 0.3, bot: 3.05, every: 1.6, spans: [[0.4, 8.0]] }]);
      windowsX(r, pal, 28.8, 75.6, 84.2, 3.2, [{ top: 0.35, bot: 2.95, every: 1.5, spans: [[5.2, 8.2]] }, { top: 0.7, bot: 3.2, every: 1, spans: [[3.3, 4.3]], dark: true }]);
    }),
  );
  S.push(
    new BoxItem(20, 75.2, 3.2, 29.3, 84.6, 6.3, pal.white, { edge }, (r) => {
      windowsY(r, pal, 20, 29.3, 84.6, 6.3, [{ top: 0.65, bot: 2.25, every: 1.25, spans: [[0.6, 5.8]] }]);
      windowsX(r, pal, 29.3, 75.2, 84.6, 6.3, [{ top: 0.65, bot: 2.25, every: 1.25, spans: [[0.8, 3.8], [5.6, 8.6]] }]);
    }),
    // its solar panels, in rows tilted at 45°
    ...solarRows(pal, { x0: 20, y0: 75.2, x1: 29.3, y1: 84.6, z: 6.3, inset: 0.45 }),
  );
  // home batteries on the wall facing the bay
  for (const y of [81.6, 82.75]) {
    S.push(
      new BoxItem(28.8, y, 0.15, 29.18, y + 0.95, 1.95, pal.bright, { edge }).live((r) => {
        const p = 0.5 + 0.5 * Math.sin(r.t * 1.4 + y);
        const ctx = r.ctx;
        ctx.globalAlpha = 0.4 + 0.6 * p;
        ctx.fillStyle = pal.led;
        const X = (29.18 - (y + 0.48)) * C, Y = (29.18 + y + 0.48) * 0.5 - 1.55;
        ctx.fillRect(X - 0.04, Y - 0.12, 0.08, 0.24);
        ctx.globalAlpha = 1;
      }),
    );
  }
  // carport with a solar roof, the car on its charger
  S.push(new BoxItem(21, 85.4, 2.6, 28.6, 89.6, 2.85, pal.white, { edge }, (r) => solarRoof(r, pal, 21, 85.4, 28.6, 89.6, 2.85, 0.35)));
  for (const [x, y] of [[21.15, 85.55], [28.2, 85.55], [21.15, 89.2], [28.2, 89.2]]) S.push(new BoxItem(x, y, 0, x + 0.25, y + 0.25, 2.6, pal.white));
  S.push(
    new FnItem(21.35, 88.25, 0, 21.75, 88.65, 1.3, (r) => {
      box(r, 21.38, 88.28, 0, 21.72, 88.62, 1.25, pal.bright, { edge });
      const p = 0.5 + 0.5 * Math.sin(r.t * 2.2);
      const ctx = r.ctx;
      ctx.globalAlpha = 0.45 + 0.55 * p;
      ctx.fillStyle = pal.led;
      const X = (21.72 - 88.45) * C, Y = (21.72 + 88.45) * 0.5 - 0.95;
      ctx.fillRect(X - 0.04, Y - 0.1, 0.08, 0.2);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = pal.night ? '#0c0c0e' : '#3b3d44';
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      const ex = (22.5 - 88.2) * C, ey = (22.5 + 88.2) * 0.5 - 0.7;
      ctx.moveTo(X, Y + 0.15);
      ctx.quadraticCurveTo((X + ex) / 2, Y + 0.6, ex, ey);
      ctx.stroke();
    }),
  );
  {
    S.push(new FnItem(22.2, 86.5, 0, 27.0, 88.5, 1.65, (r) => drawMesh(r, MESH.suv, 24.6, 87.5, 0, -1, 0, carMats(pal, pal.paints[3])), (ctx) => rectShadow(ctx, 24.6, 87.5, -1, 0, 2.3, 0.95, 1.2)).still());
  }
}
/** The construction site: a steel frame on a slab, a stair tower, the pickup, the crane and the workers. */
export function constructionSite(env: Env, edge: string, acts: Activity[]) {
  const { pal, statics: S } = env;
  const cols = [56, 59.75, 63.5];
  const rows = [87, 91.33, 95.67, 100];
  for (const x of cols) for (const y of rows) {
    S.push(new BoxItem(x - 0.16, y - 0.16, 0, x + 0.16, y + 0.16, 3.4, pal.steel));
    S.push(new BoxItem(x - 0.16, y - 0.16, 3.6, x + 0.16, y + 0.16, 6.85, pal.steel));
  }
  S.push(new BoxItem(55.7, 86.7, 3.4, 63.8, 96.0, 3.6, pal.concrete, { edge }));
  for (const y of rows) S.push(new BoxItem(55.84, y - 0.13, 7.05, 63.66, y + 0.13, 7.25, pal.steel, undefined, undefined, false));
  for (const x of cols) S.push(new BoxItem(x - 0.13, 86.84, 6.85, x + 0.13, 100.16, 7.05, pal.steel, undefined, undefined, false));
  S.push(new BoxItem(55.84, 99.87, 3.4, 63.66, 100.13, 3.6, pal.steel));
  // stair tower
  S.push(new BoxItem(64.3, 88.0, 0, 65.4, 90.6, 3.6, pal.white, { edge }, (r) => {
    onFaceX(r, 65.4, 88.0, 90.6, 3.6, (ctx, w) => {
      ctx.strokeStyle = pal.night ? 'rgba(0,0,0,0.4)' : 'rgba(100,102,114,0.45)';
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      for (let v = 0.4; v < 3.6; v += 0.9) {
        ctx.moveTo(0.1, v + 0.9);
        ctx.lineTo(w - 0.1, v);
      }
      ctx.stroke();
    });
  }));
  // the pickup parked by the site
  {
    S.push(new FnItem(57.6, 81.9, 0, 63.4, 84.1, 2, (r) => drawMesh(r, MESH.pickup, 60.5, 83.0, 0, -1, 0, carMats(pal, pal.steel)), (ctx) => rectShadow(ctx, 60.5, 83, -1, 0, 2.8, 1.0, 1.4)).still());
  }
  acts.push(new Crane(env));
  // workers: robots and people on the slab and by the pile. On the slab they keep to the middle of the bays, well
  // clear of the columns (x 56, 59.75, 63.5 by y 87, 91.33, 95.67) and of where the crane sets its load down
  // (around 57.9, 93.5): a figure inside a column's box sorts unpredictably and flickers in and out
  acts.push(new Looper(env, 'robot', () => [{ x: 57.4, y: 89.2, z: 3.6, wait: 2 }, { x: 61.8, y: 89.2, z: 3.6, wait: 2.5 }], 57.4, 89.2, 3.6));
  acts.push(new Looper(env, 'person', () => [{ x: 61.6, y: 88.6, z: 3.6, wait: 3 }, { x: 61.6, y: 93.6, z: 3.6, wait: 2 }], 61.6, 88.6, 3.6));
  acts.push(new Looper(env, 'robot', () => [{ x: 57.4, y: 92.2, z: 3.6, wait: 4 }, { x: 58.4, y: 92.2, z: 3.6, wait: 4 }], 57.4, 92.2, 3.6));
  acts.push(new Looper(env, 'person', () => [{ x: 57.4, y: 87.9, wait: 4 }, { x: 58.9, y: 88.3, wait: 3 }], 57.4, 87.9, 0));
}

/**
 * The glass pavilion: a glazed ground floor, glowing warm at night like the factory, and over its east end an upper
 * storey of glass behind vertical fins, under a thin roof slab. By the street east of the avenue in the town as it is
 * (x 80…97, y 26…38), or moved by (dx, dy).
 */
export function pavilion(pal: Palette, edge: string, dx = 0, dy = 0): Static[] {
  const X = (x: number) => x + dx, Y = (y: number) => y + dy;
  return [
    new BoxItem(X(80), Y(26), 0, X(97), Y(38), 3.6, pal.white, { edge }, (r) => {
      windowsY(r, pal, X(80), X(97), Y(38), 3.6, [{ top: 0.4, bot: 3.45, every: 1.5, spans: [[0.4, 7.8], [9.6, 16.6]] }, { top: 0.6, bot: 3.55, every: 0.9, spans: [[7.9, 9.5]], dark: true }]);
      windowsX(r, pal, X(97), Y(26), Y(38), 3.6, [{ top: 0.4, bot: 3.45, every: 1.5, spans: [[0.4, 11.6]] }]);
    }),
    new BoxItem(X(86), Y(24.5), 3.6, X(97), Y(38), 7.4, pal.white, { edge }, (r) => {
      onFaceY(r, X(86), X(97), Y(38), 7.4, (ctx, w) => {
        const [c0, c1] = r.night ? pal.windowNight : pal.window;
        const g = ctx.createLinearGradient(0, 0.4, 0, 3.6);
        g.addColorStop(0, c0);
        g.addColorStop(1, c1);
        ctx.fillStyle = g;
        ctx.fillRect(0.4, 0.4, w - 0.8, 3.2);
        windowGlow(r, ctx, w, [{ top: 0.4, bot: 3.6, spans: [[0.4, w - 0.4]] }]);
        // vertical fins
        for (let u = 0.6; u < w - 0.4; u += 0.42) {
          ctx.fillStyle = pal.white.left;
          ctx.fillRect(u, 0.3, 0.16, 3.4);
          ctx.fillStyle = pal.white.right;
          ctx.fillRect(u + 0.16, 0.3, 0.05, 3.4);
        }
      });
    }),
    new BoxItem(X(79.4), Y(25.4), 3.6, X(86), Y(38.7), 3.95, pal.white, { edge }),
    new BoxItem(X(79.55), Y(38.3), 0, X(79.8), Y(38.55), 3.6, pal.white),
  ];
}

/** The pavilion's glazed faces towards the camera, moved by (dx, dy), for the light they spill on the ground at night. */
export const pavilionFaces = (dx = 0, dy = 0): LitFace[] => [[80 + dx, 38 + dy, 97 + dx, 38 + dy, 0, 1], [97 + dx, 26 + dy, 97 + dx, 38 + dy, 1, 0]];

