import { expect, test } from 'vitest';
import { Format } from './format.ts';

test('durations round before they split into minutes', () => {
  expect(Format.duration(59_400)).toBe('59s');
  expect(Format.duration(59_600)).toBe('1m 00s');
  expect(Format.duration(125_000)).toBe('2m 05s');
});

test('countries that are not regions have a name too', () => {
  expect(Format.country('IN')).toBe('🇮🇳 India');
  expect([Format.country('T1'), Format.country('XX'), Format.country('')]).toEqual([
    'Tor',
    'Unknown',
    'Unknown',
  ]);
});
