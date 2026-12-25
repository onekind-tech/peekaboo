'use client';

import { CopyButton } from '@/components/common/copy-button';
import { INSTALL_COMMAND } from './chrome';

export const InstallCommand = () => (
  <div className="flex h-13 max-w-full items-center gap-3 rounded-md border bg-sidebar pr-1.5 pl-4">
    <code className="truncate font-mono text-sm">{INSTALL_COMMAND}</code>
    <CopyButton
      text={INSTALL_COMMAND}
      variant="ghost"
      className="h-10 text-brand hover:text-brand desk:h-10"
    />
  </div>
);
