import { SitesDialog } from '@/components/sites/sites-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { RangeDays } from '@peekaboo/contracts';
import { Format } from '@peekaboo/shared';

const RANGE_LABELS: Record<RangeDays, string> = {
  '1': 'Last 24 hours',
  '7': 'Last 7 days',
  '30': 'Last 30 days',
  '90': 'Last 90 days',
};

export function Toolbar({
  sites,
  site,
  days,
  online,
  onChange,
}: {
  sites: string[];
  site: string;
  days: RangeDays;
  online: number | undefined;
  onChange: (key: 'site' | 'days', value: string | null) => void;
}) {
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Text as="h1" variant="heading">
        Peekaboo
      </Text>
      {site && (
        <Select value={site} onValueChange={(value) => onChange('site', value)}>
          <SelectTrigger aria-label="Site" className="font-semibold">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sites.map((host) => (
              <SelectItem key={host} value={host}>
                {host}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <Select items={RANGE_LABELS} value={days} onValueChange={(value) => onChange('days', value)}>
        <SelectTrigger aria-label="Date range">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(RANGE_LABELS).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <SitesDialog sites={sites} onAdded={(host) => onChange('site', host)} />
      {site && online !== undefined && (
        <Text tone="muted" className="flex items-center gap-2" title="Seen in the last 5 minutes">
          <span
            className={cn('size-2 rounded-full', online ? 'bg-good' : 'bg-muted-foreground/40')}
          />
          {Format.count(online)} online now
        </Text>
      )}
    </header>
  );
}
