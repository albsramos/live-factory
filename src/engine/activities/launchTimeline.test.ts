import { describe, expect, it } from 'vitest';
import { STANCE } from '../rocket/legsFins';
import { cycle, DROP_Z, flightZ, PAD_AT, padState, PADS, PERIOD, TOUCHDOWN, ZONE_AT, zoneState, ZONES } from './launchTimeline';

const STEP = 0.05;
const times = (from: number, to: number) => Array.from({ length: Math.round((to - from) / STEP) }, (_, i) => from + i * STEP);
/** screen Y of a point (frame.ts): above −5 is outside the top of the world box */
const screenY = (x: number, y: number, z: number) => (x + y) * 0.5 - z;

describe('the launch site clock', () => {
  it('launches every 20 seconds and lands a booster every 20 seconds, between the launches', () => {
    const launches: number[] = [], landings: number[] = [];
    const wasFlying = [false, false], wasDown = [false, false];
    for (const t of times(0, 120)) {
      PAD_AT.forEach((at, i) => {
        const flying = padState(cycle(t, at)).flight >= 0;
        if (flying && !wasFlying[i]) launches.push(Math.round(t));
        wasFlying[i] = flying;
      });
      ZONE_AT.forEach((at, i) => {
        const s = zoneState(cycle(t, at));
        const down = s.booster && s.z >= 0 && s.thrust === 0 && cycle(t, at) >= TOUCHDOWN;
        // (a booster already standing at the start isn't a landing)
        if (down && !wasDown[i] && t > 0) landings.push(Math.round(t));
        wasDown[i] = down;
      });
    }
    const gaps = (a: number[]) => a.slice(1).map((v, i) => v - a[i]);
    expect(gaps(launches).every((g) => g === 20)).toBe(true);
    expect(gaps(landings).every((g) => g === 20)).toBe(true);
    // a landing falls between each pair of launches
    expect(landings.every((l) => launches.some((a) => l - a > 5 && l - a < 15))).toBe(true);
  });

  it('only loads and unloads rockets behind a closed door', () => {
    for (const u of times(0, PERIOD)) {
      const p = padState(u), q = padState(u + STEP);
      // a rocket arrives on the strongback only while the transporter is parked inside a shut hangar
      if (!p.carry && q.carry && q.flight < 0) expect(p.back === 1 && p.open === 0).toBe(true);
      const z = zoneState(u), w = zoneState(u + STEP);
      if (z.booster && !w.booster) expect(w.back === 1 && w.open === 0).toBe(true);
      // and the transporter never stands half out of a shut door
      if (p.open === 0) expect(p.back).toBe(1);
      if (z.open === 0) expect(z.back).toBe(1);
    }
  });

  it('only lets a rocket appear or vanish above the top of the world', () => {
    // a booster drops into view from above the world box, flame off
    for (const z of ZONES) expect(screenY(z.x, z.y, DROP_Z)).toBeLessThan(-5);
    expect(zoneState(0).thrust).toBe(0);
    // and a launch is gone by the time its flight ends
    for (const p of PADS) expect(screenY(p.x, p.y, flightZ(9))).toBeLessThan(-45);
  });

  it('sets a booster down on its legs, gently', () => {
    const s = zoneState(TOUCHDOWN + 0.01);
    expect(s.z).toBeCloseTo(STANCE, 5);
    expect(s.legs).toBe(1);
    const before = zoneState(TOUCHDOWN - 0.05).z;
    expect(before - STANCE).toBeLessThan(0.05);
  });

  it('never has the strongback upright without the transporter at the pad or zone', () => {
    for (const u of times(0, PERIOD)) {
      const p = padState(u), z = zoneState(u);
      if (p.arm < Math.PI / 2 - 0.01) expect(p.back).toBe(0);
      if (z.arm < Math.PI / 2 - 0.01) expect(z.back).toBe(0);
    }
  });
});
