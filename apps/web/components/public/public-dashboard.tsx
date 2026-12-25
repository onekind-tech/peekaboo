'use client';

import { LogoMark } from '@/components/brand/logo';
import { Footnote } from '@/components/common/footnote';
import { pageBody } from '@/components/layout/page-body';
import { RangePicker } from '@/components/layout/range-picker';
import { ThemeButton } from '@/components/layout/theme';
import { OverviewSkeleton } from '@/components/overview/overview-skeleton';
import { Report } from '@/components/overview/report';
import { Refreshing } from '@/components/stats/refreshing';
import { DidNotLoad, StateMessage } from '@/components/stats/state-message';
import { Text } from '@/components/ui/text';
import { useView } from '@/hooks/use-view';
import { GITHUB_URL } from '@/lib/links';
import { RANGE_LABELS } from '@/lib/ranges';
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
      <main className={pageBody}>
        {closed ? (
          <StateMessage eyes={{ state: 'shut' }} title="This dashboard is not public">
            The link may be wrong, or its owner turned it off.
          </StateMessage>
        ) : error ? (
          <DidNotLoad onRetry={() => void refetch()} />
        ) : isPending ? (
          <OverviewSkeleton />
        ) : data.stats.current.visitors ? (
          <Refreshing on={isPlaceholderData}>
            <Report stats={data.stats} events={data.events} rangeLabel={RANGE_LABELS[range]} />
          </Refreshing>
        ) : (
          <StateMessage eyes={{ state: 'shut' }} title="No visits yet">
            Nothing was recorded for {data.host} in this period.
          </StateMessage>
        )}
        <Footnote>Days are in {Format.timezone(timezone)}.</Footnote>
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
