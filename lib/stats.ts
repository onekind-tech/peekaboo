// Shape of GET /api/stats, shared by the Worker and the dashboard.
export const DIMENSIONS = ["path", "source", "country", "browser", "device"] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export type Totals = {
  visitors: number;
  views: number;
  visits: number;
  /** Share of visits with a single pageview, 0 to 1. */
  bounceRate: number;
  /** Average visit length in milliseconds. */
  duration: number;
};
export type Row = { name: string; visitors: number; views: number };
export type Point = { ts: number; visitors: number; views: number };

export type Stats = {
  sites: string[];
  site: string;
  live: number;
  current: Totals;
  previous: Totals;
  series: Point[];
  top: Record<Dimension, Row[]>;
};
