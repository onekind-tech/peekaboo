import { LogoMark } from '@/components/brand/logo';
import { buttonVariants } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { GITHUB_URL } from '@/lib/links';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import type { ReactNode } from 'react';

export const WRAP = 'mx-auto w-full max-w-[1120px] px-4 desk:px-6';
export const ON_GROUND = 'border-foreground bg-transparent hover:bg-foreground/10';
export const DOCS_URL = '/docs/install';

export const Header = ({ children }: { children?: ReactNode }) => (
  <header className={cn(WRAP, 'flex h-19 items-center gap-1 desk:gap-3')}>
    <Link
      href="/"
      className="mr-auto flex items-center gap-[9px] font-brand text-xl font-bold tracking-[-0.02em]"
    >
      <LogoMark />
      peekaboo
    </Link>
    {children}
    <Link
      href={DOCS_URL}
      className={cn(buttonVariants({ variant: 'ghost' }), 'hover:bg-foreground/10')}
    >
      Docs
    </Link>
    <a href={GITHUB_URL} className={cn(buttonVariants({ variant: 'outline' }), ON_GROUND)}>
      GitHub
    </a>
  </header>
);

export const Credits = () => (
  <div className={cn(WRAP, 'flex flex-wrap gap-x-6 gap-y-2 py-6')}>
    <Text tone="muted" className="mr-auto">
      Free and open source, MIT licence. Made by{' '}
      <a href="https://onekind.tech" className="text-link hover:underline">
        onekind
      </a>
      .
    </Text>
    <Link href={DOCS_URL} className="text-link hover:underline">
      Docs
    </Link>
    <a href={GITHUB_URL} className="text-link hover:underline">
      GitHub
    </a>
  </div>
);
