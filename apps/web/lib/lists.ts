import type { FilterKind } from '@/lib/dimensions';

interface ListTab {
  kind: Exclude<FilterKind, 'event'>;
  label: string;
  // Entry and exit pages count the visits that started or ended there.
  visits?: string;
}

export const LISTS = {
  pages: [
    { kind: 'path', label: 'Top pages' },
    { kind: 'entry', label: 'Entry pages', visits: 'Entries' },
    { kind: 'exit', label: 'Exit pages', visits: 'Exits' },
  ],
  sources: [
    { kind: 'source', label: 'Referrers' },
    { kind: 'utm_source', label: 'UTM source' },
    { kind: 'utm_medium', label: 'UTM medium' },
    { kind: 'utm_campaign', label: 'UTM campaign' },
    { kind: 'utm_term', label: 'UTM term' },
    { kind: 'utm_content', label: 'UTM content' },
  ],
  locations: [
    { kind: 'country', label: 'Countries' },
    { kind: 'region', label: 'Regions' },
    { kind: 'city', label: 'Cities' },
  ],
  devices: [
    { kind: 'browser', label: 'Browsers' },
    { kind: 'os', label: 'Operating systems' },
    { kind: 'device', label: 'Device types' },
  ],
} satisfies Record<string, [ListTab, ...ListTab[]]>;

export type ListSection = keyof typeof LISTS;
export const tabsOf = (section: ListSection): [ListTab, ...ListTab[]] => LISTS[section];
