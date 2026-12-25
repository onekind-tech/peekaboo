import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

export const CodeBlock = ({ children, className }: { children: ReactNode; className?: string }) => (
  <pre
    className={cn(
      'rounded-md border bg-sidebar px-3.5 py-3 font-mono text-sm break-words whitespace-pre-wrap',
      className,
    )}
  >
    {children}
  </pre>
);
