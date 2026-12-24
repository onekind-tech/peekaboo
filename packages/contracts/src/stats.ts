export const DIMENSIONS = ['path', 'source', 'country', 'browser', 'device'] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export const RANGE_DAYS = ['1', '7', '30', '90'] as const;
export type RangeDays = (typeof RANGE_DAYS)[number];
