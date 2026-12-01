import { describe, expect, it } from 'vitest';
import { STANCE } from '../rocket/legsFins';
import { cycle, DROP_Z, ease, flightZ, MATED, PAD_AT, padState, PADS, PERIOD, TOUCHDOWN } from './launchTimeline';

const STEP = 0.02;
const times = (from: number, to: number) => Array.from({ length: Math.round((to - from) / STEP) }, (_, i) => from + i * STEP);
/** screen Y of a point (frame.ts): above −5 is outside the top of the world box */
const screenY = (x: number, y: number, z: number) => (x + y) * 0.5 - z;

describe('the launch site clock', () => {
  it('launches every 20 seconds and lands a booster about 24 seconds after each pad\'s own launch', () => {
    const launches: number[] = [], landings: number[] = [];
    const wasFlying = PAD_AT.map(() => false), wasDown = PAD_AT.map(() => false);
    for (const t of times(0, 180)) {
      PAD_AT.forEach((at, i) => {
        const s = padState(cycle(t, at));
        const flying = s.flight >= 0;
        if (flying && !wasFlying[i]) launches.push(Math.round(t));
        wasFlying[i] = flying;
        const down = s.rocket === 'booster' && s.z >= 0 && cycle(t, at) >= TOUCHDOWN;
        if (down && !wasDown[i] && t > 0) landings.push(Math.round(t));
        wasDown[i] = down;
      });
    }
    const gaps = (a: number[]) => a.slice(1).map((v, i) => v - a[i]);
    expect(gaps(launches).every((g) => g === 20)).toBe(true);
    expect(gaps(landings).every((g) => g === 20)).toBe(true);
    // each pad's booster comes back well after its rocket has gone (in the scene, 18 s on, landing at TOUCHDOWN)
    expect(TOUCHDOWN).toBeGreaterThan(20);
    // (the landings in the first seconds are boosters of rockets launched before the clock started)
    expect(landings.filter((l) => l > TOUCHDOWN).every((l) => launches.some((a) => Math.abs(l - a - TOUCHDOWN) < 1))).toBe(true);
  });

  it('moves smoothly: every motion is continuous, and starts and stops gently', () => {
    const keys = ['back', 'arm', 'legs', 'fins'] as const;
    for (const u of times(0, PERIOD)) {
      const a = padState(u), b = padState((u + STEP) % PERIOD);
      // (a booster dropping into view comes with its fins already out)
      if (a.rocket !== b.rocket) continue;
      // no part jumps between two frames (the wrap at the end of the cycle included)
      for (const k of keys) expect(Math.abs(a[k] - b[k])).toBeLessThan(0.08);
    }
    // eased: the slope at either end of a move is (all but) zero
    expect(ease(0.001, 0, 1)).toBeLessThan(1e-7);
    expect(1 - ease(0.999, 0, 1)).toBeLessThan(1e-7);
  });

  it('only swaps a booster for a whole rocket inside the factory, behind its shut door', () => {
    expect(padState(MATED).rocket).toBe('stack');
    expect(padState(MATED).back).toBe(1);
    expect(padState(MATED).door).toBe(0);
  });

  it('opens the factory door whenever the transporter is in the tunnel, and shuts it once it is out', () => {
    for (const u of times(0, PERIOD)) {
      const s = padState(u);
      if (s.back > 0 && s.back < 1) expect(s.door).toBe(1);
      if (s.door === 0) expect(s.back === 0 || s.back === 1).toBe(true);
    }
  });

  it('only lets a rocket appear or vanish above the top of the world', () => {
    for (const p of PADS) {
      expect(screenY(p.x, p.y, DROP_Z)).toBeLessThan(-5);
      expect(screenY(p.x, p.y, flightZ(9))).toBeLessThan(-45);
    }
    // and the booster drops in with its engine off
    expect(padState(18.05).thrust).toBe(0);
    // and only once the rocket that left the same pad is long gone
    expect(padState(9).flight).toBe(-1);
    expect(padState(17.9).rocket).toBe('none');
  });

  it('sets a booster down on its legs, gently, where the rocket it replaces stood', () => {
    const s = padState(TOUCHDOWN + 0.01);
    expect(s.z).toBeCloseTo(STANCE, 5);
    expect(s.legs).toBe(1);
    expect(padState(TOUCHDOWN - 0.05).z - STANCE).toBeLessThan(0.05);
  });

  it('raises the rocket smoothly all the way: it only stands by itself once the arm has it upright', () => {
    for (const u of times(54, 59.2)) {
      const s = padState(u);
      if (s.standing) expect(s.arm).toBeLessThan(1e-6);
    }
    expect(padState(58.5).standing).toBe(true);
  });

  it('keeps the transporter at the pad whenever the strongback is up', () => {
    for (const u of times(0, PERIOD)) {
      const s = padState(u);
      if (s.arm < Math.PI / 2 - 0.01) expect(s.back).toBe(0);
    }
  });
});
