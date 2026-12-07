import { describe, expect, test } from 'bun:test';
import { clsFromShifts, inpFromInteractions } from './web-vitals';

describe('clsFromShifts', () => {
  test('no shifts is a perfect score', () => {
    expect(clsFromShifts([])).toBe(0);
  });

  test('shifts less than a second apart add up', () => {
    expect(
      clsFromShifts([
        { value: 0.05, startTime: 100 },
        { value: 0.04, startTime: 600 },
      ])
    ).toBeCloseTo(0.09);
  });

  test('a gap over a second starts a new burst; the worst burst counts', () => {
    expect(
      clsFromShifts([
        { value: 0.05, startTime: 100 },
        { value: 0.02, startTime: 3000 },
        { value: 0.02, startTime: 3500 },
      ])
    ).toBeCloseTo(0.05);
  });

  test('a burst ends after five seconds even without a gap', () => {
    const shifts = Array.from({ length: 12 }, (_, i) => ({
      value: 0.01,
      startTime: i * 900,
    }));
    // 0, 900 … 4500 fit in the first window (6 shifts); 5400 starts a new one.
    expect(clsFromShifts(shifts)).toBeCloseTo(0.06);
  });
});

describe('inpFromInteractions', () => {
  test('no interactions, no INP', () => {
    expect(inpFromInteractions([])).toBeUndefined();
  });

  test('under 50 interactions, the slowest one', () => {
    expect(inpFromInteractions([40, 320, 120])).toBe(320);
  });

  test('one outlier per 50 interactions is ignored', () => {
    const durations = [...Array.from({ length: 98 }, () => 80), 900, 700];
    expect(inpFromInteractions(durations)).toBe(80);
  });
});
