import { Time } from './time.ts';

const STEP = 14 * Time.DAY;

// Converts between moments and what a clock on the wall shows in one timezone. Wall times are
// numbers too, as if the wall were in UTC, so a day is always 24 hours long and easy to count with.
export class Clock {
  private readonly format: Intl.DateTimeFormat;

  constructor(readonly timezone: string) {
    this.format = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
  }

  static knows(timezone: string): boolean {
    try {
      return Boolean(new Clock(timezone));
    } catch {
      return false;
    }
  }

  toWall(ts: number): number {
    return ts + this.offsetAt(ts);
  }

  // A time the clock skips becomes the moment it jumps; one it shows twice becomes the second.
  toMoment(wall: number): number {
    const after = this.offsetAt(wall + Time.DAY);
    const moment = wall - after;
    return this.offsetAt(moment) === after ? moment : wall - this.offsetAt(wall - Time.DAY);
  }

  // The offsets in force between two moments, each with the moment it ends.
  offsets(from: number, to: number): Array<{ offset: number; until: number }> {
    const found = [];
    let offset = this.offsetAt(from);
    for (let at = from; at < to; at += STEP) {
      let [low, high] = [at, Math.min(at + STEP, to)];
      const next = this.offsetAt(high);
      if (next === offset) continue;
      while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        if (this.offsetAt(middle) === offset) low = middle;
        else high = middle;
      }
      found.push({ offset, until: high });
      offset = next;
    }
    return [...found, { offset, until: Infinity }];
  }

  private offsetAt(ts: number): number {
    const parts = Object.fromEntries(
      this.format.formatToParts(ts).map(({ type, value }) => [type, Number(value)]),
    );
    const { year = 0, month = 1, day, hour, minute, second } = parts;
    const seconds = Math.floor(ts / Time.SECOND) * Time.SECOND;
    return Date.UTC(year, month - 1, day, hour, minute, second) - seconds;
  }
}
