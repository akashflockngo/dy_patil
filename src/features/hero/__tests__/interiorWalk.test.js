import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HALL, ROOMS, VIEW, roomInView, roomTimes, walkAt, walkCamera } from '../interiorWalk.js';

const steps = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

describe('the walk through the building', () => {
  it('shows real photographs that ship with the site', () => {
    for (const { src } of [...ROOMS, VIEW]) expect(existsSync(resolve('public', src.slice(1))), src).toBe(true);
  });

  it('names each room in order while the camera lingers at it', () => {
    ROOMS.forEach((_, i) => {
      const { arrive, leave } = roomTimes(i);
      expect(roomInView((arrive + leave) / 2)).toEqual({ index: i, strength: 1 });
    });
    expect(roomInView(1).strength).toBe(0);
  });

  it('moves the camera smoothly, without jumps', () => {
    let last = walkCamera(0);
    for (const w of steps(2000).slice(1)) {
      const k = walkCamera(w);
      const moved = Math.hypot(...k.p.map((v, i) => v - last.p[i]));
      // fastest on the opening stretch to the first room: about 8 cm per step of 1/2000 of the walk
      expect(moved, `at ${w}`).toBeLessThan(0.1);
      last = k;
    }
  });

  it('keeps the camera inside the corridor', () => {
    for (const w of steps(500)) {
      const { p } = walkCamera(w);
      expect(Math.abs(p[0])).toBeLessThan(HALL.halfWidth - 0.6);
      expect(p[2]).toBeLessThan(HALL.start);
      expect(p[2]).toBeGreaterThan(HALL.end);
    }
  });

  it('follows the hero phase and holds at the end under the closing title', () => {
    expect(walkAt(0)).toBe(0);
    expect(walkAt(0.5)).toBeGreaterThan(0.5);
    expect(walkAt(0.84)).toBe(1);
    expect(walkAt(1)).toBe(1);
  });
});

describe('the dissolve from the gate', () => {
  it('has cleared before the camera starts to move, so the still it shows matches the live frame', async () => {
    const { ENTER_AT, GATE_SCREENS, HERO_HEIGHT_VH, WALK_FROM_GATE, veilAt } = await import('../heroTimeline.js');
    // the walk phase at the gate position where the dissolve has fully cleared, on a 900 px screen
    const vh = 900;
    const end = (HERO_HEIGHT_VH / 100 - 1) * vh;
    const gateSpan = GATE_SCREENS * vh;
    let gate = ENTER_AT;
    while (veilAt(gate) > 0) gate += 0.001;
    const walk = (gate * gateSpan - gateSpan * WALK_FROM_GATE) / (end - gateSpan * WALK_FROM_GATE);
    expect(walkAt(walk)).toBe(0);
  });
});
