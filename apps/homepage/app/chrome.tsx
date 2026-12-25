import { LogoMark } from '@/components/brand/logo';
import { buttonVariants } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { GITHUB_URL } from '@/lib/links';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import type { ReactNode } from 'react';

export const WRAP = 'mx-auto w-full max-w-[1248px] px-5 desk:px-6';
export const INSTALL_COMMAND = 'npx @onekind/peekaboo@latest install';
export const DOCS_URL = '/docs/install';
export const NAV_LINK =
  'rounded-md px-3 py-2 text-base text-muted-foreground transition-colors hover:text-foreground';

export const Header = ({ children }: { children?: ReactNode }) => (
  <header>
    <div className={cn(WRAP, 'flex h-19 items-center gap-1')}>
      <Link
        href="/"
        className="mr-auto flex items-center gap-2.5 text-lg font-medium tracking-[-0.03em]"
      >
        <LogoMark />
        peekaboo
      </Link>
      {children}
      <Link href={DOCS_URL} className={NAV_LINK}>
        Docs
      </Link>
      <a
        href={GITHUB_URL}
        className={cn(
          buttonVariants({ variant: 'outline' }),
          'ml-2 h-10 bg-transparent px-4 desk:h-10',
        )}
      >
        GitHub
      </a>
    </div>
  </header>
);

export const Label = ({ children }: { children: ReactNode }) => (
  <Text variant="caption" tone="muted" className="font-mono tracking-[0.14em] uppercase">
    {children}
  </Text>
);

// The serif words in a headline.
export const Accent = ({ children }: { children: ReactNode }) => (
  <em className="font-accent font-normal text-brand">{children}</em>
);

export const Credits = () => (
  <div className="border-t">
    <div className={cn(WRAP, 'flex flex-wrap items-center gap-x-6 gap-y-2 py-7')}>
      <Text tone="muted" className="mr-auto">
        Free and open source, MIT license. Made by{' '}
        <a href="https://onekind.tech" className="text-foreground hover:text-brand">
          onekind
        </a>
        .
      </Text>
      <Link href={DOCS_URL} className="text-muted-foreground hover:text-brand">
        Docs
      </Link>
      <Link href="/privacy" className="text-muted-foreground hover:text-brand">
        Privacy
      </Link>
      <a href={GITHUB_URL} className="text-muted-foreground hover:text-brand">
        GitHub
      </a>
    </div>
  </div>
);
