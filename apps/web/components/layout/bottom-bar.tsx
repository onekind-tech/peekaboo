import { menuItem } from '@/components/layout/menu-item';
import { ThemeLabel, toggleTheme } from '@/components/layout/theme';
import { Button } from '@/components/ui/button';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import type { View } from '@/hooks/use-view';
import { SECTIONS } from '@/lib/sections';
import { cn } from '@/lib/utils';
import { MenuIcon } from 'lucide-react';
import Link from 'next/link';

const tab = (on: boolean) =>
  cn(
    'flex flex-col items-center gap-[3px] pt-[9px] pb-[11px] text-xs',
    on
      ? 'font-bold text-foreground shadow-[inset_0_3px_0_var(--chart-1)]'
      : 'font-medium text-muted-foreground',
  );

export function BottomBar({ current, hrefTo }: { current: string; hrefTo: View['hrefTo'] }) {
  const more = SECTIONS.filter((section) => !section.icon);
  return (
    <nav
      aria-label="Site"
      className="sticky bottom-0 z-10 grid grid-cols-5 border-t bg-sidebar desk:hidden"
    >
      {SECTIONS.map(
        ({ slug, label, icon: Icon }) =>
          Icon && (
            <Link
              key={slug}
              href={hrefTo(slug)}
              aria-current={slug === current ? 'page' : undefined}
              className={tab(slug === current)}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </Link>
          ),
      )}
      <Sheet>
        <SheetTrigger className={tab(more.some((section) => section.slug === current))}>
          <MenuIcon className="size-5" aria-hidden />
          More
        </SheetTrigger>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="gap-0 rounded-t-xl px-4 pt-3 pb-5 text-[16px]"
        >
          <SheetTitle className="sr-only">More</SheetTitle>
          {more.map(({ slug, label }) => (
            <SheetClose
              key={slug}
              nativeButton={false}
              render={<Link href={hrefTo(slug)} />}
              aria-current={slug === current ? 'page' : undefined}
              className={menuItem}
            >
              {label}
            </SheetClose>
          ))}
          <button type="button" className={cn(menuItem, 'border-t')} onClick={toggleTheme}>
            <ThemeLabel />
          </button>
          <SheetClose render={<Button variant="outline" className="mt-2 w-full" />}>
            Close
          </SheetClose>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
