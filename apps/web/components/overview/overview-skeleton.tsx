import { Loading } from '@/components/stats/loading';
import { METRICS } from '@/components/stats/metrics';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const LISTS = [true, true, false, false, false];
const ROWS = ['w-[86%]', 'w-[64%]', 'w-[72%]', 'w-[48%]', 'w-[55%]'];

export const OverviewSkeleton = () => (
  <Loading className="gap-6">
    <div className="grid grid-cols-2 border-b desk:grid-cols-5">
      {METRICS.map(({ key }) => (
        <div key={key} className="flex flex-col gap-2.5 px-4 py-[15px] max-desk:first:col-span-2">
          <Skeleton className="h-3.5 w-[70px] rounded-sm" />
          <Skeleton className="h-8 w-[110px] rounded-sm" />
          <Skeleton className="h-3.5 w-[54px] rounded-sm" />
        </div>
      ))}
    </div>
    <Skeleton className="h-[300px] rounded-sm" />
    <div className="grid gap-7 desk:grid-cols-6 desk:gap-x-10 desk:gap-y-8">
      {LISTS.map((wide, i) => (
        <div
          key={i}
          className={cn('flex flex-col gap-1.5', wide ? 'desk:col-span-3' : 'desk:col-span-2')}
        >
          {ROWS.map((width) => (
            <Skeleton key={width} className={cn('h-7 rounded-sm', width)} />
          ))}
        </div>
      ))}
    </div>
  </Loading>
);
