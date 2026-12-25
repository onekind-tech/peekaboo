import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import type { ReactNode } from 'react';

export interface BarRowProps {
  label: string;
  icon?: ReactNode;
  // Width of the bar behind the label, from 0 to 1.
  bar: number;
  href?: string;
  onPick?: () => void;
  className?: string;
  children?: ReactNode;
}

export function BarRow({ label, icon, bar, href, onPick, className, children }: BarRowProps) {
  const row = cn(
    'group/bar relative flex h-11 w-full items-center gap-2 rounded-[3px] text-left focus-visible:-outline-offset-2',
    className,
  );
  const content = (
    <>
      <span
        aria-hidden="true"
        style={{ width: `${bar * 100}%` }}
        className="absolute inset-y-0 left-0 my-auto h-8 rounded-[3px] bg-bar group-hover/bar:bg-bar-hover"
      />
      <Text className="relative min-w-0 flex-1 truncate pl-2.5 font-medium" title={label}>
        {icon}
        {label}
      </Text>
      {children}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={row}>
        {content}
      </Link>
    );
  }
  if (!onPick) return <div className={row}>{content}</div>;
  return (
    <button type="button" title={`Filter by ${label}`} onClick={onPick} className={row}>
      {content}
    </button>
  );
}
