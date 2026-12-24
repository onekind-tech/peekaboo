export const TOP_DIMENSIONS = ['path', 'source', 'country', 'browser', 'device'] as const;
export type TopDimension = (typeof TOP_DIMENSIONS)[number];

export const UTM_TAGS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
] as const;
export type UtmTag = (typeof UTM_TAGS)[number];

export const DIMENSIONS = [
  ...TOP_DIMENSIONS,
  'entry',
  'exit',
  'referrer',
  ...UTM_TAGS,
  'region',
  'city',
  'os',
] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export const PRESET_RANGES = ['today', '24h', '7d', '30d', '90d', '12mo', 'all'] as const;
export type PresetRange = (typeof PRESET_RANGES)[number];

export const RANGES = [...PRESET_RANGES, 'custom'] as const;
export type Range = (typeof RANGES)[number];

export const SORTS = ['visitors', 'views', 'visits', 'name'] as const;
export type Sort = (typeof SORTS)[number];
