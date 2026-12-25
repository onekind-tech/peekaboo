'use client';

import { Logo } from '@/components/brand/logo';
import { pageBody } from '@/components/layout/page-body';
import { ThemeButton } from '@/components/layout/theme';
import { Button } from '@/components/ui/button';
import { useSignOut } from '@onekind/peekaboo-api-client/react';
import type { ReactNode } from 'react';

// The frame of the screens that are not about one site.
export function PlainFrame({ children }: { children: ReactNode }) {
  const signOut = useSignOut();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="shell flex h-[61px] items-center gap-4 border-b bg-sidebar">
        <Logo />
        <div className="ml-auto flex items-center gap-4">
          <ThemeButton />
          <Button
            variant="outline"
            disabled={signOut.isPending}
            onClick={() =>
              // A full page load also drops the numbers held in memory.
              signOut.mutate(undefined, { onSuccess: () => window.location.assign('/login') })
            }
          >
            Sign out
          </Button>
        </div>
      </header>
      <main className={pageBody}>{children}</main>
    </div>
  );
}
