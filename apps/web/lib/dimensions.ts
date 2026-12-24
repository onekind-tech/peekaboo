import type { Dimension } from '@onekind/peekaboo-contracts';
import { Format } from '@onekind/peekaboo-shared';

export type FilterKind = Exclude<Dimension, 'referrer'> | 'event';

export const FILTER_LABELS: Record<FilterKind, string> = {
  path: 'Page',
  entry: 'Entry page',
  exit: 'Exit page',
  source: 'Source',
  utm_source: 'UTM source',
  utm_medium: 'UTM medium',
  utm_campaign: 'UTM campaign',
  utm_term: 'UTM term',
  utm_content: 'UTM content',
  country: 'Country',
  region: 'Region',
  city: 'City',
  browser: 'Browser',
  os: 'Operating system',
  device: 'Device',
  event: 'Event',
};
export const FILTER_KINDS = Object.keys(FILTER_LABELS) as FilterKind[];

export function valueLabel(kind: FilterKind, value: string, country = ''): string {
  if (country) return `${value || 'Unknown'}, ${Format.country(country)}`;
  if (kind === 'source') return value || 'Direct / none';
  if (kind === 'country') return Format.country(value);
  return value || 'Unknown';
}
