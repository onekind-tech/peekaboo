import { Text } from '@/components/ui/text';
import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';

interface DeltaProps {
  // Null when there is no earlier period to compare with.
  change: number | null;
  unit?: 'percent' | 'points';
  lowerIsBetter?: boolean;
  sayWorse?: boolean;
}

export const changeOf = (now: number, before: number) =>
  before > 0 ? Math.round((now / before - 1) * 100) : null;

export function Delta({
  change,
  unit = 'percent',
  lowerIsBetter = false,
  sayWorse = false,
}: DeltaProps) {
  if (!change) {
    return (
      <Text variant="note" tone="muted" className="font-medium desk:whitespace-nowrap">
        {change === null ? 'No earlier period' : 'No change'}
      </Text>
    );
  }
  const size = Math.abs(change);
  const suffix = unit === 'percent' ? '%' : size === 1 ? ' pt' : ' pts';
  const worse = change > 0 === lowerIsBetter;
  const Arrow = change > 0 ? ArrowUpIcon : ArrowDownIcon;
  return (
    <Text
      variant="note"
      tone={worse ? 'bad' : 'good'}
      className="inline-flex items-center gap-[3px] font-medium whitespace-nowrap"
    >
      <Arrow className="size-3.5" aria-hidden />
      <span className="sr-only">{change > 0 ? 'up' : 'down'}</span>
      {size}
      {suffix}
      {worse && sayWorse && ' worse'}
    </Text>
  );
}
