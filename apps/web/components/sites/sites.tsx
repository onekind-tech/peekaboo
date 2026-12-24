'use client';

import { SearchInput } from '@/components/common/search-input';
import { SelectMenu } from '@/components/common/select-menu';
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

const SORT_OPTIONS = [
  { value: 'visitors', label: 'Most visitors' },
  { value: 'name', label: 'Name' },
];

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
  const sort = params.get('sort') === 'name' ? 'name' : 'visitors';

  const setParam = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    window.history.replaceState(null, '', `?${next}`);
  };
  const find = (value: string) => {
    setSearch(value);
    setParam('q', value);
  };

  const total = sites.reduce((sum, site) => sum + site.visitors, 0);
  const shown = sites
    .filter((site) => site.host.includes(search.trim().toLowerCase()))
    .sort((a, b) => (sort === 'name' ? a.host.localeCompare(b.host) : b.visitors - a.visitors));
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
        {sites.length > 1 && (
          <>
            <SearchInput label="Search sites" value={search} onChange={find} />
            <SelectMenu
              label="Sort sites"
              options={SORT_OPTIONS}
              value={sort}
              onChange={(next) => setParam('sort', next)}
            />
          </>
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
      {sites.length > 1 && shown.length > 0 && <SiteRows sites={shown} />}
    </>
  );
}

const ROW =
  'grid grid-cols-[minmax(0,1fr)_72px_60px] items-center gap-x-2.5 gap-y-0.5 border-b desk:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)_90px_90px] desk:gap-8';

const SiteRows = ({ sites }: { sites: SiteStatsView[] }) => (
  <div>
    <div aria-hidden="true" className={cn(ROW, 'h-9 font-medium')}>
      <span>Site</span>
      <span className="max-desk:hidden">Last 24 hours, by hour</span>
      <span className="text-right">Visitors</span>
      <span className="text-right">Change</span>
    </div>
    <ul>
      {sites.map((site) => (
        <li key={site.host}>
          <Link
            href={hrefOf(site.host)}
            className={cn(
              ROW,
              'h-19 content-center border-grid hover:bg-sidebar desk:h-14 desk:content-normal',
            )}
          >
            <Text variant="section" className="truncate" title={site.host}>
              {site.host}
            </Text>
            <Sparkline
              values={site.hours}
              className="h-7 overflow-visible max-desk:col-start-1 max-desk:row-start-2 desk:h-9"
            />
            <span className="text-right text-xl font-semibold tracking-[-0.015em] max-desk:row-span-2 max-desk:row-start-1">
              {Format.count(site.visitors)}
              <span className="sr-only"> {Format.plural(site.visitors, 'visitor')}</span>
            </span>
            <span className="flex justify-end text-right max-desk:col-start-3 max-desk:row-span-2 max-desk:row-start-1">
              <SiteDelta site={site} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </div>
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
    {Array.from({ length: 6 }, (_, i) => (
      <Skeleton key={i} className="h-8 rounded-sm" />
    ))}
  </Loading>
);
