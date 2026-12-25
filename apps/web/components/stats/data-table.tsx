import { BarRow, type BarRowProps } from '@/components/stats/bar-row';
import { Loading } from '@/components/stats/loading';
import { Skeleton } from '@/components/ui/skeleton';
import { TableCell, TableHead } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { ComponentProps } from 'react';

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

export const BarCell = (props: BarRowProps) => (
  <th scope="row" className="p-0 desk:pr-3">
    <BarRow {...props} />
  </th>
);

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
