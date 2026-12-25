import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

// Fades the old numbers while new ones load.
export const Refreshing = ({ on, children }: { on: boolean; children: ReactNode }) => (
  <div
    className={cn(
      'flex flex-col gap-5 transition-opacity desk:gap-6',
      on && 'opacity-50 delay-200',
    )}
  >
    {children}
  </div>
);
