import { expect, test } from 'vitest';
import { axisTicks } from './axis.ts';

test('the axis starts at zero and ends at a round number above the data', () => {
  expect(axisTicks(107)).toEqual([0, 50, 100, 150]);
  expect(axisTicks(0)).toEqual([0, 1]);
  expect(axisTicks(3)).toEqual([0, 1, 2, 3]);
  expect(axisTicks(150_000, [15_000, 60_000])).toEqual([0, 60_000, 120_000, 180_000]);
  expect(axisTicks(9_000_000, [15_000]).at(-1)).toBeGreaterThanOrEqual(9_000_000);
});
