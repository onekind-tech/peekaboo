'use client';

import { OverviewSkeleton } from '@/components/overview/overview-skeleton';
import { Report } from '@/components/overview/report';
import { Refreshing } from '@/components/stats/refreshing';
import { DidNotLoad, NothingMatches, NoVisits } from '@/components/stats/state-message';
import { useView } from '@/hooks/use-view';
import { rangeLabel } from '@/lib/ranges';
import { useEvents, useStats } from '@onekind/peekaboo-api-client/react';

export function Overview() {
  const view = useView();
  const stats = useStats(view.query);
  const events = useEvents(view.query);
  const retry = () => {
    void stats.refetch();
    void events.refetch();
  };

  if (stats.isError || events.isError) return <DidNotLoad onRetry={retry} />;
  if (stats.isPending || events.isPending) return <OverviewSkeleton />;
  if (!stats.data.current.visitors) {
    return view.filters.length ? (
      <NothingMatches onClear={view.clearFilters} />
    ) : (
      <NoVisits site={view.site} settingsHref={view.hrefTo('settings')} />
    );
  }
  return (
    <Refreshing on={stats.isPlaceholderData}>
      <Report
        stats={stats.data}
        events={events.data}
        rangeLabel={rangeLabel(view.period)}
        view={view}
      />
    </Refreshing>
  );
}
