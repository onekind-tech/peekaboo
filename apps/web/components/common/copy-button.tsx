'use client';

import { Button } from '@/components/ui/button';
import { useState, type ComponentProps } from 'react';

interface CopyButtonProps extends Pick<ComponentProps<typeof Button>, 'variant' | 'className'> {
  text: string;
  label?: string;
}

export function CopyButton({
  text,
  label = 'Copy',
  variant = 'outline',
  className,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <Button variant={variant} className={className} onClick={() => void copy()} aria-live="polite">
      {copied ? 'Copied' : label}
    </Button>
  );
}
