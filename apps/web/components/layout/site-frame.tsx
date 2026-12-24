'use client';

import { OnlineEyes } from '@/components/brand/eyes';
import { Logo } from '@/components/brand/logo';
import { BottomBar } from '@/components/layout/bottom-bar';
import { FilterBar } from '@/components/layout/filter-bar';
import { SiteSwitcher } from '@/components/layout/site-switcher';
import { ThemeButton } from '@/components/layout/theme';
import { Text } from '@/components/ui/text';
import { useTimezone } from '@/hooks/use-timezone';
import { useView } from '@/hooks/use-view';
import { SECTIONS } from '@/lib/sections';
import { cn } from '@/lib/utils';
import { useOnline, useStats } from '@onekind/peekaboo-api-client/react';
import { Format } from '@onekind/peekaboo-shared';
import Link from 'next/link';
import { redirect, usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export function SiteFrame({ children }: { children: ReactNode }) {
  const view = useView();
  const timezone = Format.timezone(useTimezone());
  const stats = useStats(view.query);
  const online = useOnline(view.site);
  const current = usePathname().split('/')[1] ?? '';
  if (!view.site || stats.error?.status === 404) redirect('/sites');
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="shell flex h-[61px] items-center gap-4 border-b bg-sidebar">
        <Logo nameClassName="max-desk:sr-only" />
        <SiteSwitcher />
        <nav
          aria-label="Site"
          className="flex gap-0.5 no-scrollbar self-stretch overflow-x-auto max-desk:hidden"
        >
          {SECTIONS.map(({ slug, label }) => (
            <Link
              key={slug}
              href={view.hrefTo(slug)}
              aria-current={slug === current ? 'page' : undefined}
              className={cn(
                'flex items-center border-b-3 px-2.5 pt-[3px] whitespace-nowrap focus-visible:-outline-offset-3',
                slug === current
                  ? 'border-chart-1 font-semibold'
                  : 'border-transparent font-medium text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <Text className="ml-auto flex items-center gap-2 font-medium whitespace-nowrap">
          {online.data && (
            <>
              <span className="max-desk:hidden">
                <OnlineEyes glowing={online.data.visitors > 0} />
              </span>
              {Format.count(online.data.visitors)} online now
            </>
          )}
        </Text>
        <div className="max-desk:hidden">
          <ThemeButton />
        </div>
      </header>
      <main className="flex flex-1 flex-col">
        {current !== 'settings' && <FilterBar />}
        <div
          className={cn(
            'shell flex flex-1 flex-col gap-5 pt-4 pb-6 transition-opacity desk:gap-6 desk:pt-6 desk:pb-7',
            stats.isPlaceholderData && 'opacity-50 delay-200',
          )}
        >
          {children}
          <Text as="p" variant="note" tone="muted" className="mt-auto pt-2">
            Days are in {timezone}. No cookies are used, so someone who returns on another day
            counts as a new visitor.
          </Text>
        </div>
      </main>
      <BottomBar current={current} hrefTo={view.hrefTo} />
    </div>
  );
}
