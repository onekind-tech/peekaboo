import { cn } from '@/lib/utils';

export const CodeBlock = ({ children, className }: { children: string; className?: string }) => (
  <pre
    className={cn(
      'rounded-md border bg-sidebar px-3.5 py-3 font-mono text-sm break-words whitespace-pre-wrap',
      className,
    )}
  >
    {children}
  </pre>
);
