import type { Dimension } from '@peekaboo/contracts';
import { Format } from '@peekaboo/shared';

export const DIMENSION_LABELS: Record<Dimension, { one: string; many: string }> = {
  path: { one: 'Page', many: 'Pages' },
  source: { one: 'Source', many: 'Sources' },
  country: { one: 'Country', many: 'Countries' },
  browser: { one: 'Browser', many: 'Browsers' },
  device: { one: 'Device', many: 'Devices' },
};

export function valueLabel(dimension: Dimension, value: string): string {
  if (dimension === 'source') return value || 'Direct / none';
  if (dimension === 'country') return Format.country(value);
  return value;
}
