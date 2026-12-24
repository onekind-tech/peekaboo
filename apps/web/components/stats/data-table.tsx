import { Loading } from '@/components/stats/loading';
import { Skeleton } from '@/components/ui/skeleton';
import { TableCell, TableHead } from '@/components/ui/table';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

export const HeadCell = ({ className, ...props }: ComponentProps<typeof TableHead>) => (
  <TableHead
    scope="col"
    className={cn(
      'px-0 pl-2 text-right text-muted-foreground first:pl-0 first:text-left max-desk:text-sm desk:px-3 desk:first:pl-0 desk:last:pr-0',
      className,
    )}
    {...props}
  />
);

export const NumberCell = ({ className, ...props }: ComponentProps<typeof TableCell>) => (
  <TableCell
    className={cn('h-11 p-0 pl-2 text-right desk:px-3 desk:last:pr-0', className)}
    {...props}
  />
);

interface BarCellProps {
  label: string;
  icon?: ReactNode;
  // Width of the bar behind the label, from 0 to 1.
  bar: number;
  href?: string;
  onPick?: () => void;
}

export function BarCell({ label, icon, bar, href, onPick }: BarCellProps) {
  const row =
    'group/bar relative flex h-11 w-full items-center text-left focus-visible:-outline-offset-2';
  const content = (
    <>
      <span
        aria-hidden="true"
        style={{ width: `${bar * 100}%` }}
        className="absolute inset-y-1.5 left-0 rounded-[3px] bg-bar group-hover/bar:bg-bar-hover"
      />
      <Text className="relative truncate px-2.5 font-medium" title={label}>
        {icon}
        {label}
      </Text>
    </>
  );
  return (
    <th scope="row" className="p-0 desk:pr-3">
      {href ? (
        <Link href={href} className={row}>
          {content}
        </Link>
      ) : onPick ? (
        <button type="button" title={`Filter by ${label}`} onClick={onPick} className={row}>
          {content}
        </button>
      ) : (
        <div className={row}>{content}</div>
      )}
    </th>
  );
}

const WIDTHS = ['w-3/4', 'w-[56%]', 'w-[63%]', 'w-[42%]', 'w-[48%]'];

export const TableSkeleton = () => (
  <Loading className="gap-3.5">
    <Skeleton className="h-9 w-65 max-w-full rounded-sm" />
    {[...WIDTHS, ...WIDTHS].map((width, i) => (
      <div key={i} className="flex justify-between">
        <Skeleton className={cn('h-8 rounded-sm', width)} />
        <Skeleton className="h-8 w-[12%] rounded-sm" />
      </div>
    ))}
  </Loading>
);
