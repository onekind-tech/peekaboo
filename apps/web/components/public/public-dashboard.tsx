'use client';

import { LogoMark } from '@/components/brand/logo';
import { RangePicker } from '@/components/layout/range-picker';
import { ThemeButton } from '@/components/layout/theme';
import { OverviewSkeleton } from '@/components/overview/overview-skeleton';
import { Report } from '@/components/overview/report';
import { DidNotLoad, StateMessage } from '@/components/stats/state-message';
import { Text } from '@/components/ui/text';
import { useView } from '@/hooks/use-view';
import { GITHUB_URL } from '@/lib/links';
import { RANGE_LABELS } from '@/lib/ranges';
import { cn } from '@/lib/utils';
import { usePublicStats } from '@onekind/peekaboo-api-client/react';
import { Format } from '@onekind/peekaboo-shared';

export function PublicDashboard() {
  const view = useView();
  const range = view.period.range === 'custom' ? '30d' : view.period.range;
  const { data, error, isPending, isPlaceholderData, refetch } = usePublicStats(
    view.param('id'),
    range,
  );
  const timezone = data?.timezone ?? 'UTC';
  const closed = error && error.status < 500 && error.status !== 429 && error.status !== 0;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="shell flex min-h-[61px] items-center gap-4 border-b bg-sidebar">
        <Text as="h1" variant="state" className="truncate">
          {data?.host ?? 'Peekaboo'}
        </Text>
        <Text tone="muted" className="whitespace-nowrap max-desk:hidden">
          Public dashboard
        </Text>
        <div className="ml-auto flex items-center gap-4">
          {data && (
            <Text tone="muted" className="whitespace-nowrap">
              Updated {Format.ago(data.updatedAt)}
            </Text>
          )}
          <ThemeButton />
        </div>
      </header>
      {!closed && (
        <div className="shell border-b py-2 desk:py-3">
          <RangePicker presetsOnly timezone={timezone} />
        </div>
      )}
      <main className="shell flex flex-1 flex-col gap-5 pt-4 pb-6 desk:gap-6 desk:pt-6 desk:pb-7">
        {closed ? (
          <StateMessage eyes={{ state: 'shut' }} title="This dashboard is not public">
            The link may be wrong, or its owner turned it off.
          </StateMessage>
        ) : error ? (
          <DidNotLoad onRetry={() => void refetch()} />
        ) : isPending ? (
          <OverviewSkeleton />
        ) : data.stats.current.visitors ? (
          <div
            className={cn(
              'flex flex-col gap-5 transition-opacity desk:gap-6',
              isPlaceholderData && 'opacity-50 delay-200',
            )}
          >
            <Report stats={data.stats} events={data.events} rangeLabel={RANGE_LABELS[range]} />
          </div>
        ) : (
          <StateMessage eyes={{ state: 'shut' }} title="No visits yet">
            Nothing was recorded for {data.host} in this period.
          </StateMessage>
        )}
        <Text as="p" variant="note" tone="muted" className="mt-auto pt-2">
          Days are in {Format.timezone(timezone)}. No cookies are used, so someone who returns on
          another day counts as a new visitor.
        </Text>
        <a
          href={GITHUB_URL}
          className="inline-flex items-center gap-2 self-start font-medium text-muted-foreground hover:underline"
        >
          <LogoMark size={20} />
          Powered by Peekaboo
        </a>
      </main>
    </div>
  );
}
