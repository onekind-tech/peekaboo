import { expect, test } from 'vitest';
import { Clock } from './clock.ts';

const HOUR = 3_600_000;

test('days start at midnight in the timezone', () => {
  const kolkata = new Clock('Asia/Kolkata');
  expect(kolkata.toMoment(Date.UTC(2026, 1, 3))).toBe(Date.UTC(2026, 1, 2, 18, 30));
  expect(kolkata.toWall(Date.UTC(2026, 1, 2, 18, 30))).toBe(Date.UTC(2026, 1, 3));
});

test('clock changes make days of 23 and 25 hours', () => {
  const newYork = new Clock('America/New_York');
  const length = (month: number, day: number) =>
    (newYork.toMoment(Date.UTC(2026, month, day + 1)) -
      newYork.toMoment(Date.UTC(2026, month, day))) /
    HOUR;
  expect([length(2, 7), length(2, 8), length(10, 1)]).toEqual([24, 23, 25]);
  expect(newYork.offsets(Date.UTC(2026, 0, 1), Date.UTC(2027, 0, 1))).toEqual([
    { offset: -5 * HOUR, until: Date.UTC(2026, 2, 8, 7) },
    { offset: -4 * HOUR, until: Date.UTC(2026, 10, 1, 6) },
    { offset: -5 * HOUR, until: Infinity },
  ]);
});

test('a midnight that the clock skips is the moment it jumps', () => {
  const santiago = new Clock('America/Santiago');
  expect(santiago.toMoment(Date.UTC(2026, 8, 6))).toBe(Date.UTC(2026, 8, 6, 4));
});

test('only real timezones are known', () => {
  expect([Clock.knows('Asia/Kolkata'), Clock.knows('UTC'), Clock.knows('Mars/Base')]).toEqual([
    true,
    true,
    false,
  ]);
});
