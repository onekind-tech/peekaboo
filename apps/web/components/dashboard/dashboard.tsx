'use client';

import { ErrorText } from '@/components/common/error-text';
import { InstallSnippet } from '@/components/sites/install-snippet';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { useStatsQuery } from '@/hooks/use-stats-query';
import { useSites, useStats } from '@peekaboo/api-client/react';
import { DIMENSIONS } from '@peekaboo/contracts';
import { ActiveFilters } from './active-filters';
import { Breakdown } from './breakdown';
import { Events } from './events';
import { Metrics } from './metrics';
import { Toolbar } from './toolbar';
import { TrafficChart } from './traffic-chart';

export function Dashboard() {
  const sites = useSites();
  const hosts = sites.data?.map((s) => s.host) ?? [];
  const { site, days, filters, set } = useStatsQuery(hosts);
  const query = { site, days, ...filters };
  const stats = useStats(query);

  const filtered = Object.keys(filters).length > 0;
  const loading = sites.isPending || (Boolean(site) && stats.isPending);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6">
      <Toolbar sites={hosts} site={site} days={days} online={stats.data?.online} onChange={set} />
      <ActiveFilters filters={filters} onRemove={(dimension) => set(dimension, null)} />
      <ErrorText error={sites.error ?? stats.error} />

      {loading && !stats.error && <Skeleton className="h-96" />}

      {sites.isSuccess && !site && (
        <Card>
          <CardContent>
            <Text as="p">Add your first site to start tracking.</Text>
          </CardContent>
        </Card>
      )}

      {site && stats.data && (
        <main
          aria-busy={stats.isPlaceholderData}
          className="flex flex-col gap-4 transition-opacity aria-busy:opacity-50"
        >
          <Card>
            <CardContent className="flex flex-col gap-6">
              <Metrics current={stats.data.current} previous={stats.data.previous} />
              {stats.data.current.views > 0 || filtered ? (
                <TrafficChart series={stats.data.series} hourly={stats.data.series.length === 24} />
              ) : (
                <InstallSnippet site={site} />
              )}
            </CardContent>
          </Card>
          <div className="grid gap-4 md:grid-cols-6">
            {DIMENSIONS.map((dimension, i) => (
              <Breakdown
                key={dimension}
                dimension={dimension}
                rows={stats.data.top[dimension]}
                active={filters[dimension]}
                onSelect={(value) => set(dimension, filters[dimension] === value ? null : value)}
                className={i < 2 ? 'md:col-span-3' : 'md:col-span-2'}
              />
            ))}
          </div>
          <Events query={query} visitors={stats.data.current.visitors} />
          <Text as="p" variant="caption" tone="muted">
            Days are in UTC. No cookies are used, so someone who returns on another day counts as a
            new visitor.
          </Text>
        </main>
      )}
    </div>
  );
}
