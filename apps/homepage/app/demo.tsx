'use client';

import { LogoMark } from '@/components/brand/logo';
import { Report } from '@/components/overview/report';
import { Text } from '@/components/ui/text';
import type { ComponentProps } from 'react';
import { Label } from './chrome';

type Stats = ComponentProps<typeof Report>['stats'];

const DAY = 86_400_000;
const NOW = [
  50, 49, 52, 24, 23, 48, 50, 54, 51, 43, 32, 32, 51, 55, 107, 88, 44, 26, 26, 58, 55, 54, 48, 50,
  27, 28, 56, 47, 52, 59,
];
const BEFORE = [
  42, 42, 38, 23, 20, 32, 35, 41, 40, 45, 23, 21, 46, 38, 47, 41, 37, 24, 26, 45, 34, 37, 50, 47,
  21, 23, 36, 45, 50, 40,
];

const totals = (visitors: number, i = 0) => ({
  visitors,
  views: Math.round(visitors * (2.6 + (i % 4) / 10)),
  visits: Math.round(visitors * 1.14),
  bounceRate: 0.42 + (i % 5) / 100,
  avgVisitMs: 118_000 + (i % 6) * 3000,
});
const sum = (days: number[]) => days.reduce((total, n) => total + n, 0);
const series = (days: number[], back: number) => {
  const today = Math.floor(Date.now() / DAY) * DAY;
  return days.map((n, i) => ({ ts: today - (back + days.length - 1 - i) * DAY, ...totals(n, i) }));
};
const rows = (list: Array<[name: string, visitors: number, views: number]>) =>
  list.map(([name, visitors, views]) => ({ name, visitors, views }));

const STATS: Stats = {
  current: totals(sum(NOW), 2),
  previous: totals(sum(BEFORE), 4),
  unit: 'day',
  series: series(NOW, 0),
  previousSeries: series(BEFORE, NOW.length),
  top: {
    path: rows([
      ['/', 812, 1180],
      ['/pricing', 468, 540],
      ['/blog/hello-world', 391, 452],
      ['/docs/getting-started', 274, 498],
      ['/about', 142, 164],
    ]),
    source: rows([
      ['', 612, 1698],
      ['google.com', 388, 1006],
      ['news.ycombinator.com', 214, 392],
      ['github.com', 131, 388],
      ['newsletter', 92, 243],
    ]),
    country: rows([
      ['US', 498, 1342],
      ['IN', 287, 731],
      ['DE', 176, 451],
      ['GB', 142, 368],
      ['FR', 97, 240],
    ]),
    browser: [],
    device: rows([
      ['Desktop', 905, 2511],
      ['Mobile', 474, 1089],
      ['Tablet', 58, 127],
    ]),
  },
};
const EVENTS = [
  { name: 'newsletter', visitors: 259, count: 271, goal: true },
  { name: 'signup', visitors: 130, count: 130, goal: true },
];

// The dashboard's own overview, with made-up numbers.
export const Demo = () => (
  <div className="overflow-hidden rounded-lg border bg-background shadow-pop">
    <div className="flex h-13 items-center gap-3 border-b bg-sidebar px-4 desk:px-8">
      <LogoMark />
      <Text variant="section">acme.dev</Text>
      <span className="ml-auto">
        <Label>Sample data</Label>
      </span>
    </div>
    <div className="flex flex-col gap-6 p-4 desk:p-8">
      <Report stats={STATS} events={EVENTS} rangeLabel="Last 30 days" />
    </div>
  </div>
);
