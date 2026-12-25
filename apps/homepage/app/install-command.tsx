'use client';

import { CopyButton } from '@/components/common/copy-button';
import { cn } from '@/lib/utils';

const COMMAND = 'npx @onekind/peekaboo install';

export const InstallCommand = ({ className }: { className?: string }) => (
  <div
    className={cn(
      'flex h-12 max-w-full items-center gap-3 rounded-md border border-transparent bg-brand-foreground pr-1.5 pl-4 text-white dark:border-border',
      className,
    )}
  >
    <code className="truncate font-mono text-base">{COMMAND}</code>
    <CopyButton
      text={COMMAND}
      variant="ghost"
      className="h-9 text-brand hover:bg-white/10 hover:text-brand dark:hover:bg-white/10"
    />
  </div>
);
