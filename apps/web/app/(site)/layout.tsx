import { SiteFrame } from '@/components/layout/site-frame';
import { Suspense, type ReactNode } from 'react';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <SiteFrame>{children}</SiteFrame>
    </Suspense>
  );
}
