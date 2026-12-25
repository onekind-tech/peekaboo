'use client';

import { SearchInput } from '@/components/common/search-input';
import { PlainFrame } from '@/components/layout/plain-frame';
import { TimezoneForm } from '@/components/settings/timezone-form';
import { changeOf, Delta } from '@/components/stats/delta';
import { Loading } from '@/components/stats/loading';
import { Sparkline } from '@/components/stats/sparkline';
import { DidNotLoad, StateMessage } from '@/components/stats/state-message';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { SiteStatsView } from '@onekind/peekaboo-api-client';
import { useSettings, useSiteStats } from '@onekind/peekaboo-api-client/react';
import { Format } from '@onekind/peekaboo-shared';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

// So few are found at a glance, without a search.
const FEW_SITES = 6;

const hrefOf = (host: string) => `/overview?${new URLSearchParams({ site: host })}`;

const AddSite = () => (
  <Link href="/sites/new" className={cn(buttonVariants())}>
    Add site
  </Link>
);

export function Sites() {
  const sites = useSiteStats();
  const settings = useSettings();
  return (
    <PlainFrame>
      {sites.isError || settings.isError ? (
        <DidNotLoad
          onRetry={() => {
            void sites.refetch();
            void settings.refetch();
          }}
        />
      ) : sites.isPending || settings.isPending ? (
        <SitesSkeleton />
      ) : settings.data.timezone === null ? (
        <StateMessage
          eyes={{ state: 'side', className: 'w-35' }}
          title="Which timezone are you in?"
          action={<TimezoneForm timezone={null} />}
        >
          Your days start at midnight there, for all your sites. You can change it later in a site’s
          settings.
        </StateMessage>
      ) : (
        <SiteList sites={sites.data} />
      )}
      <Text as="p" variant="note" tone="muted" className="mt-auto pt-2">
        The change compares the last 24 hours with the 24 hours before. No cookies are used, so
        someone who returns on another day counts as a new visitor.
      </Text>
    </PlainFrame>
  );
}

function SiteList({ sites }: { sites: SiteStatsView[] }) {
  const params = useSearchParams();
  const [search, setSearch] = useState(params.get('q') ?? '');

  const find = (value: string) => {
    setSearch(value);
    window.history.replaceState(null, '', value ? `?${new URLSearchParams({ q: value })}` : '?');
  };

  const total = sites.reduce((sum, site) => sum + site.visitors, 0);
  const shown = sites
    .filter((site) => site.host.includes(search.trim().toLowerCase()))
    .sort((a, b) => b.visitors - a.visitors);
  const only = sites.length === 1 ? sites[0] : undefined;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <Text as="h1" variant="title">
            Sites
          </Text>
          <Text as="p" tone="muted">
            {sites.length} {Format.plural(sites.length, 'site')}, {Format.count(total)}{' '}
            {Format.plural(total, 'visitor')} in the last 24 hours
          </Text>
        </div>
        {(sites.length > FEW_SITES || search) && (
          <SearchInput label="Search sites" value={search} onChange={find} />
        )}
        <AddSite />
      </div>
      {only && <OnlySite site={only} />}
      {sites.length === 0 && (
        <StateMessage
          eyes={{ state: 'open', className: 'w-35' }}
          title="Add your first site"
          action={<AddSite />}
        >
          Enter a domain, paste one script tag, and visits start showing up here.
        </StateMessage>
      )}
      {sites.length > 1 && shown.length === 0 && (
        <StateMessage
          eyes={{ state: 'side' }}
          title={`No site matches “${search}”`}
          action={
            <Button variant="outline" onClick={() => find('')}>
              Clear search
            </Button>
          }
        >
          Check the spelling, or add it as a new site.
        </StateMessage>
      )}
      {sites.length > 1 && shown.length > 0 && <SiteCards sites={shown} />}
    </>
  );
}

const SiteCards = ({ sites }: { sites: SiteStatsView[] }) => (
  <ul className="grid gap-4 desk:grid-cols-2">
    {sites.map((site) => (
      <li key={site.host}>
        <Link
          href={hrefOf(site.host)}
          className="flex flex-col gap-3 overflow-hidden rounded-lg border bg-sidebar pt-4 transition-colors hover:border-muted-foreground"
        >
          <span className="flex items-start justify-between gap-4 px-5">
            <span className="flex min-w-0 flex-col gap-1 pt-1">
              <Text variant="section" className="truncate" title={site.host}>
                {site.host}
              </Text>
              {site.lastHitAt === null ? (
                <Text variant="note" tone="muted" className="font-medium">
                  No visits yet
                </Text>
              ) : (
                <SiteDelta site={site} />
              )}
            </span>
            <span className="flex flex-col items-end">
              <Text variant="state">{Format.count(site.visitors)}</Text>
              <Text variant="note" tone="muted">
                {Format.plural(site.visitors, 'visitor')}
              </Text>
            </span>
          </span>
          <Sparkline values={site.hours} className="h-16" />
        </Link>
      </li>
    ))}
  </ul>
);

const SiteDelta = ({ site: { visitors, previousVisitors } }: { site: SiteStatsView }) => (
  <Delta change={visitors === previousVisitors ? 0 : changeOf(visitors, previousVisitors)} />
);

const OnlySite = ({ site }: { site: SiteStatsView }) => (
  <>
    <Link href={hrefOf(site.host)} className="flex flex-col gap-5 border-y pt-7">
      <span className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <span className="mr-auto text-xl font-semibold">{site.host}</span>
        <Text variant="display">{Format.count(site.visitors)}</Text>
        <span className="flex flex-col">
          <Text>{Format.plural(site.visitors, 'visitor')} in the last 24 hours</Text>
          <SiteDelta site={site} />
        </span>
      </span>
      <Sparkline values={site.hours} className="h-[220px]" />
    </Link>
    <Text as="p" tone="muted">
      Open {site.host} to see its pages, sources and events.
    </Text>
  </>
);

const SitesSkeleton = () => (
  <Loading className="gap-6">
    <Skeleton className="h-12 w-60 rounded-sm" />
    <div className="grid gap-4 desk:grid-cols-2">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-38 rounded-lg" />
      ))}
    </div>
  </Loading>
);
