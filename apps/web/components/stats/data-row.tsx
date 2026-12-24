import { Text } from '@/components/ui/text';
import type { ReactNode } from 'react';

interface DataRowProps {
  label: string;
  icon?: ReactNode;
  value: string;
  detail: string;
  // Width of the bar behind the label, from 0 to 1.
  bar: number;
  onPick?: () => void;
}

export function DataRow({ label, icon, value, detail, bar, onPick }: DataRowProps) {
  const row =
    'group relative flex h-11 w-full items-center gap-2 rounded-[3px] text-left desk:h-[34px]';
  const content = (
    <>
      <span
        aria-hidden="true"
        style={{ width: `${bar * 100}%` }}
        className="absolute inset-y-0.5 left-0 rounded-[3px] bg-bar group-hover:bg-bar-hover"
      />
      <Text className="relative min-w-0 flex-1 truncate pl-2.5 font-medium" title={label}>
        {icon}
        {label}
      </Text>
      <Text className="relative w-14 text-right font-semibold">{value}</Text>
      <Text tone="muted" className="relative w-14 text-right">
        {detail}
      </Text>
    </>
  );
  if (!onPick) return <div className={row}>{content}</div>;
  return (
    <button type="button" title={`Filter by ${label}`} onClick={onPick} className={row}>
      {content}
    </button>
  );
}
