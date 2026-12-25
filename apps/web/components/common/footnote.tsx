import { Text } from '@/components/ui/text';
import type { ReactNode } from 'react';

export const Footnote = ({ children }: { children: ReactNode }) => (
  <Text as="p" variant="note" tone="muted" className="mt-auto pt-2">
    {children} No cookies are used, so someone who returns on another day counts as a new visitor.
  </Text>
);
