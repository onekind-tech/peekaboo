import { Eyes } from '@/components/brand/eyes';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

// The character waits a moment, so quick loads show only the grey shapes.
export const Loading = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div role="status" aria-label="Loading" className={cn('relative flex flex-col', className)}>
    {children}
    <div className="absolute top-24 left-1/2 flex -translate-x-1/2 animate-late flex-col items-center gap-2 rounded-lg border bg-background px-8 py-5 shadow-pop">
      <Eyes state="searching" />
      <Text className="font-medium whitespace-nowrap">Having a look…</Text>
    </div>
  </div>
);
