'use client';

import { SearchInput } from '@/components/common/search-input';
import { TabStrip } from '@/components/common/tab-strip';
import { ValueIcon } from '@/components/common/value-icon';
import { BarCell, HeadCell, NumberCell, TableSkeleton } from '@/components/stats/data-table';
import {
  DidNotLoad,
  NothingMatches,
  NoVisits,
  StateMessage,
} from '@/components/stats/state-message';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { useView } from '@/hooks/use-view';
import { FILTER_LABELS, valueLabel } from '@/lib/dimensions';
import { tabsOf, type ListSection } from '@/lib/lists';
import { SECTIONS } from '@/lib/sections';
import { useBreakdown } from '@onekind/peekaboo-api-client/react';
import { SORTS, type Sort } from '@onekind/peekaboo-contracts';
import { Format } from '@onekind/peekaboo-shared';
import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const PAGE_SIZE = 10;
const TYPING_MS = 300;

export function ListScreen({ section }: { section: ListSection }) {
  const view = useView();
  const tabs = tabsOf(section);
  const tab = tabs.find(({ kind }) => kind === view.param('tab')) ?? tabs[0];
  const [search, setSearch] = useState(view.param('q'));
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(typing.current), []);

  const find = (text: string, wait = TYPING_MS) => {
    setSearch(text);
    clearTimeout(typing.current);
    typing.current = setTimeout(() => view.set({ q: text.trim() || null }, 'replace'), wait);
  };
  const openTab = (kind: string) => {
    clearTimeout(typing.current);
    setSearch('');
    view.set({ tab: kind, q: null, sort: null });
  };

  return (
    <Tabs value={tab.kind} onValueChange={openTab} className="gap-5 desk:gap-6">
      <div className="flex flex-col gap-3.5">
        <Text as="h1" variant="title">
          {SECTIONS.find(({ slug }) => slug === section)?.label}
        </Text>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabStrip
            label="Choose a list"
            tabs={tabs.map(({ kind, label }) => ({ value: kind, label }))}
          />
          <SearchInput
            label={`Search ${tab.label.startsWith('UTM') ? `${tab.label} values` : tab.label.toLowerCase()}`}
            value={search}
            onChange={find}
          />
        </div>
      </div>
      <TabsContent value={tab.kind} className="text-base">
        <Rows tab={tab} onClearSearch={() => find('', 0)} />
      </TabsContent>
    </Tabs>
  );
}

interface RowsProps {
  tab: ReturnType<typeof tabsOf>[number];
  onClearSearch: () => void;
}

function Rows({ tab, onClearSearch }: RowsProps) {
  const { kind, visits } = tab;
  const view = useView();
  const search = view.param('q');
  const sort = SORTS.find((s) => s === view.param('sort')) ?? 'visitors';
  const page = Math.max(1, Math.floor(Number(view.param('page'))) || 1);
  const skipped = (page - 1) * PAGE_SIZE;
  // The API knows countries by their codes, so they are searched and sorted by name here.
  const byCode = kind === 'country';

  const list = useBreakdown({
    ...view.query,
    by: kind,
    sort,
    search: byCode ? '' : search,
    limit: byCode ? '1000' : String(PAGE_SIZE),
    offset: byCode ? '0' : String(skipped),
  });

  if (list.isError) return <DidNotLoad onRetry={() => void list.refetch()} />;
  if (list.isPending) return <TableSkeleton />;

  let { rows, total } = list.data;
  if (byCode) {
    const found = rows.filter((row) =>
      valueLabel(kind, row.name).toLowerCase().includes(search.toLowerCase()),
    );
    if (sort === 'name') {
      found.sort((a, b) => valueLabel(kind, a.name).localeCompare(valueLabel(kind, b.name)));
    }
    total = found.length;
    rows = found.slice(skipped, skipped + PAGE_SIZE);
  }

  if (rows.length === 0) {
    if (page > 1) {
      return (
        <StateMessage
          title="No more rows"
          action={
            <Button variant="outline" onClick={() => view.set({})}>
              Back to the first page
            </Button>
          }
        >
          This list is shorter than it was.
        </StateMessage>
      );
    }
    if (search) {
      return (
        <StateMessage
          title={`No match for “${search}”`}
          action={
            <Button variant="outline" onClick={onClearSearch}>
              Clear search
            </Button>
          }
        >
          Check the spelling, or clear the search to see the whole list.
        </StateMessage>
      );
    }
    if (view.filters.length) return <NothingMatches onClear={view.clearFilters} />;
    if (kind.startsWith('utm_')) {
      return (
        <StateMessage eyes={{ state: 'shut' }} title={`No ${tab.label} recorded`}>
          Add {kind} to the links you share, for example {kind}=pricing+page, and visits from them
          show up here.
        </StateMessage>
      );
    }
    return <NoVisits site={view.site} settingsHref={view.hrefTo('settings')} />;
  }

  const second = visits ? 'visits' : 'views';
  const head = (column: Sort, label: string) => (
    <SortHead
      label={label}
      ascending={column === 'name'}
      sorted={column === sort}
      onSort={() => view.set({ sort: column })}
    />
  );
  return (
    <>
      <Table className="table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {head('name', FILTER_LABELS[kind])}
            {head('visitors', 'Visitors')}
            {head(second, visits ?? 'Views')}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={`${row.name} ${row.country}`}
              className="border-grid hover:bg-transparent"
            >
              <BarCell
                label={valueLabel(kind, row.name, row.country)}
                icon={<ValueIcon kind={kind} value={row.name} country={row.country} />}
                bar={row.visitors / list.data.most}
                onPick={() => view.setFilter(kind, row.name, row.country)}
              />
              <NumberCell className="font-semibold">{Format.count(row.visitors)}</NumberCell>
              <NumberCell className="text-muted-foreground">{Format.count(row[second])}</NumberCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="flex items-center gap-2 pt-3.5">
        <Text tone="muted" className="mr-auto">
          {Format.count(skipped + 1)} to {Format.count(skipped + rows.length)} of{' '}
          {Format.count(total)}
        </Text>
        {total > PAGE_SIZE && (
          <>
            <Button
              variant="outline"
              disabled={page === 1}
              onClick={() => view.set({ page: String(page - 1) })}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={skipped + rows.length >= total}
              onClick={() => view.set({ page: String(page + 1) })}
            >
              Next
            </Button>
          </>
        )}
      </div>
    </>
  );
}

interface SortHeadProps {
  label: string;
  ascending: boolean;
  sorted: boolean;
  onSort: () => void;
}

function SortHead({ label, ascending, sorted, onSort }: SortHeadProps) {
  const Arrow = ascending ? ArrowUpIcon : ArrowDownIcon;
  return (
    <HeadCell
      aria-sort={sorted ? (ascending ? 'ascending' : 'descending') : 'none'}
      className={ascending ? '' : 'w-1/5 desk:w-[12%]'}
    >
      <button
        type="button"
        onClick={onSort}
        className="inline-flex h-10 items-center gap-1 font-medium hover:text-foreground focus-visible:-outline-offset-2"
      >
        {label}
        {sorted && <Arrow className="size-3.5" aria-hidden />}
      </button>
    </HeadCell>
  );
}
